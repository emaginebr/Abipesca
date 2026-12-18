using Microsoft.Extensions.Logging;
using NAuth.Maui.Services;
using NAuth.Maui.ViewModels;
using NAuth.Maui.Views;
using NNews.Maui.Services;
using NNews.Maui.ViewModels;
using NNews.Maui.Views;
using System.Net.Http.Headers;
using Abipesca.Main.Handlers;

namespace Abipesca.Main
{
    public static class MauiProgram
    {
        public static MauiApp CreateMauiApp()
        {
            var builder = MauiApp.CreateBuilder();
            builder
                .UseMauiApp<App>()
                .ConfigureFonts(fonts =>
                {
                    fonts.AddFont("OpenSans-Regular.ttf", "OpenSansRegular");
                    fonts.AddFont("OpenSans-Semibold.ttf", "OpenSansSemibold");
                });

#if DEBUG
    		builder.Logging.AddDebug();
            builder.Logging.SetMinimumLevel(LogLevel.Debug);
#endif

            // Register AuthenticationHandler as Transient
            builder.Services.AddTransient<AuthenticationHandler>();

            // Configure HttpClient for the Abipesca auth API (own backend) with UserAgent and default settings
            builder.Services.AddHttpClient<AbipescaAuthClient>((serviceProvider, client) =>
            {
                var logger = serviceProvider.GetRequiredService<ILogger<AbipescaAuthClient>>();
                
                var apiUrl = GetAbipescaApiUrl();
                logger.LogInformation("Configuring Abipesca API URL: {ApiUrl}", apiUrl);
                
                client.BaseAddress = new Uri(apiUrl);
                
                // Build UserAgent with device fingerprint
                var userAgent = GetUserAgent();
                client.DefaultRequestHeaders.UserAgent.ParseAdd(userAgent);
                
                // Add device fingerprint as custom header
                var fingerprint = GetDeviceFingerprint();
                client.DefaultRequestHeaders.Add("X-Device-Fingerprint", fingerprint);
                
                client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
                client.Timeout = TimeSpan.FromSeconds(30);
                
                logger.LogInformation("UserAgent: {UserAgent}", userAgent);
                logger.LogInformation("Fingerprint: {Fingerprint}", fingerprint);
            });

            // Configure HttpClient for NNews ArticleService with Authentication
            builder.Services.AddHttpClient<ArticleService>((serviceProvider, client) =>
            {
                var apiUrl = GetNNewsApiUrl();
                var logger = serviceProvider.GetRequiredService<ILogger<ArticleService>>();

                logger.LogInformation("Configuring NNews Article API URL: {ApiUrl}", apiUrl);

                client.BaseAddress = new Uri(apiUrl);
                client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
                client.Timeout = TimeSpan.FromSeconds(30);
            })
            .AddHttpMessageHandler<AuthenticationHandler>();

            // Configure HttpClient for NNews CategoryService with Authentication
            builder.Services.AddHttpClient<CategoryService>((serviceProvider, client) =>
            {
                var apiUrl = GetNNewsApiUrl();
                var logger = serviceProvider.GetRequiredService<ILogger<CategoryService>>();

                logger.LogInformation("Configuring NNews Category API URL: {ApiUrl}", apiUrl);

                client.BaseAddress = new Uri(apiUrl);
                client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
                client.Timeout = TimeSpan.FromSeconds(30);
            })
            .AddHttpMessageHandler<AuthenticationHandler>();

            // Configure HttpClient for NNews TagService with Authentication
            builder.Services.AddHttpClient<TagService>((serviceProvider, client) =>
            {
                var apiUrl = GetNNewsApiUrl();
                var logger = serviceProvider.GetRequiredService<ILogger<TagService>>();

                logger.LogInformation("Configuring NNews Tag API URL: {ApiUrl}", apiUrl);

                client.BaseAddress = new Uri(apiUrl);
                client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
                client.Timeout = TimeSpan.FromSeconds(30);
            })
            .AddHttpMessageHandler<AuthenticationHandler>();

            // Register auth application services (NAuth.Maui -> Abipesca API)
            builder.Services.AddSingleton<IAuthService, AuthService>();
            builder.Services.AddSingleton<IUserService, UserService>();

            // Register NNews application services
            builder.Services.AddSingleton<IArticleService>(sp => sp.GetRequiredService<ArticleService>());
            builder.Services.AddSingleton<ICategoryService>(sp => sp.GetRequiredService<CategoryService>());
            builder.Services.AddSingleton<ITagService>(sp => sp.GetRequiredService<TagService>());

            // Register NAuth ViewModels
            builder.Services.AddTransient<LoginViewModel>();
            builder.Services.AddTransient<RegisterViewModel>();
            builder.Services.AddTransient<ForgotPasswordViewModel>();
            builder.Services.AddTransient<ResetPasswordViewModel>();
            builder.Services.AddTransient<ChangePasswordViewModel>();
            builder.Services.AddTransient<ProfileViewModel>();
            builder.Services.AddTransient<MainViewModel>();

            // Register NNews ViewModels
            builder.Services.AddTransient<ArticleListViewModel>();
            builder.Services.AddTransient<ArticleDetailViewModel>();
            builder.Services.AddTransient<CategoryListViewModel>();
            builder.Services.AddTransient<TagListViewModel>();
            builder.Services.AddTransient<SearchViewModel>();

            // Register NAuth Views
            builder.Services.AddTransient<LoginPage>();
            builder.Services.AddTransient<RegisterPage>();
            builder.Services.AddTransient<ForgotPasswordPage>();
            builder.Services.AddTransient<ResetPasswordPage>();
            builder.Services.AddTransient<ChangePasswordPage>();
            builder.Services.AddTransient<ProfilePage>();
            builder.Services.AddTransient<NAuth.Maui.Views.MainPage>();

            // Register NNews Views
            builder.Services.AddTransient<ArticleListPage>();
            builder.Services.AddTransient<ArticleDetailPage>();
            builder.Services.AddTransient<CategoryListPage>();
            builder.Services.AddTransient<TagListPage>();
            builder.Services.AddTransient<SearchPage>();

            // Register Services
            builder.Services.AddSingleton<INavigationService, NavigationService>();

            return builder.Build();
        }

