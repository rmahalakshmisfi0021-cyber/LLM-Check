const employees = [
  { id: 1, name: "Alice Johnson", department: "Engineering", salary: 95000 },
  { id: 2, name: "Bob Smith", department: "Marketing", salary: 67000 },
  { id: 3, name: "Carla Gomez", department: "Sales", salary: 72000 },
  // Known issue: this record has no department, so the grid throws a TypeError.
  { id: 4, name: "David Lee", department: null, salary: 58000 },
  { id: 5, name: "Eva Brown", department: "Engineering", salary: 101000 },
];

let sortKey = "id";
let filterText = "";

function formatDepartment(employee) {
  return employee.department.toUpperCase();
}

function render() {
  const body = document.getElementById("grid-body");
  const rows = employees
    .filter((e) =>
      `${e.name} ${formatDepartment(e)}`.toLowerCase().includes(filterText)
    )
    .sort((a, b) => (a[sortKey] > b[sortKey] ? 1 : -1));

  body.replaceChildren(
    ...rows.map((e) => {
      const tr = document.createElement("tr");
      for (const value of [e.id, e.name, formatDepartment(e), `$${e.salary.toLocaleString()}`]) {
        const td = document.createElement("td");
        td.textContent = value;
        tr.appendChild(td);
      }
      return tr;
    })
  );
}

function safeRender() {
  try {
    render();
    document.getElementById("error").textContent = "";
  } catch (err) {
    document.getElementById("error").textContent = `Error: ${err.message}`;
    console.error(err);
  }
}

if (typeof document !== "undefined") {
  document.getElementById("search").addEventListener("input", (e) => {
    filterText = e.target.value.toLowerCase();
    safeRender();
  });
  document.querySelectorAll("th button").forEach((btn) =>
    btn.addEventListener("click", () => {
      sortKey = btn.dataset.sort;
      safeRender();
    })
  );
  safeRender();
}

if (typeof module !== "undefined") {
  module.exports = { employees, formatDepartment };
}
