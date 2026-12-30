using System.ComponentModel.DataAnnotations;
using Deskly.Api;

public enum ResourceType { Room = 1, Desk = 2}

public class Resource
{
    public int Id { get; set; }
    public ResourceType Type { get; set; }
    public required string Name { get; set; } [MaxLength(100)]
    public int Floor { get; set; }
    public int Capacity { get; set; }
    public string? Description { get; set; }

    public List<Reservation> Reservations { get; set; } = [];
}