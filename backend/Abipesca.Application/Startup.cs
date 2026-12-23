using System.Text;
using System.Threading.RateLimiting;
using Abipesca.Application.Jobs;
using Abipesca.Application.Validators;
using Abipesca.Domain.Ai;
using Abipesca.Domain.Alerts;
using Abipesca.Domain.Alerts.Services;
using Abipesca.Domain.Ai.Services;
using Abipesca.Domain.Interfaces;
using Abipesca.Domain.Models;
using Abipesca.Domain.News;
using Abipesca.Domain.News.Services;
using Abipesca.Domain.Services;
using Abipesca.DTO.Common;
using Abipesca.DTO.News;
using Abipesca.DTO.Settings;
using Abipesca.Infra.AppServices;
using Abipesca.Infra.Context;
using Abipesca.Infra.Interfaces.AppServices;
using Abipesca.Infra.Interfaces.Repositories;
using Abipesca.Infra.Repositories;
using Amazon.Runtime;
using Amazon.S3;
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
        services.AddAbipescaStorage(configuration);

        // Validators (FluentValidation)
        services.AddValidatorsFromAssemblyContaining<UserCreateInfoValidator>(ServiceLifetime.Scoped);

        // Domain services
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IUserService, UserService>();
        services.AddScoped<IRoleService, RoleService>();

        services.AddAbipescaNews(configuration);
        services.AddAbipescaAlerts(configuration);
        services.AddAbipescaAi(configuration);

        services.AddAbipescaAuthentication(configuration);
        services.AddAbipescaRateLimiting();
        return services;
    }

    /// <summary>
    /// AI (OpenAI-compatible, Qwen): settings, provider client, generation log and AiService.
    /// Always registered; AiService answers 503 while Ai:ApiKey is empty. Timeouts are per call (AiSettings).
    /// </summary>
    /// <summary>
    /// Member alerts + Web Push: settings (Push:VapidPrivateKey only from env Push__VapidPrivateKey), repositories,
    /// services, the VAPID sender (disabled when a key is empty) and the AlertsWorker.
    /// </summary>
    public static IServiceCollection AddAbipescaAlerts(this IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<AlertsSettings>(configuration.GetSection(AlertsSettings.SECTION));
        services.Configure<PushSettings>(configuration.GetSection(PushSettings.SECTION));

        services.AddScoped<IAlertRepository<Alert>, AlertRepository>();
        services.AddScoped<IPushSubscriptionRepository<PushSubscription>, PushSubscriptionRepository>();
        services.AddScoped<IAlertReadRepository, AlertReadRepository>();
        services.AddHttpClient(WebPushAppService.HTTP_CLIENT_NAME, client => client.Timeout = WebPushAppService.SEND_TIMEOUT);
        services.AddSingleton<IWebPushAppService, WebPushAppService>();
        services.AddScoped<IAlertService, AlertService>();
        services.AddScoped<IPushSubscriptionService, PushSubscriptionService>();

        services.AddHostedService<AlertsWorker>();
        return services;
    }

    public static IServiceCollection AddAbipescaAi(this IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<AiSettings>(configuration.GetSection(AiSettings.SECTION));
        services.AddHttpClient(AiAppService.HTTP_CLIENT_NAME, client => client.Timeout = Timeout.InfiniteTimeSpan);
        services.AddHttpClient(AiAppService.DOWNLOAD_CLIENT_NAME, client => client.Timeout = Timeout.InfiniteTimeSpan);
        services.AddScoped<IAiAppService, AiAppService>();
        services.AddScoped<IAiGenerationRepository<AiGeneration>, AiGenerationRepository>();
        services.AddScoped<IAiService, AiService>();
        return services;
    }

    /// <summary>
    /// News module: settings, repositories, sanitizer, services and the ScheduledArticlesPublisher.
    /// IS3AppService stays optional (registered only with S3:BucketName): NewsImageService resolves it as IEnumerable.
    /// </summary>
    public static IServiceCollection AddAbipescaNews(this IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<NewsSettings>(configuration.GetSection(NewsSettings.SECTION));

        services.AddScoped<INewsArticleRepository<Article>, NewsArticleRepository>();
        services.AddScoped<INewsCategoryRepository<Category>, NewsCategoryRepository>();
        services.AddScoped<INewsTagRepository<Tag>, NewsTagRepository>();
        services.AddSingleton<IHtmlSanitizerAppService, HtmlSanitizerAppService>();

        services.AddScoped<INewsImageService, NewsImageService>();
        services.AddScoped<ITagService, TagService>();
        services.AddScoped<ICategoryService, CategoryService>();
        services.AddScoped<IArticleService, ArticleService>();

        services.AddHostedService<ScheduledArticlesPublisher>();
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
            options.AddPolicy(NewsAuthorization.NEWS_EDITOR_POLICY, policy => policy
                .RequireAuthenticatedUser()
                .RequireAssertion(ctx => NewsAuthorization.IsNewsEditor(ctx.User)));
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
            throw new InvalidOperationException("Jwt:Secret deve conter apenas caracteres ASCII (formato do token mantido para não invalidar sessões).");
        if (Encoding.ASCII.GetByteCount(jwt.Secret) < JwtSettings.MIN_SECRET_BYTES)
            throw new InvalidOperationException(
                $"Jwt:Secret deve ter pelo menos {JwtSettings.MIN_SECRET_BYTES} bytes. Defina a variável Jwt__Secret.");
        if (jwt.ExpirationDays <= 0)
            throw new InvalidOperationException("Jwt:ExpirationDays deve ser maior que zero.");
        if (string.IsNullOrWhiteSpace(jwt.Issuer) || string.IsNullOrWhiteSpace(jwt.Audience))
            throw new InvalidOperationException("Jwt:Issuer e Jwt:Audience são obrigatórios.");
    }

    /// <summary>
    /// S3 storage (skill dotnet-s3). Empty S3:BucketName → nothing is registered and the app starts normally.
    /// Bucket filled → the whole section is validated (fail-fast) and IAmazonS3/IS3AppService are registered.
    /// AccessKey/SecretKey come only from the environment (S3__AccessKey / S3__SecretKey).
    /// </summary>
    public static IServiceCollection AddAbipescaStorage(this IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<S3Settings>(configuration.GetSection(S3Settings.SECTION));

        var s3 = configuration.GetSection(S3Settings.SECTION).Get<S3Settings>() ?? new S3Settings();
        if (!s3.IsEnabled)
            return services;
        ValidateS3Settings(s3);

        services.AddSingleton<IAmazonS3>(_ => CreateS3Client(s3));
        services.AddScoped<IS3AppService, S3AppService>();
        return services;
    }

    public static AmazonS3Client CreateS3Client(S3Settings s3)
    {
        var config = new AmazonS3Config
        {
            ServiceURL = s3.ServiceUrl.Trim(),
            AuthenticationRegion = string.IsNullOrWhiteSpace(s3.Region) ? S3Settings.DEFAULT_REGION : s3.Region.Trim(),
            ForcePathStyle = s3.ForcePathStyle,
            Timeout = TimeSpan.FromSeconds(s3.TimeoutSeconds),
            // S3-compatible providers (Spaces, MinIO, R2) reject the SDK v4 default checksums
            RequestChecksumCalculation = RequestChecksumCalculation.WHEN_REQUIRED,
            ResponseChecksumValidation = ResponseChecksumValidation.WHEN_REQUIRED
        };
        return new AmazonS3Client(new BasicAWSCredentials(s3.AccessKey, s3.SecretKey), config);
    }

    /// <summary>Throws listing every problem when the S3 section is incomplete/invalid. Never echoes secrets.</summary>
    public static void ValidateS3Settings(S3Settings s3)
    {
        var errors = s3.Validate().ToList();
        if (errors.Count > 0)
            throw new InvalidOperationException("Configuração S3 inválida: " + string.Join(" ", errors));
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

    /// <summary>Applies pending EF migrations (schema + NAuth data copy).</summary>
    public static async Task InitializeDatabaseAsync(this IServiceProvider provider, CancellationToken cancellationToken = default)
    {
        using var scope = provider.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<AbipescaContext>();
        await context.Database.MigrateAsync(cancellationToken);
    }
}
