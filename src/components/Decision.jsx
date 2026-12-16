import React from "react";
import { BrainCircuit } from "lucide-react";
import { time } from "../core/clinic";
export default function Decision({ report: r, L, label }) {
  if (!r?.agent.order.length) return null;
  const gain = r.sort ? +(r.sort.mean - r.agent.mean).toFixed(2) : null;
  const row = (title, p) => (
    <div className="comparison">
      <b>{title}</b>
      {p ? (
        <>
          <div className="sequence" dir="ltr">
            {p.order.map((id, i) => (
              <span key={id}>
                #{id}
                <small>{time(p.starts[i])}</small>
              </span>
            ))}
          </div>
          <strong>
            {p.mean.toFixed(2)} <small>{L("نقطة", "pts")}</small>
          </strong>
        </>
      ) : (
        <span>{L("الترتيب يخالف القيود", "Infeasible order")}</span>
      )}
    </div>
  );
  return (
    <section className="decision">
      <h3>
        <BrainCircuit /> {L("قرار وكيل الجدولة", "Scheduling agent")} ·{" "}
        {label(r.event)}
      </h3>
      <p>
        {L(
          "نتيجة آخر تخطيط للمنتظرين. التكلفة الأقل أفضل.",
          "Last plan for waiting patients. Lower cost is better.",
        )}
      </p>
      {row(L("فرز بالوزن", "Weight sort"), r.sort)}
      {row(L("اختيار الوكيل", "Agent choice"), r.agent)}
      <p className="verdict">
        {gain === null
          ? L(
              "الفرز وحده لم ينتج جدولًا صالحًا.",
              "Sorting produced no feasible schedule.",
            )
          : gain === 0
            ? L("تعادل في التكلفة المتوقعة.", "Expected costs tied.")
            : L(
                "انخفاض التكلفة المتوقعة بمقدار ",
                "Expected cost reduced by ",
              ) +
              gain.toFixed(2) +
              L(" نقطة", " points")}
      </p>
      <details>
        <summary>{L("كيف اختار الجدول؟", "How was the plan chosen?")}</summary>
        <p>
          {L(
            "فحص الوكيل " +
              r.checked +
              " محاولة، وقارن " +
              r.shortlist +
              " جداول مختلفة في " +
              r.runs +
              " سيناريو لكل جدول. الفرز يرتب حسب الوزن فقط. الطريقتان تراعيان نفس قيود المواعيد.",
            "The agent checked " +
              r.checked +
              " attempts and compared " +
              r.shortlist +
              " distinct schedules across " +
              r.runs +
              " shared scenarios. Sorting uses weight alone. Both use the same scheduling constraints.",
          )}
        </p>
        {row(L("أسبقية الحجز", "FCFS"), r.fc)}
        {row("Hill Climbing", r.hill)}
        {row("Genetic Algorithm", r.ga)}
        <p>
          {L(
            "تقيّم محاكاة Monte Carlo الانتظار المرجّح وتكلفة تغيير المواعيد وتجاوز وقت الفترة. الأرقام نقاط وليست دقائق.",
            "Monte Carlo scores weighted wait, disruption and overtime. Scores are points, not minutes.",
          )}
        </p>
        {r.sort && (
          <p>
            {L(
              "عدد المواعيد المتغيرة بالفرز ثم بالوكيل",
              "Moved visits, sort then agent",
            )}{" "}
            · {r.sort.moved} / {r.agent.moved}
          </p>
        )}
      </details>
    </section>
  );
}
import { seed } from "../core/clinic";
import { plan } from "../core/engine";
export function Scenario({ L, label }) {
  const [minutes, setMinutes] = React.useState(45);
  const report = React.useMemo(() => {
    const d = seed();
    d.visits[0].len = minutes;
    return { ...plan(d, d.sessions[0], 540).report, event: "duration" };
  }, [minutes]);
  return (
    <div className="scenario">
      <p>
        {L(
          "تجربة منفصلة لا تعدّل الحجوزات. التذاكر 1 و2 و3 حاضرة من 09:00. مدة كل من 2 و3 ربع ساعة. غيّر مدة التذكرة 1 مع ثبات الأوزان.",
          "Independent example. Tickets 1, 2 and 3 arrived at 09:00. Visits 2 and 3 take 15 minutes each. Change visit 1 while keeping weights fixed. No bookings change.",
        )}
      </p>
      {[15, 30, 45].map((n) => (
        <button
          key={n}
          className={minutes === n ? "primary" : ""}
          aria-pressed={minutes === n}
          onClick={() => setMinutes(n)}
        >
          {n} {L("دقيقة", "min")}
        </button>
      ))}
      <Decision report={report} L={L} label={label} />
    </div>
  );
}
