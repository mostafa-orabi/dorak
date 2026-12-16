import React from "react";
import {
  Stethoscope,
  CalendarCheck2,
  Check,
  Clock3,
  BellRing,
  Plus,
  HeartPulse,
} from "lucide-react";
export default function Illustration({ step, L, intro }) {
  const Icon = [Stethoscope, CalendarCheck2, Clock3][step];
  return (
    <aside className="art" aria-hidden="true">
      <div className="orbit">
        <Plus />
        <Plus />
        <Plus />
      </div>
      <div className="mock" key={step}>
        <div className="cardtop">
          <span>
            <Icon />
          </span>
          <b>
            {
              [
                L("اختيار الطبيب", "Your doctor"),
                L("موعد الزيارة", "Your visit"),
                L("تذكرة الحجز", "Visit ticket"),
              ][step]
            }
          </b>
          <Check size={18} />
        </div>
        {step === 0 ? (
          <div className="physician">
            <HeartPulse size={46} />
            <b>{L("د. مريم عادل", "Dr. Mariam Adel")}</b>
            <small>{L("باطنة • ١٥ دقيقة", "Internal medicine • 15 min")}</small>
          </div>
        ) : step === 1 ? (
          <div className="cal">
            {Array.from({ length: 14 }, (_, i) => (
              <span key={i}>{10 + i}</span>
            ))}
          </div>
        ) : (
          <div className="hour">
            <small>{L("موعدك المتوقع", "Estimated time")}</small>
            <strong dir="ltr">09:45</strong>
          </div>
        )}
        <div className="perforation" />
        <div className="stub">
          <b>
            {
              [
                L("٢٠٠ جنيه", "200 EGP"),
                L("الفترة الصباحية", "Morning session"),
                L("رقم الدور", "Queue number"),
              ][step]
            }
          </b>
          {step === 2 ? <strong dir="ltr">#09</strong> : <Check />}
        </div>
        <div className="float">
          <BellRing size={19} />
          {
            [
              L("متاح اليوم", "Available today"),
              L("تم الحجز", "Booked"),
              L("فاضل اتنين قبلك", "Two ahead"),
            ][step]
          }
        </div>
      </div>
      {!intro && (
        <div className="caption">
          <h2>{L("وقتك ليك، ودورك معروف.", "Your visit, on your time.")}</h2>
          <p>
            {L(
              "احجز كشفك وتابع دورك من أي مكان.",
              "Book a visit and follow your place in line.",
            )}
          </p>
        </div>
      )}
    </aside>
  );
}
