namespace Deskly.Api.Contracts;

public record ReservationPostBody(int ResourceId, string StartUtc, string EndUtc);
public record ReservationDto(int Id, int ResourceId, string ResourceName, DateTime StartUtc, DateTime EndUtc);