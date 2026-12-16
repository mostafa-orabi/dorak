import { plan, fits, live, waiting, byTime } from "./engine.js";
export const time = (n) =>
  n == null
    ? "—"
    : [Math.floor(n / 60), n % 60]
        .map((x) => String(x).padStart(2, "0"))
        .join(":");
export const minute = (v) => +v.slice(0, 2) * 60 + Number(v.slice(3));
export function clock(demo) {
  if (demo) return ["2026-12-16", 540];
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Cairo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts()
      .map((x) => [x.type, x.value]),
  );
  return [
    p.year + "-" + p.month + "-" + p.day,
    +p.hour * 60 + Number(p.minute),
  ];
}
export const day = (date, i) =>
  new Date(Date.parse(date) + 86400000 * i).toISOString().slice(0, 10);
export const today = (d, s) =>
  s.date === clock(d.demo)[0]
    ? clock(d.demo)[1]
    : s.date < clock(d.demo)[0]
      ? 1440
      : 0;
export function seed(demo = true) {
  const date = clock(demo)[0],
    sessions = [],
    visits = [];
  const docs = [
    "مريم عادل / Mariam Adel",
    "عمر علي / Omar Ali",
    "نور حسن / Nour Hassan",
  ].map((name, id) => ({
    name,
    id,
    spec: ["باطنة / Internal medicine", "عيون / Eyes", "جلدية / Dermatology"][
      id
    ],
    fee: 200 + id * 50,
    len: 15 + 5 * id,
  }));
  for (let i = 0; i < 7; i++)
    for (const doc of docs)
      for (const start of [540, 960]) {
        sessions.push({
          id: sessions.length,
          date: day(date, i),
          doc: doc.id,
          start,
          end: start + (i === 0 && doc.id === 1 && start === 540 ? 60 : 180),
          breaks:
            doc.id === 1 && i === 0 && start === 540
              ? []
              : [[start + 90, start + 105]],
          delay: 0,
        });
      }
  const users = [
    "Owner",
    "سلمى / Salma",
    "ياسين",
    "دينا",
    "مازن",
    "هدى",
    "أحمد",
    "علا",
    "آدم",
    "سارة",
  ].map((name, id) => ({
    id,
    name,
    phone: "20100000000" + id,
    pin: "3130",
    role: id ? "patient" : "owner",
    people: [{ name, birth: "1999-01-01" }],
  }));
  for (let i = 0; i < 8; i++) {
    const s = sessions[i < 3 ? 0 : i < 6 ? 2 : 4],
      len = docs[s.doc].len;
    visits.push({
      id: i + 1,
      uid: i + 2,
      person: i + 2 + "-0",
      birth: "1999-01-01",
      sid: s.id,
      doc: s.doc,
      date,
      t: 540 + (i % 3) * len,
      len,
      status: "wait",
      ready: 540,
      check: 540,
      priority: "none",
      changed: "seed",
    });
  }
  return {
    demo,
    docs,
    users,
    sessions,
    visits,
    notes: [],
    audit: [],
    revision: 0,
  };
}
export function assert(ok, msg = "راجع البيانات / Check entries") {
  if (!ok) throw Error(msg);
}
export function phone(v) {
  const n = v
    .replace(/[٠-٩]/g, (c) => "٠١٢٣٤٥٦٧٨٩".indexOf(c))
    .replace(/[ +()-]/g, "")
    .replace(/^00/, "")
    .replace(/^01/, "201");
  assert(
    /^201[0125]\d{8}$/.test(n),
    "رقم مصري غير صالح / Invalid Egyptian mobile",
  );
  return n;
}
export const line = (d, s) =>
  d.visits
    .filter((b) => b.sid === s.id && live(b) && b.status !== "done")
    .sort(byTime);
