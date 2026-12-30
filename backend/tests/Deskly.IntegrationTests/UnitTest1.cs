using System.Net;
using System.Net.Http.Json;
using Deskly.Api;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Deskly.IntegrationTests;

public class ReservationRaceTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task ParallelRequests_ForSameSlot_CreateExactlyOneReservation()
    {
        const int rounds = 10;
        const int parallel = 20;
        var client = factory.CreateClient();
        var baseDay = DateTime.UtcNow.Date.AddDays(1).AddHours(12);

        for (var round = 0; round < rounds; round++)
        {
            var start = baseDay.AddDays(round); // inny slot w każdej rundzie
            var body = new { resourceId = 1, startUtc = start, endUtc = start.AddHours(1) };

            // Wszystkie zadania czekają na sygnał, żeby wystartować jednocześnie
            var gate = new TaskCompletionSource();
            var tasks = Enumerable.Range(0, parallel)
                .Select(async _ =>
                {
                    await gate.Task;
                    return await client.PostAsJsonAsync("/api/reservations", body);
                })
                .ToList();

            gate.SetResult();
            var responses = await Task.WhenAll(tasks);

            var created = responses.Count(r => r.StatusCode == HttpStatusCode.Created);
            var conflicts = responses.Count(r => r.StatusCode == HttpStatusCode.Conflict);

            Assert.True(created == 1,
                $"Runda {round}: oczekiwano 1x 201, jest {created} (409: {conflicts}).");
            Assert.Equal(parallel - 1, conflicts);

            using var scope = factory.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var inDb = await db.Reservations.CountAsync(r => r.ResouceId == 1 && r.StartUtc == start);
            Assert.Equal(1, inDb);
        }
    }
}