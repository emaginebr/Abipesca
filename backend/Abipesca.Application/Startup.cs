using System.Text;
using System.Threading.RateLimiting;
using Abipesca.Application.Validators;
using Abipesca.Domain.Interfaces;
using Abipesca.Domain.Models;
using Abipesca.Domain.Services;
using Abipesca.DTO.Common;
using Abipesca.DTO.Settings;
using Abipesca.Infra.AppServices;
using Abipesca.Infra.Context;
using Abipesca.Infra.Interfaces.AppServices;
using Abipesca.Infra.Interfaces.Repositories;
using Abipesca.Infra.Repositories;
using FluentValidation;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using System.Security.Claims;

namespace Abipesca.Application;

public static class Startup
{
    public const string ADMIN_POLICY = "Admin";
    public const string AUTH_RATE_LIMIT_POLICY = "auth";
    public const int AUTH_RATE_LIMIT_PERMITS = 10;
    public const string CONNECTION_STRING_NAME = "Default";

    public static IServiceCollection AddAbipesca(this IServiceCollection services, IConfiguration configuration)
    {
        // Settings (IOptions)
        services.Configure<JwtSettings>(configuration.GetSection(JwtSettings.SECTION));
        services.Configure<MailerSendSettings>(configuration.GetSection(MailerSendSettings.SECTION));
        services.Configure<AppSettings>(configuration.GetSection(AppSettings.SECTION));
        services.Configure<BootstrapSettings>(configuration.GetSection(BootstrapSettings.SECTION));
        services.AddSingleton(TimeProvider.System);

        // DbContext
        var connectionString = configuration.GetConnectionString(CONNECTION_STRING_NAME);
        if (string.IsNullOrWhiteSpace(connectionString))
            throw new InvalidOperationException("ConnectionStrings:Default não configurada. Defina a variável ConnectionStrings__Default.");
        services.AddDbContext<AbipescaContext>(options =>
            options.UseNpgsql(connectionString, npgsql =>
                npgsql.MigrationsAssembly(typeof(AbipescaContext).Assembly.GetName().Name)));

        // Repositories
        services.AddScoped<IUserRepository<User>, UserRepository>();
        services.AddScoped<IRoleRepository<Role>, RoleRepository>();
        services.AddScoped<IPasswordResetRepository<PasswordReset>, PasswordResetRepository>();

        // AppServices
        services.AddScoped<IJwtTokenAppService, JwtTokenAppService>();
        services.AddSingleton<IPasswordHashAppService, PasswordHashAppService>();
        services.AddHttpClient(MailerSendAppService.HTTP_CLIENT_NAME, (sp, client) =>
        {
            var settings = sp.GetRequiredService<IOptions<MailerSendSettings>>().Value;
            var apiUrl = string.IsNullOrWhiteSpace(settings.ApiUrl) ? MailerSendSettings.DEFAULT_API_URL : settings.ApiUrl.Trim();
            client.BaseAddress = new Uri(apiUrl.EndsWith('/') ? apiUrl : apiUrl + "/");
            client.Timeout = TimeSpan.FromSeconds(settings.TimeoutSeconds > 0 ? settings.TimeoutSeconds : 30);
        });
        services.AddScoped<IMailerSendAppService, MailerSendAppService>();

        // Validators (FluentValidation)
        services.AddValidatorsFromAssemblyContaining<RegisterInfoValidator>(ServiceLifetime.Scoped);

        // Domain services
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IUserService, UserService>();
        services.AddScoped<IRoleService, RoleService>();
        services.AddScoped<BootstrapAdmin>();

        services.AddAbipescaAuthentication(configuration);
        services.AddAbipescaRateLimiting();
        return services;
    }

