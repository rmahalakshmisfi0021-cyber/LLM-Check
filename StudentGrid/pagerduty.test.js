import test from "node:test";
import assert from "node:assert";
import { triggerIncident } from "./pagerduty.js";

test("sends a trigger event with the routing key from env", async () => {
  process.env.PAGERDUTY_INTEGRATION_KEY = "test-key";
  let sent;
  const fake = async (url, opts) => { sent = { url, body: JSON.parse(opts.body) }; return { ok: true, json: async () => ({ dedup_key: "d1" }) }; };
  const r = await triggerIncident({ summary: "boom" }, fake);
  assert.equal(sent.url, "https://events.pagerduty.com/v2/enqueue");
  assert.equal(sent.body.routing_key, "test-key");
  assert.equal(sent.body.event_action, "trigger");
  assert.equal(r.dedup_key, "d1");
});

test("fails when key missing", async () => {
  delete process.env.PAGERDUTY_INTEGRATION_KEY;
  await assert.rejects(() => triggerIncident({ summary: "x" }, async () => ({})), /not set/);
});

test("startup exception is raised on purpose", async () => {
  const { raiseStartupException } = await import("./server.js");
  assert.throws(() => raiseStartupException(), TypeError);
});
