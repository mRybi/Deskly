using Microsoft.Extensions.Options;

namespace Deskly.Api.Validators;

public class ReservationsValidator(IOptions<ReservationsOptions> options, TimeProvider timeProvider)
{
    private readonly ReservationsOptions _options = options.Value;
    private readonly TimeProvider _timeProvider = timeProvider;

    public Dictionary<string, string[]> Validate(DateTime startUtc, DateTime endUtc)
    {
        var dateNow = _timeProvider.GetUtcNow().UtcDateTime;
        var maxReservationStart = dateNow.AddDays(_options.MaxDaysAhead);

        TimeSpan diff = endUtc - startUtc;
        double reservationDuration = diff.TotalMinutes;

        var errorList = new Dictionary<string, List<string>>();

        void AddError(string key, string errorMessage)
        {
            if (!errorList.TryGetValue(key, out var list))
            {
                list = [];
                errorList[key] = list;
            }
            list.Add(errorMessage);
        }

        if (maxReservationStart < startUtc)
        {
            AddError("startUtc", $"Termin nie może być dalej niż {_options.MaxDaysAhead} dni od teraz");
        }

        if (dateNow > startUtc)
        {
            AddError("startUtc", "Początek rezerwacji nie może być w przeszłości.");
        }

        if (endUtc <= startUtc)
        {
            AddError("endUtc", "Koniec musi być późniejszy niż początek.");
        }
        else if (reservationDuration > _options.MaxDurationMinutes || reservationDuration < _options.MinDurationMinutes)
        {
            AddError("endUtc", $"Rezerwacja musi trwać od {_options.MinDurationMinutes} do {_options.MaxDurationMinutes} minut");
        }

        return errorList.ToDictionary(e => e.Key, e => e.Value.ToArray());
    }
}