import test from "node:test";
import assert from "node:assert/strict";
import worker from "../worker.mjs";

test("scheduled worker invokes the authenticated reconciliation sweep", async (t) => {
  let request;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    request = { url, options };
    return Response.json({ ok: true, reconciled: 0 });
  });
  const waits = [];
  await worker.scheduled(
    { cron: "*/5 * * * *" },
    { JOB_TOKEN: "job-secret", COMMERCE_ORIGIN: "https://zengaz.id" },
    { waitUntil: (promise) => waits.push(promise) },
  );
  assert.equal(waits.length, 1);
  await waits[0];
  assert.equal(request.url, "https://zengaz.id/api/trade/sweep");
  assert.equal(request.options.method, "POST");
  assert.equal(request.options.headers.Authorization, "Bearer job-secret");
});

test("scheduled worker does nothing without a job token", async (t) => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return Response.json({ ok: true });
  });
  const waits = [];
  await worker.scheduled(
    { cron: "*/5 * * * *" },
    { COMMERCE_ORIGIN: "https://zengaz.id" },
    { waitUntil: (promise) => waits.push(promise) },
  );
  assert.equal(calls, 0);
  assert.equal(waits.length, 0);
});

test("scheduled worker surfaces a failed sweep response", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response("failed", { status: 503 }));
  const waits = [];
  await worker.scheduled(
    { cron: "*/5 * * * *" },
    { JOB_TOKEN: "job-secret", COMMERCE_ORIGIN: "https://zengaz.id" },
    { waitUntil: (promise) => waits.push(promise) },
  );
  await assert.rejects(waits[0], /reconciliation sweep 503/);
});
