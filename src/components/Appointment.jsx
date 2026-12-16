import React from "react";
import { time, today, line, action } from "../core/clinic";
import { waiting } from "../core/engine";
export default function Appointment({
  b,
  L,
  label,
  d,
  u,
  date,
  save,
  btn,
  unresolved,
  conflict,
  replace,
  person,
  go,
  local,
}) {
  const a = d.sessions[b.sid],
    people = line(d, a),
    pos = people.indexOf(b),
    n = today(d, a);
  return (
    <section key={b.id} className="ticket">
      <small>
        {local(u.people[b.person.split("-")[1]].name)} •{" "}
        {local(d.docs[b.doc].name)} • #{b.id}
      </small>
      {unresolved(a) && waiting(b) ? conflict : <h1 dir="ltr">{time(b.t)}</h1>}
      <b>
        {b.date} · {label(b.priority)} ·{" "}
        {b.status === "active"
          ? L("داخل الكشف", "In progress")
          : label(b.status)}
      </b>
      <div className="stats">
        {[
          [L("ترتيبك", "Position"), pos + 1],
          [L("قبلك", "Ahead"), pos],
          [L("أول تذكرة", "Queue head"), "#" + people[0]?.id],
          [
            L("انتظار بالدقائق", "Wait min"),
            unresolved(a)
              ? "—"
              : Math.max(
                  0,
                  b.t -
                    n +
                    Math.round(
                      (Date.parse(b.date) - Date.parse(date)) / 86400000,
                    ) *
                      1440,
                ),
          ],
        ].map(([title, v]) => (
          <div key={title}>
            <small>{title}</small>
            <h3>{v}</h3>
          </div>
        ))}
      </div>
      <p>
        {L("آخر تغيير", "Last change")} · {label(b.changed)}
      </p>
      {waiting(b) && (
        <>
          {btn(L("تغيير الفترة", "Reschedule"), () => {
            replace(b);
            person(+b.person.split("-")[1]);
            go(1);
          })}
          {btn(label("cancel"), () => {
            if (confirm(L("إلغاء الحجز؟", "Cancel booking?")))
              save((x) => action(x, b.id, "cancel", null, u.id));
          })}
        </>
      )}
    </section>
  );
}
