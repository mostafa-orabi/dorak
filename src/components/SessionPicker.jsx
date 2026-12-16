import React from "react";
import { CalendarDays, Clock3, Stethoscope, CheckCircle2 } from "lucide-react";
import { time } from "../core/clinic";
export default function SessionPicker({
  d,
  s,
  select,
  open,
  L,
  local,
  available,
}) {
  const sessions = d.sessions.filter((a) => a.doc === s.doc && open(a));
  const days = [...new Set(sessions.map((a) => a.date))];
  const dateLabel = new Intl.DateTimeFormat(L("ar-EG-u-nu-latn", "en-GB"), {
    weekday: "short",
    timeZone: "UTC",
  });
  return (
    <section className="picker">
      <h3>
        <Stethoscope />
        {L("اختار الطبيب", "Choose your doctor")}
      </h3>
      <div className="doctors">
        {d.docs
          .filter((x) => !x.archived)
          .map((x) => {
            const first = d.sessions.find((a) => a.doc === x.id && open(a));
            return (
              <button
                key={x.id}
                disabled={!first}
                aria-pressed={s.doc === x.id}
                onClick={() => select(first.id)}
              >
                <span className="initial">{local(x.name)[0]}</span>
                <span>
                  <b>{local(x.name)}</b>
                  <small>{local(x.spec)}</small>
                </span>
                {s.doc === x.id && <CheckCircle2 size={18} />}
                <small>
                  {first
                    ? x.fee +
                      L(" جنيه", " EGP") +
                      " · " +
                      x.len +
                      L(" دقيقة", " min")
                    : L("غير متاح", "Unavailable")}
                </small>
              </button>
            );
          })}
      </div>
      <h3>
        <CalendarDays />
        {L("يوم الزيارة", "Visit date")}
      </h3>
      <div className="days">
        {days.map((day) => (
          <button
            key={day}
            aria-pressed={day === s.date}
            onClick={() => select(sessions.find((a) => a.date === day).id)}
          >
            {dateLabel.format(new Date(day))}
            <b dir="ltr">
              {day.slice(8)}/{day.slice(5, 7)}
            </b>
          </button>
        ))}
      </div>
      <h3>
        <Clock3 />
        {L("فترة الكشف", "Session")}
      </h3>
      <div className="slots">
        {sessions
          .filter((a) => a.date === s.date)
          .map((a) => (
            <button
              key={a.id}
              aria-pressed={s.id === a.id}
              onClick={() => select(a.id)}
            >
              <b dir="ltr">
                {time(a.start)} – {time(a.end)}
              </b>
              <small>
                {available(a)
                  ? L("متاح", "Available")
                  : L("غير متاح", "Unavailable")}
              </small>
            </button>
          ))}
      </div>
    </section>
  );
}
