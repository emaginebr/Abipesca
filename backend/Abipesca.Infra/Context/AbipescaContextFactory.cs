using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Abipesca.Infra.Context;

/// <summary>Design-time factory for "dotnet ef" (no database connection is opened to add migrations).</summary>
public class AbipescaContextFactory : IDesignTimeDbContextFactory<AbipescaContext>
{
    public AbipescaContext CreateDbContext(string[] args)
    {
        var connectionString = Environment.GetEnvironmentVariable("ConnectionStrings__Default")
            ?? "Host=localhost;Port=5432;Database=abipesca;Username=postgres;Password=postgres";
        var options = new DbContextOptionsBuilder<AbipescaContext>().UseNpgsql(connectionString).Options;
        return new AbipescaContext(options);
    }
}
