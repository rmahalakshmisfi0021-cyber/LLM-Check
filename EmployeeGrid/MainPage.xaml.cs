namespace EmployeeGrid;

// Each handler below contains a deliberate bug so the exceptions show up in Sentry.
public partial class MainPage : ContentPage
{
    private readonly List<Employee> _employees =
    [
        new() { Id = 1, Name = "Alice Johnson", Department = "Engineering", Salary = 95000, HireDate = new DateTime(2019, 3, 1) },
        new() { Id = 2, Name = "Bob Smith", Department = "Marketing", Salary = 67000, HireDate = new DateTime(2021, 7, 15) },
        new() { Id = 3, Name = "Carla Gomez", Department = "Sales", Salary = 72000, HireDate = new DateTime(2020, 1, 10) },
        new() { Id = 4, Name = "David Lee", Department = null, Salary = 58000, HireDate = null },
        new() { Id = 5, Name = "Eva Brown", Department = "Engineering", Salary = 101000, HireDate = new DateTime(2018, 11, 5) },
    ];

    public MainPage()
    {
        InitializeComponent();
        EmployeeList.ItemsSource = _employees;
    }

    private async Task RunAndReport(string action, Action work)
    {
        try
        {
            work();
        }
        catch (Exception ex)
        {
            SentrySdk.CaptureException(ex, scope => scope.SetTag("action", action));
            await DisplayAlert($"{ex.GetType().Name}", ex.Message, "OK");
        }
    }

    // Bug: NullReferenceException when filtering, because David Lee has no department.
    private async void OnSearchChanged(object? sender, TextChangedEventArgs e) =>
        await RunAndReport("search", () =>
        {
            var text = e.NewTextValue?.ToLowerInvariant() ?? "";
            EmployeeList.ItemsSource = _employees
                .Where(x => x.Name.ToLowerInvariant().Contains(text)
                         || x.Department!.ToLowerInvariant().Contains(text))
                .ToList();
        });

    // Bug: NullReferenceException in the sort key for the null department.
    private async void OnSortByDepartment(object? sender, EventArgs e) =>
        await RunAndReport("sort", () =>
            EmployeeList.ItemsSource = _employees.OrderBy(x => x.Department!.ToUpperInvariant()).ToList());

    // Bug: DivideByZeroException, because no employee is in "Finance".
    private async void OnAverageSalary(object? sender, EventArgs e) =>
        await RunAndReport("average-salary", () =>
        {
            var finance = _employees.Where(x => x.Department == "Finance").ToList();
            var average = finance.Sum(x => x.Salary) / finance.Count;
            DisplayAlert("Average salary", $"{average:C0}", "OK");
        });

    // Bug: InvalidOperationException, because David Lee has no hire date.
    private async void OnTenureReport(object? sender, EventArgs e) =>
        await RunAndReport("tenure", () =>
        {
            var years = _employees.Select(x => (DateTime.Today - x.HireDate!.Value).TotalDays / 365).ToList();
            DisplayAlert("Tenure", $"Average tenure: {years.Average():F1} years", "OK");
        });

    // Bug: InvalidOperationException ("Sequence contains no matching element").
    private async void OnLoadMissing(object? sender, EventArgs e) =>
        await RunAndReport("load-employee", () =>
        {
            var employee = _employees.First(x => x.Id == 99);
            DisplayAlert("Employee", employee.Name, "OK");
        });

    // Bug: FormatException when parsing a salary that is not a number.
    private async void OnParseSalary(object? sender, EventArgs e) =>
        await RunAndReport("parse-salary", () =>
        {
            var salary = decimal.Parse("85,000 USD");
            DisplayAlert("Salary", $"{salary:C0}", "OK");
        });

    // Unhandled on purpose: Sentry records it as a crash on the next app start.
    private void OnCrash(object? sender, EventArgs e) =>
        throw new ApplicationException("Unhandled crash test from Employee Grid");
}
