import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Phone,
  LockKeyhole,
  UserRound,
  CalendarDays,
} from "lucide-react";
import { phone } from "../core/clinic";
import Illustration from "../components/Illustration";
import { clinicName } from "../brand";
export default function Access({
  L,
  en,
  d,
  date,
  sign,
  register,
  warn,
  intro,
  mode,
  finish,
  active,
}) {
  const [step, stepTo] = useState(0),
    [visible, reveal] = useState(false);
  const signup = mode === "signup",
    Arrow = en ? ArrowRight : ArrowLeft;
  const items = [
    [
      L("اختار طبيبك", "Choose your doctor"),
      L(
        "شوف التخصص وسعر الكشف ومدته، واختار الطبيب المناسب ليك أو لحد من عيلتك.",
        "Compare specialties, fees and visit lengths for yourself or a relative.",
      ),
    ],
    [
      L("حدّد وقت الزيارة", "Plan your visit"),
      L(
        "اختار اليوم والفترة المتاحة. بعد التأكيد هيظهر لك وقت الكشف المتوقع ورقم التذكرة.",
        "Select a day and a session to get an estimated time and a ticket number.",
      ),
    ],
    [
      L("تابع دورك", "Follow your queue"),
      L(
        "اعرف كام شخص قبلك وتابع أي تغيير في ميعادك من صفحة مواعيدي.",
        "See who’s ahead and check Visits for time changes.",
      ),
    ],
  ];
  function submit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    try {
      f.phone = phone(f.phone);
    } catch {
      return warn(
        L(
          "اكتب رقم موبايل مصري صحيح من ١١ رقم.",
          "Enter a valid Egyptian mobile number.",
        ),
      );
    }
    if (signup) {
      if (!f.name.trim()) return warn(L("اكتب اسمك", "Enter your name"));
      return register(f);
    }
    const a = d.users.find(
      (a) => a.phone === f.phone && a.pin === f.pin && !a.disabled,
    );
    if (a) sign(a.id);
    else
      warn(
        L(
          "راجع رقم الموبايل ورمز الدخول وحاول تاني.",
          "Check your mobile number and PIN.",
        ),
      );
  }
  function field(title, name, type, Icon, placeholder, props = {}) {
    return (
      <div className="field">
        <label htmlFor={name}>{title}</label>
        <div>
          <Icon size={19} />
          <input
            id={name}
            name={name}
            type={type}
            placeholder={placeholder}
            required
            {...props}
          />
          {name === "pin" && (
            <button
              type="button"
              aria-label={
                visible
                  ? L("إخفاء الرمز", "Hide PIN")
                  : L("إظهار الرمز", "Show PIN")
              }
              onClick={() => reveal(!visible)}
            >
              {visible ? <EyeOff /> : <Eye />}
            </button>
          )}
        </div>
      </div>
    );
  }
  return (
    <>
      <div className="access">
        {intro ? (
          <div key={step} className="fadein steps">
            <div className="steptop">
              <div className="dots">
                {items.map((_, i) => (
                  <i key={i} className={i === step ? "on" : ""} />
                ))}
              </div>
              <button onClick={() => finish()}>{L("تخطي", "Skip")}</button>
            </div>
            <small>
              {L(...clinicName)}　/　{step + 1} {L("من", "of")} 3
            </small>
            <h1>{items[step][0]}</h1>
            <p>{items[step][1]}</p>
            <button
              className="primary wide"
              onClick={() =>
                step < 2
                  ? stepTo(step + 1)
                  : finish(active ? "login" : "signup")
              }
            >
              {step < 2
                ? L("التالي", "Next")
                : active
                  ? L("العودة", "Return")
                  : L("إنشاء حساب", "Create account")}
              <Arrow />
            </button>
            <div className="below">
              {step > 0 && (
                <button onClick={() => stepTo(step - 1)}>
                  {L("السابق", "Back")}
                </button>
              )}
              {!active && (
                <button onClick={() => finish()}>
                  {L("عندي حساب بالفعل", "I already have an account")}
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <h1>
              {signup
                ? L("إنشاء حساب جديد", "Create an account")
                : L("أهلًا بعودتك", "Welcome back")}
            </h1>
            <p>
              {signup
                ? L(
                    "سجّل بياناتك عشان تحجز أول زيارة.",
                    "Register to book your first visit.",
                  )
                : L(
                    "سجّل دخولك لحجز أو متابعة مواعيدك.",
                    "Sign in to book or manage your visits.",
                  )}
            </p>
            <div className="switch">
              {["login", "signup"].map((v, i) => (
                <button
                  key={v}
                  aria-pressed={v === mode}
                  onClick={() => {
                    finish(v);
                    reveal(false);
                  }}
                >
                  {i
                    ? L("إنشاء حساب", "Create account")
                    : L("تسجيل الدخول", "Sign in")}
                </button>
              ))}
            </div>
            <form key={mode} className="fadein" onSubmit={submit}>
              {signup &&
                field(
                  L("الاسم بالكامل", "Full name"),
                  "name",
                  "text",
                  UserRound,
                  L("الاسم كما تحب أن يظهر", "Your name"),
                  { maxLength: 65 },
                )}
              {field(
                L("رقم الموبايل", "Mobile number"),
                "phone",
                "tel",
                Phone,
                "01X XXXX XXXX",
                { dir: "ltr", autoComplete: "tel" },
              )}
              {signup &&
                field(
                  L("تاريخ الميلاد", "Date of birth"),
                  "birth",
                  "date",
                  CalendarDays,
                  "",
                  { max: date },
                )}
              {field(
                L("رمز الدخول", "PIN"),
                "pin",
                visible ? "text" : "password",
                LockKeyhole,
                L("٤ أرقام", "4 digits"),
                {
                  inputMode: "numeric",
                  maxLength: 4,
                  pattern: "[0-9]{4}",
                  autoComplete: signup ? "new-password" : "current-password",
                },
              )}
              <button className="primary wide">
                {signup
                  ? L("إنشاء حسابي", "Create my account")
                  : L("دخول", "Sign in")}
                <Arrow />
              </button>
            </form>
            <small className="hint">
              {L(
                "نسخة تجريبية محلية · استخدم بيانات وهمية فقط",
                "Local preview · Use fictional details only",
              )}
            </small>
          </>
        )}
      </div>
      <Illustration L={L} step={intro ? step : 2} intro={intro} />
    </>
  );
}
