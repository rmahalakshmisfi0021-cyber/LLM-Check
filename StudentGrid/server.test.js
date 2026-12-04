import test from "node:test";
import assert from "node:assert";
import { server } from "./server.js";

test("POST /api/fail is disabled unless ENABLE_TEST_INCIDENT is true", async () => {
  delete process.env.ENABLE_TEST_INCIDENT;
  await new Promise((r) => server.listen(0, r));
  const res = await fetch(`http://127.0.0.1:${server.address().port}/api/fail`, { method: "POST" });
  server.close();
  assert.equal(res.status, 404);
});
