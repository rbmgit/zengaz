import assert from "node:assert/strict";
import { randomUUID as uuid } from "node:crypto";
export async function exercise({
  sql,
  users,
  owner,
  op,
  cat,
  connect,
  action,
  session,
}) {
  const site = async (d) => (await owner("select manage_site($1) x", d))[0].x;
  const manage = async (d) =>
    (await owner("select manage_trade($1) x", d))[0].x;
  const service = async (client) => {
    await client.query("set role service_role");
    return async (d) =>
      (
        await client.query("select service_trade($1) x", [
          { actor: users.OWNER, ...d },
        ])
      ).rows[0].x;
  };
  const submit = await service(await session()),
    second = await service(await session());
  for (let role of Object.keys(users)) {
    const u = await connect(role);
    await assert.rejects(u("select service_trade('{}')"));
    await assert.rejects(u("select trade_core('{}',false)"));
    await assert.rejects(u("select * from trades"));
    if (role !== "OWNER") {
      await assert.rejects(u('select manage_site(\'{"kind":"read"}\')'));
      await assert.rejects(u('select manage_trade(\'{"op":"list"}\')'));
    }
  }
  const sku = "ZG-0006",
    lines = [{ sku, qty: 3, unit: 1 }],
    contact = {
      name: "Test fixture",
      phone: "08123456789",
      address: "Test address",
      email: "test@example.invalid",
      company: "Test",
    };
  const order = {
    op: "order",
    lines,
    contact,
    ticket: uuid(),
    expected: 555100,
    shipping: 100,
  };
  await assert.rejects(submit(order));
  await action(owner, "opening", 5, { sku });
  await sql(
    "update products set verification='verified',price_status='approved',verification_notes='fixture',reference_page=1,official_model='fixture',description='Fixture' where sku=$1",
    [sku],
  );
  let x = (
    await sql("select to_jsonb(p) x from products p where sku=$1", [sku])
  )[0].x;
  const verify = {
    kind: "verify",
    version: x.updated_at,
    id: sku,
    data: {
      sku: true,
      name: true,
      price: true,
      specs: true,
      images: true,
      collection: true,
      availability: true,
    },
    evidence: "fixture",
  };
  await site(verify);
  assert.equal(
    (await owner("select site_v4() x"))[0].x.products.find((p) => p.sku === sku)
      .price,
    x.price,
  );
  const art = {
    kind: "article",
    id: "/panduan/test/",
    data: {
      title: "Local fixture",
      description: "Local database test for review",
      source: "https://example.invalid",
      body: "test ".repeat(130),
      links: ["/faq/"],
    },
  };
  await assert.rejects(site({ ...art, state: "published" }));
  await site({ ...art, state: "review" });
  const version = (await site({ kind: "read" })).pages[0].updated;
  await site({ ...art, state: "published", version, due: "2099-01-01" });
  assert.equal((await owner("select site_v4() x"))[0].x.pages.length, 0);
  await assert.rejects(
    site({ kind: "seo", state: "published", id: "/", data: { noindex: true } }),
  );
  console.log(
    "PASS owner verification, role denials, approval requirement, guarded SEO, scheduling",
  );
  const settled = await Promise.allSettled([
    submit(order),
    second({ ...order, ticket: uuid() }),
  ]);
  if (!settled.some((s) => s.value)) throw settled[0].reason;
  assert.equal(settled.filter((s) => s.value).length, 1);
  let t = settled.find((s) => s.value).value;
  const ticket = (await sql("select ticket from trades where id=$1", [t.id]))[0]
    .ticket;
  assert.equal((await submit({ ...order, ticket })).id, t.id);
  await assert.rejects(submit({ ...order, ticket, lines: [{ sku, qty: 1 }] }));
  assert.equal(t.total, x.price * 3 + 100);
  await assert.rejects(action(op, "release", 1, { sku }));
  await submit({ op: "claim", ticket });
  await assert.rejects(submit({ op: "claim", ticket }));
  await submit({
    op: "attach",
    id: t.id,
    url: "https://sandbox.doku.com/checkout-link-v2/example",
  });
  await assert.rejects(submit({ op: "cancel", ticket }));
  const event = {
    op: "provider",
    invoice: "ZG" + t.number,
    transaction: uuid(),
    amount: t.total,
    status: "paid",
    provider_status: "SUCCESS",
    request_id: uuid(),
  };
  await assert.rejects(submit({ ...event, amount: 1 }));
  for (let i = 0; i < 2; i++)
    assert.equal((await submit(event)).status, "paid");
  for (let op of ["processing", "ready_to_ship", "shipped", "delivered"])
    assert.equal(
      (await manage({ op, id: t.id, tracking: "test123" })).status,
      op,
    );
  const refund = {
    op: "refund",
    amount: t.total,
    id: t.id,
    proof: uuid(),
    restock: "yes",
  };
  await manage(refund);
  await assert.rejects(manage(refund));
  const bal = async () =>
    (
      await sql(
        "select sellable,reserved from inventory_balances where sku=$1",
        [sku],
      )
    )[0];
  assert.deepEqual(await bal(), { sellable: 5, reserved: 0 });
  console.log(
    "PASS racing orders, customer price ignored, duplicate submission, protected holds, duplicate payment, mismatch, delivery and refund",
  );
  const quote = await submit({
    ...order,
    op: "quote",
    ticket: uuid(),
    shipping: 0,
    lines: [...lines, { sku: "ZG-0007", qty: 1 }],
  });
  const id = quote.id;
  await manage({ op: "review", id });
  const offer = {
    op: "offer",
    id,
    terms: "terms",
    deadline: new Date(Date.now() + 86400000),
    offers: {
      [sku]: { minimum: 2, price: 100, discount: 10 },
      "ZG-0007": { minimum: 1, price: 300, discount: 0 },
    },
  };
  assert.equal((await manage(offer)).total, 570);
  await manage({ op: "accept", id, proof: "test" });
  await assert.rejects(submit({ op: "convert", id, ticket: uuid() }));
  assert.deepEqual(await bal(), { sellable: 5, reserved: 0 });
  const t2 = await submit({
    ...order,
    op: "quote",
    ticket: uuid(),
    shipping: 0,
  });
  await manage({ op: "review", id: t2.id });
  await manage({ ...offer, id: t2.id });
  await manage({ op: "accept", id: t2.id, proof: "test" });
  const converted = await submit({ op: "convert", id: t2.id, ticket: uuid() });
  assert.equal(converted.total, 270);
  await assert.rejects(submit({ op: "convert", id: t2.id, ticket: uuid() }));
  await sql(
    "update trades set deadline=now()-interval '1 minute' where id=$1",
    [converted.id],
  );
  await submit({ op: "sweep" });
  assert.deepEqual(await bal(), { sellable: 5, reserved: 0 });
  await assert.rejects(submit({ ...order, ticket: uuid(), expected: 1 }));
  for (const outcome of ["denied", "expired", "cancelled", "refunded"]) {
    const ref=uuid(), o = await submit({ ...order, ticket: ref });
    const event = {
      op: "provider",
      invoice: "ZG" + o.number,
      amount: o.total,
      status: "pending",
      transaction: uuid(),
      provider_status: "PENDING",
      request_id: uuid(),
    };
    await submit(event);
    await manage({ op: "note", id: o.id, note: "local review" });
    if (outcome === "refunded") {
      await submit({ ...event, status: "paid", provider_status: "SUCCESS", request_id: uuid() });
      await submit({ ...event, status: "refund_review", provider_status: "REFUNDED", request_id: uuid() });
      await assert.rejects(manage({ op: "processing", id: o.id }));
    }
    for (let i = 0; i < 2; i++)
      await submit({
        ...event,
        status: outcome,
        provider_status: outcome === "denied" ? "FAILED" : outcome.toUpperCase(),
        request_id: uuid(),
      });
    assert.deepEqual(await bal(), { sellable: 5, reserved: 0 });
    assert.equal(
      (await submit({ op: "read", ticket: ref })).payment_state,
      outcome,
    );
  }
  console.log(
    "PASS total mismatch, owner notes, denial, expiry, cancellation and full refund replays, partial refund fulfillment guard",
  );
  const last = { ...order, ticket: uuid() };
  await submit(last);
  await submit({ op: "cancel", ticket: last.ticket });
  assert.deepEqual(await bal(), { sellable: 5, reserved: 0 });
  await sql("update products set price=price+1 where sku=$1", [sku]);
  await assert.rejects(submit({ ...order, ticket: uuid() }));
  console.log(
    "PASS multi-SKU RFQ, net price, acceptance, rollback, single conversion, hold expiry, cancellation, approval invalidation",
  );
}
