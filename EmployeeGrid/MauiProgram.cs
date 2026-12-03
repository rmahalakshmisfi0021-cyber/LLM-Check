using System.Reflection;

namespace EmployeeGrid;

public static class MauiProgram
{
    public static MauiApp CreateMauiApp()
    {
        var dsn = typeof(MauiProgram).Assembly
            .GetCustomAttributes<AssemblyMetadataAttribute>()
            .FirstOrDefault(a => a.Key == "SentryDsn")?.Value;

        var builder = MauiApp.CreateBuilder();
        builder
            .UseMauiApp<App>()
            .UseSentry(options =>
            {
                options.Dsn = dsn;
                options.Debug = true;
                options.TracesSampleRate = 1.0;
                options.SendDefaultPii = false;
            });

        return builder.Build();
    }
}
