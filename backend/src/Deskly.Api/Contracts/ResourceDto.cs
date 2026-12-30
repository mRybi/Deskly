namespace Deskly.Api.Contracts;
public record ResourceDto(int Id, string Name, ResourceType Type, int Floor, int Capacity, string? Description);
