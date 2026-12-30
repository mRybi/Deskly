using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace Deskly.Api;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Resource> Resources { get; set; }
    public DbSet<Reservation> Reservations { get; set; }


    protected override void OnModelCreating(ModelBuilder b)
    {
        var utcConverter = new ValueConverter<DateTime, DateTime>(
            v => v,
            v => DateTime.SpecifyKind(v, DateTimeKind.Utc));

        b.Entity<Resource>(e =>
        {
            e.Property(x => x.Name).HasMaxLength(100).IsRequired();
            e.Property(x => x.Type).HasConversion<string>().HasMaxLength(20);
            e.HasData(
                new Resource { Id = 1, Name = "Sala Wisła", Type = ResourceType.Room, Capacity = 30, Floor = 1 },
                new Resource { Id = 2, Name = "Sala Odra", Type = ResourceType.Room, Capacity = 10, Floor = 2 },
                new Resource { Id = 3, Name = "Biurko A-14", Type = ResourceType.Desk, Capacity = 1, Floor = 1 }
            );
        });

        b.Entity<Reservation>(e =>
        {
            e.HasOne(x => x.Resource).WithMany(r => r.Reservations).HasForeignKey(x => x.ResourceId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.ResourceId, x.StartUtc, x.EndUtc });
            e.Property(x => x.StartUtc).HasConversion(utcConverter);
            e.Property(x => x.EndUtc).HasConversion(utcConverter);
            e.Property(x => x.CreatedAtUtc).HasConversion(utcConverter);
        });
    }
}