    /// <summary>
    /// Validates the JWT settings (fail-fast) and configures JwtBearer with the same parameters the
    /// NAuthHandler uses (ASCII key, HS256 only, ClockSkew 0), plus the Admin policy (isAdmin == "true").
    /// </summary>
    public static IServiceCollection AddAbipescaAuthentication(this IServiceCollection services, IConfiguration configuration)
    {
        var jwt = configuration.GetSection(JwtSettings.SECTION).Get<JwtSettings>() ?? new JwtSettings();
        ValidateJwtSettings(jwt);

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.MapInboundClaims = false;
                options.TokenValidationParameters = BuildTokenValidationParameters(jwt);
            });

        services.AddAuthorization(options =>
        {
            options.AddPolicy(ADMIN_POLICY, policy => policy
                .RequireAuthenticatedUser()
                .RequireAssertion(ctx => ctx.User.HasClaim(c =>
                    c.Type == JwtTokenAppService.CLAIM_IS_ADMIN &&
                    string.Equals(c.Value, "true", StringComparison.OrdinalIgnoreCase))));
        });
        return services;
    }

    public static TokenValidationParameters BuildTokenValidationParameters(JwtSettings jwt) => new()
    {
        ValidateIssuer = true,
        ValidIssuer = jwt.Issuer,
        ValidateAudience = true,
        ValidAudience = jwt.Audience,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.ASCII.GetBytes(jwt.Secret)),
        ValidAlgorithms = new[] { SecurityAlgorithms.HmacSha256 },
        ClockSkew = TimeSpan.Zero,
        NameClaimType = "name",
        RoleClaimType = ClaimTypes.Role
    };

    /// <summary>Throws when the secret is empty, non-ASCII, shorter than 32 bytes or ExpirationDays &lt;= 0.</summary>
    public static void ValidateJwtSettings(JwtSettings jwt)
    {
        if (string.IsNullOrEmpty(jwt.Secret))
            throw new InvalidOperationException("Jwt:Secret não configurado. Defina a variável Jwt__Secret.");
        if (jwt.Secret.Any(c => c > 127))
            throw new InvalidOperationException("Jwt:Secret deve conter apenas caracteres ASCII (compatibilidade com NNews/Bazzuca).");
        if (Encoding.ASCII.GetByteCount(jwt.Secret) < JwtSettings.MIN_SECRET_BYTES)
            throw new InvalidOperationException(
                $"Jwt:Secret deve ter pelo menos {JwtSettings.MIN_SECRET_BYTES} bytes. Defina a variável Jwt__Secret.");
        if (jwt.ExpirationDays <= 0)
            throw new InvalidOperationException("Jwt:ExpirationDays deve ser maior que zero.");
        if (string.IsNullOrWhiteSpace(jwt.Issuer) || string.IsNullOrWhiteSpace(jwt.Audience))
            throw new InvalidOperationException("Jwt:Issuer e Jwt:Audience são obrigatórios.");
    }

    /// <summary>Fixed window of 10 requests/minute per client IP on the anonymous auth endpoints → 429.</summary>
    public static IServiceCollection AddAbipescaRateLimiting(this IServiceCollection services)
    {
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = async (context, cancellationToken) =>
            {
                context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
                await context.HttpContext.Response.WriteAsJsonAsync(
                    ErrorResult.Of("Muitas tentativas. Aguarde um minuto e tente novamente."), cancellationToken);
            };
            options.AddPolicy(AUTH_RATE_LIMIT_POLICY, httpContext =>
                RateLimitPartition.GetFixedWindowLimiter(
                    httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = AUTH_RATE_LIMIT_PERMITS,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0,
                        AutoReplenishment = true
                    }));
        });
        return services;
    }

    /// <summary>Applies pending EF migrations (schema + NAuth data copy) and bootstraps the first admin.</summary>
    public static async Task InitializeDatabaseAsync(this IServiceProvider provider, CancellationToken cancellationToken = default)
    {
        using var scope = provider.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<AbipescaContext>();
        await context.Database.MigrateAsync(cancellationToken);
        await scope.ServiceProvider.GetRequiredService<BootstrapAdmin>().RunAsync();
    }
}
