import React from "react";
import { time, minute, day, seed, assert } from "../core/clinic";
import { live } from "../core/engine";
export default function Management({
  L,
  d,
  owner,
  s,
  doc,
  save,
  register,
  btn,
  input,
  form,
  credentials,
  name,
  choose,
  select,
}) {
  const fields = (a) => (
    <>
      {input("name", L("الطبيب", "Doctor"), "text", a?.name)}
      {input("spec", L("التخصص", "Specialty"), "text", a?.spec)}
      {input("fee", L("السعر", "Fee"), "number", a?.fee ?? 200, { min: 0 })}
      {input("len", L("مدة الكشف", "Minutes"), "number", a?.len ?? 15, {
        min: 5,
        max: 120,
      })}
    </>
  );
  const parse = (f) => ({ ...f, len: +f.len, fee: +f.fee });
  return (
    <>
      {choose}
      <section key={s.id}>
        {form(
          (f) => save((x) => Object.assign(x.docs[s.doc], parse(f))),
          fields(doc),
          L("حفظ للحجوزات الجديدة", "Save for future bookings"),
        )}
        {btn(
          doc.archived ? L("استعادة", "Restore") : L("أرشفة", "Archive"),
          () =>
            save((x) => {
              assert(
                !x.visits.some(
                  (b) => b.doc === s.doc && live(b) && b.status !== "done",
                ),
              );
              x.docs[s.doc].archived = !doc.archived;
            }),
        )}
        {btn(L("تبديل إجازة اليوم", "Toggle day off"), () =>
          save((x) =>
            x.sessions
              .filter((a) => a.date === s.date && a.doc === s.doc)
              .forEach((a) => (a.off = !s.off)),
          ),
        )}
        <details>
          <summary>{L("تعديل الفترة", "Edit session")}</summary>
          {form(
            (f) =>
              save((x) => {
                const a = x.sessions[s.id],
                  start = minute(f.start),
                  end = minute(f.end),
                  lo = minute(f.lo),
                  hi = minute(f.hi);
                assert(
                  start < end &&
                    ((!f.lo && !f.hi) ||
                      (start <= lo && lo < hi && hi <= end)) &&
                    !x.sessions.some(
                      (o) =>
                        o.id !== s.id &&
                        o.doc === s.doc &&
                        o.date === s.date &&
                        o.start < end &&
                        start < o.end,
                    ),
                );
                Object.assign(a, {
                  start,
                  end,
                  breaks: f.lo ? [[lo, hi]] : [],
                });
              }),
            <>
              {input("start", L("بداية", "From"), "time", time(s.start))}
              {input("end", L("نهاية", "To"), "time", time(s.end))}
              {["lo", "hi"].map((k, i) => (
                <React.Fragment key={k}>
                  {input(
                    k,
                    L(
                      i ? "نهاية الراحة" : "بداية الراحة",
                      i ? "Break end" : "Break start",
                    ),
                    "time",
                    time(s.breaks[0]?.[i]),
                    { required: false },
                  )}
                </React.Fragment>
              ))}
            </>,
            L("حفظ", "Save"),
          )}
        </details>
        <details>
          <summary>{L("طبيب جديد", "New doctor")}</summary>
          {form(
            (f) =>
              save(
                (x) => {
                  const id = x.docs.length;
                  x.docs.push({ ...parse(f), id });
                  for (const a of seed(x.demo).sessions.filter(
                    (a) => a.doc === 0,
                  ))
                    x.sessions.push({ ...a, id: x.sessions.length, doc: id });
                },
                () => select(d.sessions.length),
              ),
            fields(),
            L("إضافة", "Add"),
          )}
        </details>
        {owner && (
          <details>
            <summary>{L("إدارة المسؤولين", "Manage admins")}</summary>
            {form(
              (f) => register(f, true),
              <>
                {name}
                {credentials}
              </>,
              L("إضافة مسؤول", "Add admin"),
            )}
            {d.users
              .filter((a) => a.role === "admin")
              .map((a) => (
                <p key={a.id}>
                  {a.name}
                  {btn(
                    a.disabled ? L("تفعيل", "Enable") : L("تعطيل", "Disable"),
                    () => save((x) => (x.users[a.id].disabled = !a.disabled)),
                  )}
                </p>
              ))}
          </details>
        )}
      </section>
    </>
  );
}
