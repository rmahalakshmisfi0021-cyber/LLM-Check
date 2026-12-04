import http from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { triggerIncident } from "./pagerduty.js";

const DATA_FILE = process.env.STUDENTS_FILE ?? new URL("./students.json", import.meta.url);
const GRADES = ["A", "B", "C", "D", "F"];

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const loadStudents = async () => JSON.parse(await readFile(DATA_FILE, "utf8"));
const saveStudents = (students) => writeFile(DATA_FILE, JSON.stringify(students, null, 2));

async function readBody(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 10_000) throw new HttpError(413, "Request body too large");
  }
  try { return JSON.parse(raw || "{}"); } catch { throw new HttpError(400, "Body must be valid JSON"); }
}

function validate({ name, grade, course }) {
  if (typeof name !== "string" || !name.trim()) throw new HttpError(400, "Name is required");
  if (typeof course !== "string" || !course.trim()) throw new HttpError(400, "Course is required");
  if (!GRADES.includes(grade)) throw new HttpError(400, `Grade must be one of ${GRADES.join(", ")}`);
  return { name: name.trim(), grade, course: course.trim() };
}

const page = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Student Grid</title>
<style>
body{font-family:system-ui,sans-serif;max-width:760px;margin:2rem auto;padding:0 1rem;color:#1f2937}
table{width:100%;border-collapse:collapse;margin:1rem 0}th,td{padding:.5rem;border-bottom:1px solid #e5e7eb;text-align:left}
th{background:#f3f4f6}form{display:flex;gap:.5rem;flex-wrap:wrap}input,select,button{padding:.4rem .6rem;font:inherit}
button{cursor:pointer}#msg{min-height:1.2em}.err{color:#b91c1c}
</style>
<h1>Student Grid</h1>
<form id="add" aria-label="Add student">
<input name="name" placeholder="Name" aria-label="Name" required>
<input name="course" placeholder="Course" aria-label="Course" required>
<select name="grade" aria-label="Grade">${GRADES.map((g) => `<option>${g}</option>`).join("")}</select>
<button>Add student</button>
</form>
<p id="msg" role="status"></p>
<table><thead><tr><th>ID</th><th>Name</th><th>Course</th><th>Grade</th><th></th></tr></thead><tbody id="rows"></tbody></table>
<script>
const msg = document.getElementById("msg"), rows = document.getElementById("rows");
async function api(method, url, body) {
  const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
  const data = r.status === 204 ? null : await r.json();
  if (!r.ok) throw new Error(data.message);
  return data;
}
const show = (text, isErr) => { msg.textContent = text; msg.className = isErr ? "err" : ""; };
async function load() {
  try {
    const students = await api("GET", "/api/students");
    rows.replaceChildren(...students.map((s) => {
      const tr = document.createElement("tr");
      for (const v of [s.id, s.name, s.course]) tr.insertCell().textContent = v;
      const sel = document.createElement("select");
      sel.setAttribute("aria-label", "Grade for " + s.name);
      for (const g of ${JSON.stringify(GRADES)}) sel.add(new Option(g, g, false, g === s.grade));
      sel.onchange = () => api("PUT", "/api/students/" + s.id, { ...s, grade: sel.value }).then(() => show("Grade updated"), (e) => show(e.message, true));
      tr.insertCell().append(sel);
      const del = document.createElement("button");
      del.textContent = "Delete";
      del.onclick = () => api("DELETE", "/api/students/" + s.id).then(load, (e) => show(e.message, true));
      tr.insertCell().append(del);
      return tr;
    }));
  } catch (e) { show(e.message, true); }
}
document.getElementById("add").onsubmit = async (ev) => {
  ev.preventDefault();
  try { await api("POST", "/api/students", Object.fromEntries(new FormData(ev.target))); ev.target.reset(); show("Student added"); load(); }
  catch (e) { show(e.message, true); }
};
load();
</script></html>`;

const json = (res, code, obj) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(obj)); };

async function route(req, res) {
  const { pathname } = new URL(req.url, "http://localhost");
  if (req.method === "GET" && pathname === "/") { res.writeHead(200, { "Content-Type": "text/html" }); return res.end(page); }
  if (pathname === "/api/students") {
    if (req.method === "GET") return json(res, 200, await loadStudents());
    if (req.method === "POST") {
      const input = validate(await readBody(req));
      const students = await loadStudents();
      const student = { id: Math.max(0, ...students.map((s) => s.id)) + 1, ...input };
      await saveStudents([...students, student]);
      return json(res, 201, student);
    }
  }
  const match = pathname.match(/^\/api\/students\/(\d+)$/);
  if (match) {
    const id = Number(match[1]);
    const students = await loadStudents();
    const index = students.findIndex((s) => s.id === id);
    if (index === -1) throw new HttpError(404, `Student ${id} not found`);
    if (req.method === "PUT") {
      students[index] = { id, ...validate(await readBody(req)) };
      await saveStudents(students);
      return json(res, 200, students[index]);
    }
    if (req.method === "DELETE") {
      const [removed] = students.splice(index, 1);
      console.log(`Deleted student ${removed.name.trim()}`);
      await saveStudents(students);
      res.writeHead(204);
      return res.end();
    }
  }
  throw new HttpError(404, "Not found");
}

// Client mistakes (4xx) are answered normally; anything unexpected is a server bug and pages on-call.
export async function reportError(err, req) {
  console.error(err);
  try {
    await triggerIncident({
      summary: `Student Grid: ${err.message} (${req.method} ${req.url})`,
      details: { method: req.method, url: req.url, stack: err.stack },
    });
  } catch (e) {
    console.error("Could not report to PagerDuty:", e.message);
  }
}

export const server = http.createServer(async (req, res) => {
  try {
    await route(req, res);
  } catch (err) {
    if (err instanceof HttpError) return json(res, err.status, { message: err.message });
    json(res, 500, { message: "Something went wrong. The team has been notified." });
    await reportError(err, req);
  }
});

async function crash(err) {
  try { await triggerIncident({ summary: `Student Grid crashed: ${err.message}`, severity: "critical", details: { stack: err.stack } }); } catch {}
  process.exit(1);
}
process.on("uncaughtException", crash);
process.on("unhandledRejection", crash);

if (process.argv[1] === new URL(import.meta.url).pathname) {
  server.listen(process.env.PORT ?? 3000, "0.0.0.0", () => console.log("Student Grid running"));
}
