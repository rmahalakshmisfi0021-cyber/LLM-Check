import test from "node:test";
import assert from "node:assert";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const file = join(await mkdtemp(join(tmpdir(), "students-")), "students.json");
await writeFile(file, JSON.stringify([{ id: 1, name: "Asha Rao", grade: "A", course: "Math" }]));
process.env.STUDENTS_FILE = file;
process.env.PAGERDUTY_INTEGRATION_KEY = "test-key";

const pages = [];
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, opts) => {
  if (String(url).startsWith("https://events.pagerduty.com")) {
    pages.push(JSON.parse(opts.body));
    return { ok: true, json: async () => ({ dedup_key: "d" }) };
  }
  return realFetch(url, opts);
};

const { server } = await import("./server.js");
await new Promise((r) => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}`;
const call = (method, path, body) => realFetch(base + path, { method, headers: { "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
test.after(() => server.close());

test("adds and updates a student", async () => {
  let r = await call("POST", "/api/students", { name: "Dev", course: "Art", grade: "B" });
  assert.equal(r.status, 201);
  const { id } = await r.json();
  r = await call("PUT", `/api/students/${id}`, { name: "Dev", course: "Art", grade: "A" });
  assert.equal((await r.json()).grade, "A");
  assert.equal(pages.length, 0);
});

test("delete currently fails with a TypeError and pages on-call", async () => {
  const r = await call("DELETE", "/api/students/1");
  assert.equal(r.status, 500);
  assert.equal(pages.length, 1);
  assert.match(pages[0].payload.summary, /Cannot read properties of undefined.*DELETE \/api\/students\/1/);
  pages.length = 0;
});

test("client errors return 4xx without paging", async () => {
  assert.equal((await call("POST", "/api/students", { name: "", course: "x", grade: "A" })).status, 400);
  assert.equal((await call("PUT", "/api/students/999", {})).status, 404);
  assert.equal(pages.length, 0);
});

test("unexpected server errors return 500 and trigger a PagerDuty incident", async () => {
  await writeFile(file, "{corrupted");
  const r = await call("GET", "/api/students");
  assert.equal(r.status, 500);
  assert.equal(pages.length, 1);
  assert.match(pages[0].payload.summary, /GET \/api\/students/);
  assert.ok(pages[0].payload.custom_details.stack);
});
