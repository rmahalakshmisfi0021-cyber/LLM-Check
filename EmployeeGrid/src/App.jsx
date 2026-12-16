import * as Sentry from '@sentry/react';
import { useState } from 'react';
import LogoutPage from './LogoutPage.jsx';

const EMPLOYEES = [
  { id: 1, name: 'Alice Johnson', department: 'Engineering', salary: 95000, hireDate: new Date(2019, 2, 1) },
  { id: 2, name: 'Bob Smith', department: 'Marketing', salary: 67000, hireDate: new Date(2021, 6, 15) },
  { id: 3, name: 'Carla Gomez', department: 'Sales', salary: 72000, hireDate: new Date(2020, 0, 10) },
  { id: 4, name: 'David Lee', department: null, salary: 58000, hireDate: null },
  { id: 5, name: 'Eva Brown', department: 'Engineering', salary: 101000, hireDate: new Date(2018, 10, 5) },
];

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

// Each action below contains a deliberate bug so the exceptions show up in Sentry.
export default function App() {
  const [rows, setRows] = useState(EMPLOYEES);
  const [message, setMessage] = useState(null);
  const [crash, setCrash] = useState(false);
  const [loggedOut, setLoggedOut] = useState(false);

  const run = (action, work) => {
    try {
      work();
    } catch (error) {
      Sentry.captureException(error, { tags: { action } });
      setMessage({ title: error.name, text: error.message });
    }
  };

  // Bug: TypeError when filtering, because David Lee has no department.
  const onSearch = (e) =>
    run('search', () => {
      const text = e.target.value.toLowerCase();
      setRows(EMPLOYEES.filter((x) => x.name.toLowerCase().includes(text) || x.department.toLowerCase().includes(text)));
    });

  // Bug: TypeError in the sort key for the null department.
  const onSort = () =>
    run('sort', () =>
      setRows([...EMPLOYEES].sort((a, b) => a.department.toUpperCase().localeCompare(b.department.toUpperCase()))));

  // Bug: no employee is in "Finance", so the average is NaN.
  const onAverage = () =>
    run('average-salary', () => {
      const finance = EMPLOYEES.filter((x) => x.department === 'Finance');
      const average = finance.reduce((s, x) => s + x.salary, 0) / finance.length;
      if (Number.isNaN(average)) throw new RangeError('Cannot average salaries of an empty department');
      setMessage({ title: 'Average salary', text: money.format(average) });
    });

  // Bug: TypeError, because David Lee has no hire date.
  const onTenure = () =>
    run('tenure', () => {
      const years = EMPLOYEES.map((x) => (Date.now() - x.hireDate.getTime()) / (365 * 864e5));
      setMessage({ title: 'Tenure', text: `Average tenure: ${(years.reduce((s, y) => s + y, 0) / years.length).toFixed(1)} years` });
    });

  // Bug: employee #99 does not exist.
  const onLoadMissing = () =>
    run('load-employee', () => {
      const employee = EMPLOYEES.find((x) => x.id === 99);
      setMessage({ title: 'Employee', text: employee.name });
    });

  // Bug: the salary text is not a number.
  const onParse = () =>
    run('parse-salary', () => {
      const raw = '85,000 USD';
      if (!/^\d+(\.\d+)?$/.test(raw)) throw new SyntaxError(`Invalid salary format: "${raw}"`);
      setMessage({ title: 'Salary', text: money.format(Number(raw)) });
    });

  // Unhandled on purpose: thrown during render and caught by Sentry.ErrorBoundary.
  if (crash) throw new Error('Unhandled crash test from Employee Grid');

  if (loggedOut) {
    return <LogoutPage onLogin={() => setLoggedOut(false)} />;
  }

  return (
    <main>
      <header className="page-header">
        <h1>Employee Grid</h1>
        <button type="button" className="secondary" onClick={() => setLoggedOut(true)}>
          Log out
        </button>
      </header>
      <input type="search" aria-label="Filter employees" placeholder="Filter by name or department" onChange={onSearch} />
      <div className="actions">
        <button onClick={onSort}>Sort by department</button>
        <button onClick={onAverage}>Average salary</button>
        <button onClick={onTenure}>Tenure report</button>
        <button onClick={onLoadMissing}>Load employee #99</button>
        <button onClick={onParse}>Parse salary</button>
        <button className="danger" onClick={() => setCrash(true)}>Crash app (unhandled)</button>
      </div>
      {message && (
        <div className="message" role="status">
          <strong>{message.title}</strong>: {message.text}
          <button aria-label="Dismiss" onClick={() => setMessage(null)}>×</button>
        </div>
      )}
      <table>
        <thead>
          <tr><th>ID</th><th>Name</th><th>Department</th><th>Salary</th></tr>
        </thead>
        <tbody>
          {rows.map((e) => (
            <tr key={e.id}>
              <td>{e.id}</td><td>{e.name}</td><td>{e.department ?? '—'}</td><td>{money.format(e.salary)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
