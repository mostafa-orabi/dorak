import Decision, { Scenario } from "../components/Decision";
import { IntakeSummary } from "../components/Intake";
import React from "react";
import {
  delaySession,
  time,
  line,
  apply,
  book,
  action,
  transaction,
} from "../core/clinic";
import { waiting } from "../core/engine";
export default function Queue({
  L,
  label,
  d,
  u,
  s,
  doc,
  q,
  now,
  save,
  btn,
  input,
  form,
  choose,
  unresolved,
  conflict,
  open,
  local,
}) {
  const run = (b, event, arg) => save((x) => action(x, b.id, event, arg, u.id));
  return (
    <>
      {choose}
      <Example L={L} label={label} />
      {!unresolved(s) && <Decision report={s.report} L={L} label={label} />}
      <section>
        <h3>
          {local(doc.name)} · {q.length}
        </h3>
        {unresolved(s) && conflict}
        {form(
          (f) =>
            save((x) => {
              const a = x.sessions[s.id];
              delaySession(x, a, Number(f.delay));
            }),
          input(
            "delay",
            L(
              "تأخير من بداية الفترة أو الآن بالدقائق",
              "Delay from session start or now, min",
            ),
            "number",
            10,
            { min: 0 },
          ),
          L("تطبيق", "Apply"),
        )}
        {!q.length &&
          L(
            "مفيش حجوزات، اختار فترة تانية",
            "Empty queue. Select another session.",
          )}
        {q.map((b) => {
          const alternative =
            s.conflict &&
            waiting(b) &&
            d.sessions.find((a) => {
              if (a.doc !== s.doc || a.id === s.id || !open(a) || a.conflict)
                return false;
              try {
                transaction(d, (x) =>
                  book(x, b.uid, +b.person.split("-")[1], a.id, false, b.id),
                );
                return true;
              } catch {
                return false;
              }
            });
          const events =
            b.status === "active"
              ? ["done"]
              : [
                  ...(b.priority === "pending" ? ["approved", "rejected"] : []),
                  b.check == null ? "check" : "active",
                  "late",
                  "absent",
                  "cancel",
                ];
          return (
            <article className="queueRow" key={b.id}>
              <div className="line">
                <b dir="ltr">{time(b.t)}</b>
                <b>
                  #{b.id} ·{" "}
                  {local(d.users[b.uid].people[b.person.split("-")[1]].name)}
                </b>
                <small>
                  {label(b.priority)} · {b.len} {L("دقيقة", "min")}
                </small>
              </div>
              <IntakeSummary value={b.intake} L={L} />
              {alternative && (
                <p>
                  {L(
                    "بديل يختاره المريض من تغيير الفترة",
                    "Patient can accept via Reschedule",
                  )}{" "}
                  • {alternative.date} {time(alternative.start)}
                </p>
              )}
              {events.map((e) => (
                <React.Fragment key={e}>
                  {btn(
                    label(e),
                    () => run(b, e),
                    ["approved", "check", "active", "done"].includes(e)
                      ? "primary"
                      : e === "cancel"
                        ? "danger"
                        : "",
                  )}
                </React.Fragment>
              ))}
              <details>
                <summary>
                  {L("تفاصيل القرار والنقل", "Decision and move")}
                </summary>
                <p>
                  {L(
                    "أساس + اعتماد + سن + انتظار + أسبقية",
                    "Base + approval + age + wait + rank",
                  )}{" "}
                  ={" "}
                  <b dir="ltr">
                    {b.parts?.map((v) => +v.toFixed(2)).join(" + ") || "—"}
                  </b>
                </p>
                {b.parts && (
                  <p>
                    {L("الوزن", "Weight")}{" "}
                    {+b.parts.reduce((a, v) => a + v, 0).toFixed(2)} ·{" "}
                    {L("الوقت السابق", "Previous")} {time(b.previous)} ·{" "}
                    {L("تكلفة التغيير", "Move cost")} {b.penalty ?? 0}
                  </p>
                )}
                {label(b.changed)} ·{" "}
                {b.check == null
                  ? L("لا تقديم قبل الحضور", "No advance before arrival")
                  : L("حاضر", "Checked in")}{" "}
                {b.after?.length > 0 && L("• آخر الصف", "• Late tail")}
                {waiting(b) &&
                  form(
                    (f) =>
                      save((x) => {
                        const v = x.visits.find((v) => v.id === b.id);
                        v.len = +f.len;
                        apply(x, x.sessions[s.id], "duration");
                      }),
                    input(
                      "len",
                      L("مدة الزيارة بالدقائق", "Visit minutes"),
                      "number",
                      b.len,
                      { min: 5, max: 120 },
                    ),
                    L("تعديل المدة", "Update duration"),
                  )}
                {waiting(b) &&
                  form(
                    (f) =>
                      run(b, "move", {
                        index: +f.place - 1,
                        reason: f.reason,
                      }),
                    <>
                      {input(
                        "place",
                        L("الترتيب بين المنتظرين", "Waiting position"),
                        "number",
                        1,
                        { min: 1, max: q.filter(waiting).length },
                      )}
                      {input("reason", L("السبب", "Reason"))}
                    </>,
                    label("move"),
                  )}
              </details>
            </article>
          );
        })}
        <details>
          <summary>{L("سجل الإجراءات", "Audit")}</summary>
          {d.audit.map((a, i) => (
            <p key={i}>
              {a.at[0]} {time(a.at[1])} · {d.users[a.actor].name} • #{a.id}{" "}
              {label(a.event)} {a.arg?.reason} {a.arg?.index + 1 || ""}
            </p>
          ))}
        </details>
      </section>
    </>
  );
}
function Example({ L, label }) {
  const [show, toggle] = React.useState(false);
  return (
    <div className="example">
      <button aria-expanded={show} onClick={() => toggle(!show)}>
        {show
          ? L("إغلاق المقارنة", "Close comparison")
          : L(
              "جرّب الفرق بين الفرز والوكيل الذكي",
              "Compare sorting with the AI agent",
            )}
      </button>
      {show && <Scenario L={L} label={label} />}
    </div>
  );
}
