
namespace Deskly.Api;
public class Reservation
{
    public int Id { get; set; }
    public Guid UserId { get; set; }
    public int ResourceId { get; set; }
    public DateTime StartUtc { get; set; }
    public DateTime EndUtc { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public Resource Resource { get; set; } = null!;
}