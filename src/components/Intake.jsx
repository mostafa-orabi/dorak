import React from "react";
const kinds = [
  ["كشف جديد", "New visit"],
  ["متابعة", "Follow-up"],
  ["استشارة", "Consultation"],
];
const symptoms = [
  ["ألم", "Pain"],
  ["إرهاق", "Fatigue"],
  ["حكة", "Itching"],
  ["أخرى", "Other"],
];
export function IntakeSummary({ value, L }) {
  if (!value) return null;
  const text = [kinds[value.kind], symptoms[value.symptom]]
    .filter(Boolean)
    .map((pair) => L(...pair));
  if (value.detail) text.push(value.detail);
  return text.length ? (
    <p className="reason">
      {L("سبب الزيارة", "Visit reason")} · {text.join(" · ")}
    </p>
  ) : null;
}
export default function Intake({ value, onChange, L }) {
  const group = (key, title, list) => (
    <fieldset>
      <legend>{title}</legend>
      {list.map((pair, i) => (
        <button
          type="button"
          key={i}
          aria-pressed={value[key] === i}
          onClick={() =>
            onChange({ ...value, [key]: value[key] === i ? null : i })
          }
        >
          {L(...pair)}
        </button>
      ))}
    </fieldset>
  );
  return (
    <div className="intake">
      {group(
        "kind",
        L("نوع الزيارة · اختياري", "Visit type · optional"),
        kinds,
      )}
      {group(
        "symptom",
        L("العرض الأساسي · اختياري", "Main symptom · optional"),
        symptoms,
      )}
      {value.symptom === 3 && (
        <input
          maxLength={80}
          aria-label={L("وصف مختصر", "Short description")}
          placeholder={L(
            "وصف تجريبي مختصر (اختياري)",
            "Short fictional example (optional)",
          )}
          value={value.detail || ""}
          onChange={(e) => onChange({ ...value, detail: e.target.value })}
        />
      )}
      <small>
        {L(
          "بيانات وهمية فقط للمراجعة. الأعراض لا تغيّر الدور تلقائيًا.",
          "Fictional details for review only. Symptoms do not change priority.",
        )}
      </small>
    </div>
  );
}
