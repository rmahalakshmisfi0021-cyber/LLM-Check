import http from "node:http";
import { triggerIncident } from "./pagerduty.js";

const students = [
  { id: 1, name: "Asha Rao", grade: "A", course: "Math" },
  { id: 2, name: "Ben Carter", grade: "B", course: "Physics" },
  { id: 3, name: "Chen Li", grade: "A", course: "Chemistry" },
];

const page = `<!doctype html><meta charset="utf-8"><title>Student Grid</title>
<h1>Student Grid</h1>
<table border="1" cellpadding="6"><thead><tr><th>ID</th><th>Name</th><th>Grade</th><th>Course</th></tr></thead><tbody id="b"></tbody></table>
<p><button id="t">Trigger test incident</button> <span id="m"></span></p>
<script>
fetch("/api/students").then(r=>r.json()).then(s=>{b.innerHTML=s.map(x=>"<tr><td>"+x.id+"</td><td>"+x.name+"</td><td>"+x.grade+"</td><td>"+x.course+"</td></tr>").join("")});
t.onclick=async()=>{const r=await fetch("/api/fail",{method:"POST"});m.textContent=(await r.json()).message};
</script>`;

const json = (res, code, obj) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(obj)); };

export const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/") { res.writeHead(200, { "Content-Type": "text/html" }); return res.end(page); }
  if (req.method === "GET" && req.url === "/api/students") return json(res, 200, students);
  if (req.method === "POST" && req.url === "/api/fail") {
    try {
      throw new Error("Simulated Student Grid failure");
    } catch (err) {
      try {
        const r = await triggerIncident({ summary: `Student Grid: ${err.message}`, details: { stack: err.stack } });
        return json(res, 200, { message: `Incident triggered (dedup_key ${r.dedup_key})` });
      } catch (e) {
        return json(res, 502, { message: e.message });
      }
    }
  }
  json(res, 404, { message: "not found" });
});

process.on("uncaughtException", async (err) => {
  try { await triggerIncident({ summary: `Student Grid crashed: ${err.message}`, severity: "critical", details: { stack: err.stack } }); } catch {}
  process.exit(1);
});

if (process.argv[1] === new URL(import.meta.url).pathname) {
  server.listen(process.env.PORT ?? 3000, async () => {
    console.log("Student Grid running");
    try {
      raiseStartupException();
    } catch (err) {
      try {
        const r = await triggerIncident({ summary: `Student Grid startup exception: ${err.message}`, details: { stack: err.stack } });
        console.log(`Startup incident triggered (dedup_key ${r.dedup_key})`);
      } catch (e) {
        console.error(`Startup incident not sent: ${e.message}`);
      }
    }
  });
}

// Intentional exception, raised on every start, to test the PagerDuty integration end to end.
export function raiseStartupException() {
  const student = students.find((s) => s.id === 999);
  return student.name.toUpperCase(); // TypeError: student is undefined
}
