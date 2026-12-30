using Microsoft.Extensions.Options;

public class ReservationsOptions
{
    public const string SectionName = "Reservations";
    public int MinDurationMinutes { get; set; }
    public int MaxDurationMinutes { get; set; }
    public int MaxDaysAhead { get; set; }
}