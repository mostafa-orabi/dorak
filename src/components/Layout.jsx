import React, { useRef } from "react";
import {
  Globe2,
  Sun,
  Moon,
  LogOut,
  SlidersHorizontal,
  X,
  UserRound,
  ShieldCheck,
  CircleHelp,
} from "lucide-react";
import { clinicName } from "../brand";
export function Brand({ L }) {
  return (
    <span className="logo">
      <svg width="43" height="43" viewBox="0 0 44 44" aria-hidden="true">
        <rect width="44" height="44" rx="14" fill="#007668" />
        <g
          fill="none"
          stroke="white"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M8 17v-3q0-3 3-3h22q3 0 3 3v4a4 4 0 0 0 0 8v4q0 3-3 3H11q-3 0-3-3v-4a4 4 0 0 0 0-8Z" />
          <circle cx="22" cy="22" r="7" />
          <path d="M22 18v4l3 1.5" />
        </g>
      </svg>
      {L("دورك", "Dorak")}
    </span>
  );
}
export function Header({ L, en, english, dark, theme, active, sign, finish }) {
  return (
    <header>
      <div className="wrap tools">
        <Brand L={L} />
        <button className="lang" onClick={() => english(!en)}>
          <Globe2 size={18} />
          {L("English", "العربية")}
        </button>
        <button
          className="round"
          onClick={() => theme(!dark)}
          title={dark ? L("الوضع النهاري", "Light") : L("الوضع الليلي", "Dark")}
          aria-label={
            dark ? L("الوضع النهاري", "Light") : L("الوضع الليلي", "Dark")
          }
        >
          {dark ? <Sun /> : <Moon />}
        </button>
        {active && (
          <button
            className="round"
            aria-label={L("خروج", "Exit")}
            title={L("خروج", "Exit")}
            onClick={() => {
              sign("");
              finish();
            }}
          >
            <LogOut />
          </button>
        )}
      </div>
    </header>
  );
}
export function Footer({ L, show, active, staff, sign, finish, d, reset }) {
  const ref = useRef();
  const join = (id) => {
    ref.current.close();
    finish();
    sign(id);
  };
  return (
    <footer>
      <div className="wrap tools">
        <span>© 2026 {L(...clinicName)}</span>
        <button onClick={show}>
          <CircleHelp />
          {L("إزاي أحجز؟", "How to book")}
        </button>
        <button onClick={() => ref.current.showModal()}>
          <SlidersHorizontal />
          {L("وضع التجربة", "Demo mode")}
        </button>
      </div>
      <dialog ref={ref}>
        <button
          className="round closeBtn"
          aria-label={L("إغلاق", "Close")}
          onClick={() => ref.current.close()}
        >
          <X />
        </button>
        <h3>{L("وضع التجربة", "Demo mode")}</h3>
        <p>
          {L(
            "محاكاة محلية للتدريب. استخدم بيانات وهمية فقط.",
            "Local simulation. Use fictional data only.",
          )}
        </p>
        {!active && (
          <div className="demo">
            <button onClick={() => join(1)}>
              <UserRound />
              {L("دخول سلمى · مريضة", "Salma · Patient")}
            </button>
            <button onClick={() => join(0)}>
              <ShieldCheck />
              {L("دخول مالك العيادة", "Clinic owner")}
            </button>
          </div>
        )}
        {(!active || staff) && (
          <>
            <hr />
            <button
              onClick={() => {
                ref.current.close();
                reset(!d.demo);
              }}
            >
              {d.demo
                ? L("توقيت القاهرة وإعادة ضبط", "Reset to Cairo time")
                : L("توقيت ثابت وإعادة ضبط", "Reset to fixed clock")}
            </button>
            <button
              onClick={() => {
                ref.current.close();
                reset(d.demo);
              }}
            >
              {L("إعادة ضبط", "Reset")}
            </button>
          </>
        )}
      </dialog>
    </footer>
  );
}