        // Trailing slash is required: AbipescaAuthClient uses relative paths ("auth/login").
        private static string GetAbipescaApiUrl()
        {
            return "http://76.13.239.207/api/abipesca/";
        }

        private static string GetNNewsApiUrl()
        {
            return "http://76.13.239.207/api/nnews/";
        }

        private static string GetUserAgent()
        {
            var appVersion = AppInfo.Current.VersionString;
            var appBuild = AppInfo.Current.BuildString;
            var platform = DeviceInfo.Current.Platform.ToString();
            var deviceModel = DeviceInfo.Current.Model;
            var osVersion = DeviceInfo.Current.VersionString;
            var manufacturer = DeviceInfo.Current.Manufacturer;
            var deviceType = DeviceInfo.Current.DeviceType.ToString();
            
            return $"Abipesca/{appVersion} (MAUI; {platform} {osVersion}; {manufacturer} {deviceModel}; {deviceType})";
        }

        private static string GetDeviceFingerprint()
        {
            var platform = DeviceInfo.Current.Platform.ToString();
            var deviceModel = DeviceInfo.Current.Model;
            var osVersion = DeviceInfo.Current.VersionString;
            var manufacturer = DeviceInfo.Current.Manufacturer;
            
            // Generate a unique fingerprint based on device characteristics
            var fingerprintData = $"{platform}_{manufacturer}_{deviceModel}_{osVersion}";
            return GenerateFingerprint(fingerprintData);
        }

        private static string GenerateFingerprint(string data)
        {
            using var sha256 = System.Security.Cryptography.SHA256.Create();
            var hashBytes = sha256.ComputeHash(System.Text.Encoding.UTF8.GetBytes(data));
            return Convert.ToHexString(hashBytes)[..16];
        }
    }
}
