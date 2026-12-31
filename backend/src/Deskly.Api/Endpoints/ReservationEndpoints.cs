using System.Data;
using System.Globalization;
using Deskly.Api.Contracts;
using Deskly.Api.Validators;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace Deskly.Api.Endpoints;

public static class ReservationEndpoints
{
    private const int MaxAttempts = 3;
    public static void MapReservationEndpoints(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/reservations");

        g.MapGet("/", static async (AppDbContext db, int? resourceId, string? from, string? to, CancellationToken ct) =>
        {
            var errors = new Dictionary<string, string[]>();
            DateTime fromUtc = default, toUtc = default;

            if (from is not null && !TryParseUtc(from, out fromUtc))
                errors["from"] = ["Podaj datę w formacie ISO 8601 z końcówką Z, np. 2026-12-18T00:00:00Z."];

            if (to is not null && !TryParseUtc(to, out toUtc))
                errors["to"] = ["Podaj datę w formacie ISO 8601 z końcówką Z, np. 2026-12-19T00:00:00Z."];

            if (errors.Count == 0 && from is not null && to is not null && toUtc <= fromUtc)
                errors["to"] = ["Koniec zakresu musi być późniejszy niż początek."];

            if (errors.Count > 0) return Results.ValidationProblem(errors);

            var query = db.Reservations.AsNoTracking();

            if (resourceId is not null)
                query = query.Where(r => r.ResourceId == resourceId);

            // rezerwacje nakładające się na zakres [from, to)
            if (from is not null)
                query = query.Where(r => r.EndUtc > fromUtc);

            if (to is not null)
                query = query.Where(r => r.StartUtc < toUtc);

            var result = await query
                .OrderBy(r => r.StartUtc)
                .Select(r => new ReservationDto(r.Id, r.ResourceId, r.Resource.Name, r.StartUtc, r.EndUtc))
                .ToListAsync(ct);

            return Results.Ok(result);
        });

        g.MapPost("/", static async (ReservationPostBody body, ReservationsValidator reservationsValidator, AppDbContext db, CancellationToken ct) =>
        {
            var errors = new Dictionary<string, string[]>();
            if (!TryParseUtc(body.StartUtc, out var start))
            {
                errors["startUtc"] = ["Podaj datę w formacie ISO 8601 z końcówką Z, np. 2026-12-18T12:00:00Z."];
            }

            if (!TryParseUtc(body.EndUtc, out var end))
            {
                errors["endUtc"] = ["Podaj datę w formacie ISO 8601 z końcówką Z, np. 2026-12-18T12:00:00Z."];
            }

            if (errors.Any()) return Results.ValidationProblem(errors);

            var errorList = reservationsValidator.Validate(start, end);

            if (errorList.Any()) return Results.ValidationProblem(errorList);

            var resourceName = await db.Resources.Where(r => r.Id == body.ResourceId).Select(r => r.Name).FirstOrDefaultAsync(ct);

            if (resourceName is null) return Results.Problem(
                                    statusCode: StatusCodes.Status404NotFound,
                                    title: "Nie znaleziono zasobu.",
                                    detail: $"Zasób o id {body.ResourceId} nie istnieje.");

            for (var attempt = 1; ; attempt++)
            {
                try
                {
                    var dto = await TryCreateAsync(db, start, end, body.ResourceId, resourceName, ct);

                    return dto is null
                        ? Results.Problem(statusCode: 409, title: "Termin jest już zajęty.")
                        : Results.Created($"/api/reservations/{dto.Id}", dto);
                }
                catch (Exception ex) when (IsDeadlock(ex) && attempt < MaxAttempts)
                {
                    // losowa, rosnąca przerwa, żeby równoległe żądania nie wpadały w ten sam deadlock naraz
                    await Task.Delay(Random.Shared.Next(20, 100) * attempt, ct);
                }
                catch (Exception ex) when (IsDeadlock(ex))
                {
                    // limit prób wyczerpany
                    return Results.Problem(statusCode: 409, title: "Termin jest już zajęty lub trwa równoległa rezerwacja.");
                }
            }
        });

        g.MapDelete("/{id:int}", static async (
            int id,
            AppDbContext db,
            TimeProvider timeProvider,
            CancellationToken ct) =>
        {
            var startUtc = await db.Reservations
                .Where(r => r.Id == id)
                .Select(r => (DateTime?)r.StartUtc)
                .FirstOrDefaultAsync(ct);

            if (startUtc is null)
                return Results.Problem(
                    statusCode: StatusCodes.Status404NotFound,
                    title: "Nie znaleziono rezerwacji.",
                    detail: $"Rezerwacja o id {id} nie istnieje.");

            if (startUtc <= timeProvider.GetUtcNow().UtcDateTime)
                return Results.Problem(
                    statusCode: StatusCodes.Status409Conflict,
                    title: "Nie można anulować rezerwacji, która już się rozpoczęła.");

            await db.Reservations.Where(r => r.Id == id).ExecuteDeleteAsync(ct);

            return Results.NoContent();
        });
    }



    public static bool TryParseUtc(string? value, out DateTime result)
    {
        result = default;

        if (!DateTime.TryParse(value, CultureInfo.InvariantCulture,
                DateTimeStyles.RoundtripKind, out var parsed))
            return false;

        if (parsed.Kind != DateTimeKind.Utc)
            return false;

        result = parsed;
        return true;
    }

    // jedna próba, od początku do końca
    private static async Task<ReservationDto?> TryCreateAsync(
        AppDbContext db, DateTime reservationStart, DateTime reservationEnd, int resourceId, string resourceName, CancellationToken ct)
    {
        db.ChangeTracker.Clear(); // czysty stan po ewentualnej nieudanej próbie

        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);

        var conflict = await db.Reservations.AnyAsync(r =>
            r.ResourceId == resourceId &&
            r.StartUtc < reservationEnd &&
            r.EndUtc > reservationStart, ct);

        if (conflict) return null; // transakcja wycofa się przy Dispose

        var reservation = new Reservation
        {
            ResourceId = resourceId,
            UserId = Guid.Empty, // TODO: z tokena po dodaniu logowania
            StartUtc = reservationStart,
            EndUtc = reservationEnd
        };

        db.Reservations.Add(reservation);
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);

        return new ReservationDto(reservation.Id, resourceId, resourceName, reservation.StartUtc, reservation.EndUtc);
    }

    // czy gdzieś w łańcuchu wyjątków jest deadlock (SQL Server, błąd 1205)
    private static bool IsDeadlock(Exception? ex)
    {
        for (; ex is not null; ex = ex.InnerException)
        {
            if (ex is SqlException { Number: 1205 }) return true;
        }
        return false;
    }
}
