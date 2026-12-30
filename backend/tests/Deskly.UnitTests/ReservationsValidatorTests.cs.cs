using Deskly.Api.Validators;
using Microsoft.Extensions.Options;
using Microsoft.Extensions.Time.Testing;
using Xunit;

namespace Deskly.UnitTests;

public class ReservationsValidatorTests
{
    // Stały "teraz" dla wszystkich testów
    private static readonly DateTime Now = new(2026, 12, 18, 10, 0, 0, DateTimeKind.Utc);

    private static ReservationsValidator CreateValidator(ReservationsOptions? options = null)
    {
        options ??= new ReservationsOptions
        {
            MinDurationMinutes = 15,
            MaxDurationMinutes = 480,
            MaxDaysAhead = 90
        };

        var time = new FakeTimeProvider(new DateTimeOffset(Now));
        return new ReservationsValidator(Options.Create(options), time);
    }

    [Fact]
    public void ValidReservation_ReturnsNoErrors()
    {
        var start = Now.AddDays(1);

        var errors = CreateValidator().Validate(start, start.AddHours(1));

        Assert.Empty(errors);
    }

    [Theory]
    [InlineData(15, true)]   // dokładnie minimum
    [InlineData(14, false)]  // minuta za krótko
    [InlineData(480, true)]  // dokładnie 8 godzin
    [InlineData(481, false)] // minuta za długo
    public void Duration_Limits(int minutes, bool isValid)
    {
        var start = Now.AddDays(1);

        var errors = CreateValidator().Validate(start, start.AddMinutes(minutes));

        if (isValid)
        {
            Assert.Empty(errors);
        }
        else
        {
            Assert.True(errors.ContainsKey("endUtc"));
            Assert.Single(errors["endUtc"]);
        }
    }

    [Fact]
    public void EndEqualsStart_ReturnsOnlyOrderError()
    {
        var start = Now.AddDays(1);

        var errors = CreateValidator().Validate(start, start);

        Assert.Single(errors);
        Assert.Single(errors["endUtc"]); // bez dodatkowego błędu o limitach czasu
    }

    [Fact]
    public void EndBeforeStart_ReturnsOnlyOrderError()
    {
        var start = Now.AddDays(1);

        var errors = CreateValidator().Validate(start, start.AddHours(-1));

        Assert.Single(errors);
        Assert.Single(errors["endUtc"]);
    }

    [Fact]
    public void StartInThePast_ReturnsStartError()
    {
        var start = Now.AddSeconds(-1);

        var errors = CreateValidator().Validate(start, start.AddHours(1));

        Assert.Single(errors);
        Assert.True(errors.ContainsKey("startUtc"));
    }

    [Fact]
    public void StartExactlyNow_IsAllowed()
    {
        // Obecna reguła: odrzucamy tylko start ściśle wcześniejszy niż "teraz"
        var errors = CreateValidator().Validate(Now, Now.AddHours(1));

        Assert.Empty(errors);
    }

    [Fact]
    public void StartExactlyAtHorizon_IsAllowed()
    {
        var start = Now.AddDays(90);

        var errors = CreateValidator().Validate(start, start.AddHours(1));

        Assert.Empty(errors);
    }

    [Fact]
    public void StartJustBeyondHorizon_ReturnsStartError()
    {
        var start = Now.AddDays(90).AddTicks(1);

        var errors = CreateValidator().Validate(start, start.AddHours(1));

        Assert.Single(errors);
        Assert.True(errors.ContainsKey("startUtc"));
    }

    [Fact]
    public void MultipleProblems_AreAllReturned()
    {
        // start w przeszłości i koniec równy początkowi
        var start = Now.AddDays(-1);

        var errors = CreateValidator().Validate(start, start);

        Assert.True(errors.ContainsKey("startUtc"));
        Assert.True(errors.ContainsKey("endUtc"));
    }

    [Fact]
    public void ErrorMessages_ReflectConfiguredLimits()
    {
        var options = new ReservationsOptions
        {
            MinDurationMinutes = 30,
            MaxDurationMinutes = 60,
            MaxDaysAhead = 7
        };
        var start = Now.AddDays(1);

        var durationErrors = CreateValidator(options).Validate(start, start.AddMinutes(10));
        var horizonErrors = CreateValidator(options).Validate(Now.AddDays(8), Now.AddDays(8).AddMinutes(45));

        Assert.Contains("30", durationErrors["endUtc"][0]);
        Assert.Contains("60", durationErrors["endUtc"][0]);
        Assert.Contains("7", horizonErrors["startUtc"][0]);
    }
}