export function notify(d, b, event, old) {
  const key = [b.id, event, event === "two" ? 0 : d.revision].join("/");
  if (!d.notes.some((n) => n.key === key))
    d.notes.unshift({
      key,
      event,
      uid: b.uid,
      id: b.id,
      doc: d.docs[b.doc].name,
      date: b.date,
      t: b.t,
      old,
    });
}
export function apply(d, s, event, manual) {
  const p = plan(d, s, today(d, s), manual);
  assert(
    p,
    "تعذر ترتيب الزيارات، جرّب فترة تانية / No plan found, try another session",
  );
  for (const row of p.rows) {
    const b = d.visits.find((x) => x.id === row.id),
      old = b.t;
    b.t = row.t;
    b.parts = row.parts;
    if (old !== b.t) {
      b.previous = old;
      b.penalty = old == null ? 0 : 2 * Math.abs(old - row.t);
      b.changed = event;
      notify(d, b, old == null ? "book" : "change", old);
    }
  }
  const q = line(d, s);
  if (q[2]) notify(d, q[2], "two");
  s.report = p.report ? { ...p.report, event } : null;
  s.conflict = false;
  return p.metrics;
}
export function validate(d) {
  for (const b of d.visits.filter(live)) {
    const s = d.sessions[b.sid];
    assert(
      s.doc === b.doc && s.date === b.date && fits(s, b, b.t, d.visits),
      "تعارض في المواعيد / Schedule conflict",
    );
  }
}
export function book(d, uid, person, sid, urgent, replace, intake) {
  const s = d.sessions[sid],
    u = d.users[uid],
    profile = u.people[person],
    now = today(d, s);
  assert(
    !s.conflict &&
      u.role === "patient" &&
      profile &&
      !d.docs[s.doc].archived &&
      !s.off &&
      now < s.end &&
      s.date <= day(clock(d.demo)[0], 6),
  );
  if (replace != null) {
    const old = d.visits.find((b) => b.id === replace);
    assert(
      old.uid === uid &&
        waiting(old) &&
        old.person === uid + "-" + person &&
        old.sid !== sid,
    );
    old.status = "cancel";
    notify(d, old, "cancel");
    reconcile(d, d.sessions[old.sid], "cancel");
  }
  assert(
    !d.visits.some(
      (b) => b.sid === sid && b.person === uid + "-" + person && live(b),
    ),
    "حجز موجود / Already booked",
  );
  const b = {
    id: d.visits.length + 1,
    uid,
    person: uid + "-" + person,
    birth: profile.birth,
    sid,
    doc: s.doc,
    date: s.date,
    len: d.docs[s.doc].len,
    status: "wait",
    ready: Math.max(now, s.start),
    priority: urgent ? "pending" : "none",
  };
  if (intake)
    b.intake = {
      kind: intake.kind,
      symptom: intake.symptom,
      detail: String(intake.detail || "")
        .trim()
        .slice(0, 80),
    };
  d.visits.push(b);
  apply(d, s, "book");
  return b;
}
export function action(d, id, event, arg, actor = 0) {
  const b = d.visits.find((x) => x.id === id),
    s = d.sessions[b.sid],
    now = today(d, s),
    q = line(d, s);
  const user = d.users[actor];
  assert(
    user &&
      !user.disabled &&
      (user.role !== "patient" || (event === "cancel" && actor === b.uid)),
  );
  assert(event === "done" ? b.status === "active" : waiting(b));
  let manual;
  switch (event) {
    case "approved":
    case "rejected":
      assert(b.priority === "pending");
      b.priority = event;
      break;
    case "check":
      assert(s.date === clock(d.demo)[0] && b.check == null);
      b.check = now;
      break;
    case "active":
      assert(
        !s.conflict &&
          q[0] === b &&
          b.check != null &&
          now >= b.t &&
          now < s.end,
      );
      b.status = event;
      break;
    case "done":
      b.status = event;
      b.len = Math.max(1, Math.min(b.len, now - b.t));
      break;
    case "cancel":
    case "absent":
      b.status = event;
      notify(d, b, "cancel");
      break;
    case "late":
      b.after = q.filter((o) => o !== b && waiting(o)).map((o) => o.id);
      for (const o of q) if (o.after) o.after = o.after.filter((x) => x !== id);
      b.ready = Math.max(b.ready, now);
      break;
    case "move": {
      assert(arg.reason.trim());
      manual = q
        .filter(waiting)
        .map((x) => x.id)
        .filter((x) => x !== id);
      assert(arg.index >= 0 && arg.index <= manual.length);
      manual.splice(arg.index, 0, id);
      break;
    }
    default:
      assert(false);
  }
  d.audit.unshift({ actor, id, event, arg, at: clock(d.demo) });
  return ["cancel", "absent", "done", "late"].includes(event)
    ? reconcile(d, s, event)
    : apply(d, s, event, manual);
}
export function transaction(state, fn) {
  const copy = structuredClone(state);
  copy.revision++;
  fn(copy);
  validate(copy);
  return copy;
}
export function delaySession(d, s, minutes) {
  s.delay = Math.max(0, today(d, s) - s.start) + minutes;
  return reconcile(d, s, "delay");
}
function reconcile(d, s, event) {
  if (plan(d, s, today(d, s))) return apply(d, s, event);
  else {
    s.conflict = true;
    for (const b of line(d, s).filter(waiting)) notify(d, b, "conflict");
  }
}
