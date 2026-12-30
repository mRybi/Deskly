using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;

namespace Deskly.Api.Endpoints;

public record ResourceDto(int Id, string Name, ResourceType Type, int Floor, int Capacity, string? Description);
public static class ResourceEndpoints
{
    private static readonly Expression<Func<Resource, ResourceDto>> ToDto = r => new ResourceDto(r.Id, r.Name, r.Type, r.Floor, r.Capacity, r.Description);
    public static void MapResourceEndpoints(this IEndpointRouteBuilder app)
    {
        var g = app.MapGroup("/api/resources");

        g.MapGet("/", async (AppDbContext db, ResourceType? type, string? search, CancellationToken ct) =>
        {
            var query = db.Resources.AsNoTracking();
            if (type is not null) query = query.Where(r => r.Type == type);
            if (!string.IsNullOrWhiteSpace(search)) query = query.Where(r => r.Name.Contains(search));

            return await query.OrderBy(r => r.Name).Select(ToDto).ToListAsync(ct);
        });

        g.MapGet("/{id:int}", async (int id, AppDbContext db, CancellationToken ct) =>
        {
            var dto = await db.Resources.AsNoTracking().Where(r => r.Id == id).Select(ToDto).FirstOrDefaultAsync(ct);

            if (dto is null) return Results.NotFound();
            
            return Results.Ok(dto);
        });
    }
}