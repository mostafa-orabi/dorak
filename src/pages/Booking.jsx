import Intake from "../components/Intake";
import SessionPicker from "../components/SessionPicker";
import React from "react";
import { time, assert, book } from "../core/clinic";
export default function Booking({
  L,
  label,
  d,
  u,
  s,
  doc,
  q,
  save,
  btn,
  input,
  form,
  birth,
  name,
  choose,
  available,
  open,
  options,
  old,
  replace,
  who,
  person,
  urgent,
  ask,
  go,
  select,
  local,
}) {
  const [intake, setIntake] = React.useState(old?.intake || {});
  const ok = available(s),
    next =
      !ok &&
      d.sessions
        .filter((a) => a.doc === s.doc && a.id !== s.id && open(a))
        .sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start)
        .find(available);
  return (
    <div className="booking">
      <SessionPicker {...{ d, s, select, open, L, local, available }} />
      <section className="summary">
        <small>{L("تفاصيل الحجز", "Booking details")}</small>
        <h3>{local(doc.name)}</h3>
        <p dir="ltr">
          {s.date} · {time(s.start)} – {time(s.end)}
        </p>
        <p>
          {doc.fee} {L("جنيه عند الكشف", "EGP at clinic")} · {doc.len}{" "}
          {L("دقيقة", "min")} · {q.length} {L("في الطابور", "in queue")}
        </p>
        {old ? (
          <p>
            #{old.id}{" "}
            {btn(L("تراجع", "Back"), () => {
              replace(null);
              go(0);
            })}
          </p>
        ) : (
          <>
            {options(
              u.people.map((a, i) => [i, local(a.name)]),
              who,
              (i) => {
                person(i);
                setIntake({});
                ask(false);
              },
              L("المستفيد", "Beneficiary"),
            )}
            <details>
              <summary>{L("إضافة قريب", "Save relative")}</summary>
              {form(
                (f) =>
                  save(
                    (x) => {
                      assert(f.name.trim());
                      x.users[u.id].people.push(f);
                    },
                    () => {
                      person(u.people.length);
                      setIntake({});
                      ask(false);
                    },
                  ),
                <>
                  {name}
                  {birth}
                </>,
                L("حفظ", "Save"),
              )}
            </details>
          </>
        )}
        <Intake value={intake} L={L} onChange={setIntake} />
        <label>
          <input
            type="checkbox"
            checked={urgent}
            onChange={(e) => ask(e.target.checked)}
          />{" "}
          {L("طلب أولوية للمراجعة فقط", "Request priority for review only")}
        </label>
        <p className="notice">
          {L(
            "لو الحالة طارئة اتوجه للطوارئ فورًا، متستناش الحجز. الطلب وحده لا يغيّر الدور.",
            "In an emergency seek emergency care immediately. Do not wait for a booking. A request alone has no effect.",
          )}
        </p>
        {ok ? (
          btn(
            L("تأكيد الحجز", "Confirm booking"),
            () =>
              save(
                (x) =>
                  book(x, u.id, who, s.id, urgent, old?.id, {
                    ...intake,
                    detail: intake.symptom === 3 ? intake.detail : "",
                  }),
                () => {
                  go(0);
                  replace(null);
                  ask(false);
                },
              ),
            "primary wide",
          )
        ) : (
          <>
            <b>
              {L(
                "غير متاح أو محجوز بالفعل. غيّر الفترة.",
                "Unavailable or already booked. Choose another session.",
              )}
            </b>
            {next &&
              btn(next.date + " · " + time(next.start), () => select(next.id))}
          </>
        )}
      </section>
    </div>
  );
}
