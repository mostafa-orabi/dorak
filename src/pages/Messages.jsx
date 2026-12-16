import React from "react";
import { Bell } from "lucide-react";
import { time } from "../core/clinic";
export default function Messages({
  L,
  label,
  d,
  u,
  staff,
  btn,
  conflict,
  local,
}) {
  const notes = d.notes.filter((n) => staff || n.uid === u.id);
  return (
    <section>
      <h3>{L("التنبيهات", "Updates")}</h3>
      {staff && (
        <p>
          {L(
            "معاينة فقط. الإرسال يدوي، لا ترسل رسائل حقيقية.",
            "Preview only. Sending is manual. Never send real messages.",
          )}
        </p>
      )}
      {!notes.length && (
        <div className="quiet">
          <Bell size={32} />
          <p>
            {L(
              "هتلاقي هنا أي تحديث على مواعيدك",
              "Appointment updates will appear here",
            )}
          </p>
        </div>
      )}
      {notes.map((n) => {
        const msg = [
          n.event === "cancel" ? L("تم الإلغاء", "Cancelled") : label(n.event),
          local(n.doc),
          n.date,
          "#" + n.id,
          n.old != null
            ? time(n.old) + " → " + time(n.t)
            : n.event === "conflict"
              ? "—"
              : time(n.t),
        ].join(" • ");
        return (
          <article key={n.key}>
            {msg}
            {staff && (
              <div>
                {btn(L("نسخ", "Copy"), () =>
                  navigator.clipboard.writeText(msg),
                )}
                <a
                  href={
                    "https://wa.me/" +
                    d.users[n.uid].phone +
                    "?text=" +
                    encodeURIComponent(msg)
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  WhatsApp ↗
                </a>
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}
