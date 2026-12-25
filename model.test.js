import test from "node:test";
import assert from "node:assert/strict";
import { change, seed, csv, score, record } from "./model.js";
const s = seed(),
  p = s.products[0],
  draft = { ...p, sku: "test-01" };
const add = () => change(s, { action: "Create", rows: [draft] });
test("SKU uniqueness and atomic import", () => {
  assert.throws(
    () =>
      change(s, {
        action: "Import",
        rows: [draft, { ...draft, sku: "TEST-01" }],
      }),
    /Duplicate/,
  );
  assert.equal(s.products.length, 16);
});
test("hierarchy and supplier validation", () => {
  assert.throws(() => record({ ...p, type: "Tees" }));
  assert.throws(() =>
    change(s, { action: "Create", rows: [{ ...draft, supplier: "unknown" }] }),
  );
});
test("draft, submit, return, approve and revise", () => {
  let a = add();
  const run = (action) => change(a, { action, sku: "TEST-01" });
  assert.throws(() => run("Approve"));
  for (const action of ["Submit", "Return", "Submit", "Approve"])
    a = run(action);
  assert.equal(a.products[0].status, "Approved");
  a = change(a, { action: "Edit", sku: "TEST-01", rows: [draft] });
  assert.equal(a.products[0].status, "Draft");
  assert.equal(a.history.length, 7);
});
test("missing details block submission", () => {
  const d = s.products[2];
  assert.ok(score(d) < 100);
  assert.throws(() => change(s, { action: "Submit", sku: d.sku }));
});
test("CSV handles commas and blocks malformed rows", () => {
  assert.equal(
    csv(
      'sku,name,category,type,supplier,material,size\nXX,"A, B",Valves,Ball valves,,Brass,1',
    )[0].name,
    "A, B",
  );
  assert.throws(() => csv("sku\nx"));
});
test("supplier onboarding", () =>
  assert.equal(
    change(s, { action: "Add supplier", supplier: "New" }).suppliers.at(-1),
    "New",
  ));
