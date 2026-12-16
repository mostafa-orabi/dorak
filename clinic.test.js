import test from "node:test";
import assert from "node:assert/strict";
import {
  seed,
  book,
  action,
  transaction,
  validate,
  apply,
  line,
  phone,
} from "./src/core/clinic.js";
import {
  age,
  overlap,
  factors,
  plan,
  cross,
  rng,
  fits,
} from "./src/core/engine.js";
const date = "2026-12-16";
const add = (d = seed()) => transaction(d, (x) => book(x, 1, 0, 0, true));
const act = (d, e, id = 9) => transaction(d, (x) => action(x, id, e));
test("59 and 60 on visit date", () => {
  assert.equal(age(date, "1966-12-17"), 59);
  assert.equal(age(date, "1966-12-16"), 60);
});
test("combined weight with wait cap", () =>
  assert.deepEqual(
    factors(
      { birth: "1966-12-16", priority: "approved", check: 420 },
      { date },
      540,
      0,
      3,
    ),
    [1, 5, 2, 3, 1],
  ));
test("pending vs approved and no early arrival", () => {
  const d = add();
  assert.equal(d.visits.at(-1).t, 585);
  assert.equal(act(d, "approved").visits.at(-1).t, 585);
  const c = act(d, "check");
  assert.equal(c.visits.at(-1).t, 585);
  assert.equal(act(c, "approved").visits.at(-1).t, 540);
});
test("half open", () => {
  assert(!overlap(0, 10, 10, 15));
  assert(overlap(0, 11, 10, 15));
});
test("duration and breaks", () => {
  const d = seed(),
    b = d.visits[0],
    s = d.sessions[0];
  assert(fits(s, b, 615, []));
  assert(!fits(s, { ...b, len: 20 }, 615, []));
  assert(fits(s, b, 645, []));
});
test("capacity", () => assert.throws(() => book(seed(), 1, 0, 2, false)));
test("duplicate", () => assert.throws(() => add(add())));
test("beneficiary across doctors", () => {
  const d = add();
  const b = d.visits.at(-1);
  assert(!fits(d.sessions[4], { ...b, id: 55, doc: 2 }, 585, [b]));
  assert(
    fits(d.sessions[4], { ...b, id: 55, doc: 2, person: "2-0" }, 585, [b]),
  );
});
test("cancellation", () =>
  assert.equal(line(act(add(), "cancel"), seed().sessions[0]).length, 3));
test("atomic reschedule failure", () => {
  const d = add(),
    snapshot = structuredClone(d);
  assert.throws(() => transaction(d, (x) => book(x, 1, 0, 2, false, 9)));
  assert.deepEqual(d, snapshot);
});
test("active locked", () => {
  const d = act(act(act(add(), "check"), "active", 1), "approved");
  assert.equal(d.visits[0].t, 540);
  assert.equal(d.visits[0].status, "active");
});
test("late goes last", () =>
  assert.equal(line(act(seed(), "late", 1), seed().sessions[0]).at(-1).id, 1));
test("order crossover", () => {
  const r = rng(1);
  for (let i = 0; i < 100; i++)
    assert.deepEqual(cross([1, 2, 3, 4], [4, 3, 2, 1], r).sort(), [1, 2, 3, 4]);
});
test("seeded simulations", () => {
  const d = add();
  assert.deepEqual(
    plan(d, d.sessions[0], 540).metrics,
    plan(d, d.sessions[0], 540).metrics,
  );
});
test("replan after delay", () => {
  const d = add();
  d.sessions[0].delay = 20;
  apply(d, d.sessions[0], "delay");
  validate(d);
  assert(line(d, d.sessions[0])[0].t >= 560);
});
test("two ahead once", () => {
  const d = add();
  apply(d, d.sessions[0], "check");
  assert.equal(d.notes.filter((n) => n.event === "two").length, 1);
});
test("phone normalized", () =>
  assert.equal(phone("01000000001"), phone("+20 1000000001")));
test("patient privacy", () =>
  assert.throws(() => action(seed(), 1, "cancel", null, 1)));
test("day off blocks changes", () =>
  assert.throws(() => transaction(seed(), (x) => (x.sessions[0].off = true))));
import { delaySession } from "./src/core/clinic.js";
test("delay conflict retains visits and accepts alternative", () => {
  const d = transaction(add(), (x) => delaySession(x, x.sessions[0], 130));
  assert(d.sessions[0].conflict);
  assert.equal(line(d, d.sessions[0]).length, 4);
  const next = transaction(d, (x) => book(x, 1, 0, 1, false, 9));
  assert.equal(next.visits.at(-1).sid, 1);
  assert(!next.sessions[0].conflict);
});
test("same weights, different duration changes search while sort stays fixed", () => {
  const d = seed(),
    s = d.sessions[0],
    initial = plan(d, s, 540).report;
  assert.equal(initial.sort.mean, initial.agent.mean);
  d.visits[0].len = 45;
  apply(d, s, "duration");
  validate(d);
  assert.deepEqual(s.report.sort.order, initial.sort.order);
  assert.deepEqual(s.report.agent.order, [2, 3, 1]);
  assert.equal(s.report.sort.mean, 256.99);
  assert.equal(s.report.agent.mean, 211.94);
});
test("intake does not grant priority or leak into messages or comparison", () => {
  const d = seed();
  const b = book(d, 1, 0, 0, false, null, {
    kind: 0,
    symptom: 3,
    detail: "fictional example",
  });
  assert.equal(b.priority, "none");
  assert.equal(b.t, 585);
  assert.equal(b.intake.detail, "fictional example");
  assert(
    !JSON.stringify([d.notes, d.sessions[0].report]).includes(
      "fictional example",
    ),
  );
});

test("seeded Hill Climbing restarts repeat and never worsen the base climb", () => {
  const state = seed();
  const session = state.sessions[0];
  const durations = [25, 25, 20, 15, 10, 25, 5];
  state.visits = durations.map((duration, index) => ({
    ...state.visits[0],
    id: index + 1,
    person: String(index),
    t: session.start + index * 15,
    len: duration,
    priority: index === 5 ? "approved" : "none",
  }));

  const baseOnly = plan(state, session, session.start, undefined, 0);
  const restarted = plan(state, session, session.start);
  const repeated = plan(state, session, session.start);
  assert.deepEqual(restarted, repeated);
  assert.equal(restarted.report.restarts, 5);
  assert.equal(baseOnly.report.restarts, 0);

  // The second metrics row holds Hill Climbing's planned cost before simulation.
  const baseCost = baseOnly.metrics[1][0];
  const restartedCost = restarted.metrics[1][0];
  assert.ok(restartedCost <= baseCost);
  assert.ok(restartedCost < baseCost, "this fixture escapes a local optimum");
});
