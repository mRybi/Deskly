using Scalar.AspNetCore;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Deskly.Api;
using Deskly.Api.Endpoints;
using Deskly.Api.Validators;

var builder = WebApplication.CreateBuilder(args);
var connectionString = builder.Configuration.GetConnectionString("Default");
builder.Services.AddProblemDetails();
builder.Services.AddDbContext<AppDbContext>(options => options.UseSqlServer(connectionString));
builder.Services.AddOpenApi();
Console.WriteLine($"ENV: {builder.Environment.EnvironmentName}");
Console.WriteLine($"PWD set: {!string.IsNullOrEmpty(builder.Configuration["Database:Password"])}");


builder.Services
    .AddOptions<ReservationsOptions>()
    .Bind(builder.Configuration.GetSection(ReservationsOptions.SectionName))
    .Validate(x => x.MaxDaysAhead > 0 && x.MaxDurationMinutes > 0 && x.MaxDurationMinutes > x.MinDurationMinutes);

builder.Services.AddSingleton<ReservationsValidator>();
builder.Services.AddSingleton(TimeProvider.System);
var app = builder.Build();


app.UseExceptionHandler();   // nieobsłużone wyjątki -> ProblemDetails 500 (bez stack trace)
app.UseStatusCodePages();
app.MapScalarApiReference();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

var summaries = new[]
{
    "Freezing", "Bracing", "Chilly", "Cool", "Mild", "Warm", "Balmy", "Hot", "Sweltering", "Scorching"
};

app.MapGet("/weatherforecast", () =>
{
    var forecast = Enumerable.Range(1, 5).Select(index =>
        new WeatherForecast
        (
            DateOnly.FromDateTime(DateTime.Now.AddDays(index)),
            Random.Shared.Next(-20, 55),
            summaries[Random.Shared.Next(summaries.Length)]
        ))
        .ToArray();
    return forecast;
})
.WithName("GetWeatherForecast");

app.MapGet("/api/db-check", async () =>
{
    await using var conn = new SqlConnection(connectionString);
    await conn.OpenAsync();
    return Results.Ok("DB connectd succesfully");
});
app.MapResourceEndpoints();
app.MapReservationEndpoints();
app.Run();

record WeatherForecast(DateOnly Date, int TemperatureC, string? Summary)
{
    public int TemperatureF => 32 + (int)(TemperatureC / 0.5556);
}
public partial class Program { }