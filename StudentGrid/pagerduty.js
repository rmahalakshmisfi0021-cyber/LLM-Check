const EVENTS_URL = "https://events.pagerduty.com/v2/enqueue";

export async function triggerIncident({ summary, severity = "error", source = "student-grid", details = {} }, fetchImpl = fetch) {
  const routingKey = process.env.PAGERDUTY_INTEGRATION_KEY;
  if (!routingKey) throw new Error("PAGERDUTY_INTEGRATION_KEY is not set");
  const res = await fetchImpl(EVENTS_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      routing_key: routingKey,
      event_action: "trigger",
      payload: { summary, source, severity, custom_details: details },
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`PagerDuty rejected event (${res.status}): ${body.message ?? "unknown"}`);
  return body; // { status, message, dedup_key }
}
