namespace EmployeeGrid;

public static class MauiProgram
{
    public static MauiApp CreateMauiApp()
    {
        var builder = MauiApp.CreateBuilder();
        builder
            .UseMauiApp<App>()
            .UseSentry(options =>
            {
                options.Dsn = "https://f0e0a5b028c0942e6296974cf8633fbe@o4512537501106176.ingest.us.sentry.io/4512537510477824";
                options.Debug = true;
                options.TracesSampleRate = 1.0;
                options.SendDefaultPii = false;
            });

        return builder.Build();
    }
}
