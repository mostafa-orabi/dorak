import Management from "./pages/Management";
import Queue from "./pages/Queue";
import Messages from "./pages/Messages";
import Booking from "./pages/Booking";
import Appointment from "./components/Appointment";
import React, { useState as use, useEffect } from "react";
import {
  time,
  clock,
  day,
  today,
  seed,
  assert,
  phone,
  line,
  book,
  transaction,
} from "./core/clinic";
import { live, waiting } from "./core/engine";
const key = "dorak.v1",
  read = () => JSON.parse(localStorage.getItem(key)) || seed();
if (!localStorage.getItem(key))
  localStorage.setItem(key, JSON.stringify(seed()));
export default function App() {
  const [d, set] = use(read),
    [account, login] = use(sessionStorage.uid ?? ""),
    [en, english] = use(localStorage.lang === "en"),
    [dark, theme] = use(localStorage.dark === "true"),
    [tab, go] = use(0),
    [sid, select] = use(0),
    [who, person] = use(0),
    [urgent, ask] = use(false),
    [old, replace] = use(null),
    [error, warn] = use(""),
    [, tick] = use(0);
  const L = (a, b) => (en ? b : a);
  const names = {
    duration: ["تعديل المدة", "Duration change"],
    conflict: ["راجع الإدارة لتغيير الفترة", "Contact staff to reschedule"],
    book: ["تأكيد الحجز", "Confirmation"],
    change: ["تغيير الموعد", "Time changed"],
    two: ["فاضل اتنين قبلك", "Two ahead"],
    cancel: ["إلغاء", "Cancel"],
    late: ["تأخير المريض", "Late"],
    check: ["تسجيل حضور", "Check in"],
    active: ["بدء", "Start"],
    done: ["إنهاء", "Finish"],
    absent: ["غياب", "No-show"],
    approved: ["اعتماد الطبيب", "Clinician approved"],
    rejected: ["رفض الطبيب", "Clinician rejected"],
    pending: ["طلب قيد المراجعة", "Pending request"],
    delay: ["تأخير الطبيب", "Doctor delay"],
    move: ["نقل يدوي", "Manual move"],
    seed: ["حجز سابق", "Existing"],
    wait: ["انتظار", "Waiting"],
    none: ["عادي", "Standard"],
  };
  const label = (k) => L(...names[k]);
  useEffect(() => {
    const sync = (e) => {
      if (e.key === key) {
        const latest = read();
        if (JSON.parse(e.oldValue || "{}").epoch !== latest.epoch) sign("");
        set(latest);
      }
    };
    window.addEventListener("storage", sync);
    const i = setInterval(() => tick(Date.now()), 15000);
    return () => {
      clearInterval(i);
      window.removeEventListener("storage", sync);
    };
  }, []);
  useEffect(() => {
    const h = document.documentElement;
    h.dir = en ? "ltr" : "rtl";
    h.lang = localStorage.lang = en ? "en" : "ar";
    localStorage.dark = dark;
    h.dataset.bsTheme = dark ? "dark" : "light";
  }, [en, dark]);
  const u = account === "" ? null : d.users[+account],
    staff = u && u.role !== "patient",
    owner = u?.role === "owner",
    s = d.sessions[sid] || d.sessions[0],
    doc = d.docs[s.doc],
    q = line(d, s),
    [date, now] = clock(d.demo);
  function sign(id) {
    sessionStorage.uid = id;
    login(id);
    go(0);
    person(0);
    select(0);
    ask(false);
    replace(null);
    warn("");
  }
  async function save(fn, after, reset = false) {
    const write = () => {
      const current = read();
      assert(
        current.revision === d.revision,
        L("الجدول اتغير، راجع وحاول تاني", "Schedule changed, retry"),
      );
      assert(!current.users[account]?.disabled || reset);
      const next = transaction(current, fn);
      localStorage.setItem(key, JSON.stringify(next));
      set(next);
      warn("");
      after?.();
    };
    try {
      if (navigator.locks) await navigator.locks.request(key, write);
      else write();
    } catch (e) {
      set(read());
      warn(e.message);
      scrollTo(0, 0);
    }
  }
  const reset = (demo) => {
    if (
      confirm(
        L(
          "استبدال كل البيانات التجريبية في التبويبات؟",
          "Replace all demo data in all tabs?",
        ),
      )
    )
      save(
        (x) =>
          Object.assign(x, seed(demo), {
            revision: x.revision,
            epoch: Date.now(),
          }),
        () => sign(""),
        true,
      );
  };
  const btn = (title, click, cls = "", disabled = false) => (
    <button type="button" className={cls} disabled={disabled} onClick={click}>
      {title}
    </button>
  );
  const input = (name, title, type = "text", v = "", attrs = {}) => (
    <label>
      {title}
      <input required name={name} type={type} defaultValue={v} {...attrs} />
    </label>
  );
  const form = (fn, children, title) => (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        fn(Object.fromEntries(new FormData(e.target)));
      }}
    >
      {children}
      <button className="primary">{title}</button>
    </form>
  );
  function register(f, admin = false) {
    let id;
    save(
      (x) => {
        const number = phone(f.phone);
        assert(
          !x.users.some((a) => a.phone === number),
          L("الرقم مسجل", "Phone already used"),
        );
        assert(f.name.trim() && (!admin || owner));
        id = x.users.length;
        x.users.push({
          ...f,
          id,
          phone: number,
          role: admin ? "admin" : "patient",
          people: [{ name: f.name, birth: f.birth }],
        });
      },
      () => {
        if (!admin) sign(id);
      },
    );
  }
  const birth = input("birth", L("تاريخ الميلاد", "Birth date"), "date", "", {
    max: date,
  });
  const credentials = (
    <>
      {input("phone", L("واتساب تجريبي", "Demo WhatsApp"), "tel")}
      {input(
        "pin",
        L("رمز تجريبي ٤ أرقام", "4-digit demo PIN"),
        "password",
        "",
        { pattern: "[0-9]{4}" },
      )}
    </>
  );
  const name = input("name", L("الاسم", "Name"));
  const open = (a) =>
    !a.off &&
    !d.docs[a.doc].archived &&
    today(d, a) < a.end &&
    a.date <= day(date, 6);
  const options = (list, value, change, title) => (
    <label>
      {title}
      <select value={value} onChange={(e) => change(+e.target.value)}>
        {list.map(([id, t]) => (
          <option key={id} value={id}>
            {t}
          </option>
        ))}
      </select>
    </label>
  );
  useEffect(() => {
    if (!staff && !open(s)) {
      const a =
        d.sessions.find((a) => a.doc === s.doc && open(a)) ||
        d.sessions.find(open);
      if (a) select(a.id);
    }
  }, [d, staff, s, now]);
  const sessions = d.sessions.filter(
    (a) => a.doc === s.doc && (staff || open(a)),
  );
  const choose = (
    <section>
      <div className="row g-2">
        {[
          options(
            d.docs
              .filter((a) => staff || !a.archived)
              .map((a) => [a.id, local(a.name) + " · " + local(a.spec)]),
            s.doc,
            (id) =>
              select(
                (
                  d.sessions.find((a) => a.doc === id && (staff || open(a))) ||
                  d.sessions.find((a) => a.doc === id)
                ).id,
              ),
            L("الطبيب والتخصص", "Doctor and specialty"),
          ),
          options(
            [...new Set(sessions.map((a) => a.date))].map((v) => [
              sessions.find((a) => a.date === v).id,
              v,
            ]),
            sessions.find((a) => a.date === s.date)?.id ?? -1,
            select,
            L("اليوم", "Date"),
          ),
          options(
            sessions
              .filter((a) => a.date === s.date)
              .map((a) => [
                a.id,
                time(a.start) + " – " + time(a.end) + (a.off ? " ×" : ""),
              ]),
            s.id,
            select,
            L("الفترة", "Session"),
          ),
        ].map((c, i) => (
          <div key={i} className="col-md-4">
            {c}
          </div>
        ))}
      </div>
    </section>
  );
  function available(a) {
    if (a.conflict || !open(a) || old?.sid === a.id) return false;
    try {
      transaction(d, (x) => book(x, u.id, who, a.id, urgent, old?.id));
      return true;
    } catch {
      return false;
    }
  }
  const unresolved = (a) =>
    a.conflict || line(d, a).some((b) => waiting(b) && b.t < today(d, a));
  const conflict = (
    <strong role="alert">
      {L(
        "الموعد محتاج مراجعة من الإدارة. اختر فترة بديلة.",
        "Staff review needed. Choose another session.",
      )}
    </strong>
  );
  const mine = d.visits.filter(
    (b) => b.uid === u?.id && live(b) && b.status !== "done",
  );

  function local(value) {
    const parts = value.split(" / ");
    return parts[en ? 1 : 0] || parts[0];
  }
  const view = {
    L,
    label,
    d,
    u,
    staff,
    owner,
    s,
    doc,
    q,
    date,
    now,
    sign,
    save,
    register,
    btn,
    input,
    form,
    birth,
    credentials,
    name,
    choose,
    available,
    unresolved,
    conflict,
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
  };
  const [intro, setIntro] = use(!localStorage.getItem("dorak.intro.v1") && !u);
  const [mode, setMode] = use("login");
  function finish(next = "login") {
    localStorage.setItem("dorak.intro.v1", "1");
    setMode(next);
    setIntro(false);
    warn("");
  }
  const active = u && !u.disabled;
  const tabs = staff
    ? [L("الطابور", "Queue"), L("الإدارة", "Manage"), L("الرسائل", "Outbox")]
    : [
        L("مواعيدي", "Visits"),
        L("حجز جديد", "Book"),
        L("التنبيهات", "Updates"),
      ];
  const icons = staff
    ? [Users, Settings2, Send]
    : [CalendarDays, CalendarPlus, Bell];
  const shell = {
    L,
    en,
    english,
    dark,
    theme,
    sign,
    active,
    staff,
    d,
    reset,
    date,
    now,
    finish,
  };
  return (
    <>
      <Header {...shell} />
      <main className={"wrap " + (active && !intro ? "workspace" : "public")}>
        {error && (
          <div role="alert" className="notice">
            {error} {btn(L("إغلاق", "Dismiss"), () => warn(""))}
          </div>
        )}
        {!active || intro ? (
          <div className={"entry " + (intro ? "tour" : "")}>
            <Access
              key={intro ? "intro" : "access"}
              {...view}
              {...shell}
              intro={intro}
              mode={mode}
              warn={warn}
            />
          </div>
        ) : (
          <>
            <div className="heading">
              <div>
                <small>
                  {staff
                    ? L("إدارة العيادة", "Clinic operations")
                    : L("حساب المريض", "Patient account")}{" "}
                  / {local(u.name)}
                </small>
                <h2>{tabs[tab]}</h2>
              </div>
              <span className="stamp">
                <Clock3 size={16} />
                {d.demo && L("تجريبي", "Demo")}{" "}
                <bdi>
                  {date} · {time(now)}
                </bdi>
              </span>
            </div>
            <nav>
              {tabs.map((t, i) => {
                const Icon = icons[i];
                return (
                  <button
                    key={i}
                    aria-current={i === tab ? "page" : undefined}
                    onClick={() => {
                      go(i);
                      replace(null);
                      warn("");
                    }}
                  >
                    <Icon size={18} />
                    {t}
                  </button>
                );
              })}
            </nav>
            <div key={tab} className="fadein">
              {tab === 2 ? (
                <Messages {...view} />
              ) : staff ? (
                tab === 0 ? (
                  <Queue {...view} />
                ) : (
                  <Management {...view} />
                )
              ) : tab === 1 ? (
                <Booking {...view} />
              ) : (
                <div className="grid">
                  <div>
                    {mine.length ? (
                      mine.map((b) => (
                        <Appointment key={b.id} b={b} {...view} />
                      ))
                    ) : (
                      <section className="empty">
                        <CalendarPlus size={42} />
                        <h3>{L("مفيش مواعيد قادمة", "No upcoming visits")}</h3>
                        <p>
                          {L(
                            "اختار الطبيب والفترة المناسبة ليك أو لأحد أفراد عيلتك.",
                            "Choose a doctor and session for yourself or a relative.",
                          )}
                        </p>
                        {btn(
                          L("احجز موعد", "Book a visit"),
                          () => go(1),
                          "primary",
                        )}
                      </section>
                    )}
                  </div>
                  <Messages {...view} />
                </div>
              )}
            </div>
          </>
        )}
      </main>
      <Footer
        {...shell}
        show={() => {
          setIntro(true);
          warn("");
          scrollTo(0, 0);
        }}
      />
    </>
  );
}
import {
  CalendarDays,
  CalendarPlus,
  Users,
  Settings2,
  Bell,
  Send,
  Clock3,
} from "lucide-react";
import { Header, Footer } from "./components/Layout";
import Access from "./pages/Access";
