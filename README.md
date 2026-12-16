# Dorak | دورك • CS313

A single-clinic scheduling demonstration. Use invented data only. Clinical decisions belong to an external clinician. No diagnosis, symptom interpretation or automatic medical priority.

## Windows

فك الضغط، افتح مجلد Dorak وشغل Start-Dorak.cmd لو Node موجود. سيب الشاشة السودا مفتوحة. افتح نفس العنوان في تبويبين عاديين في نفس المتصفح. لو الصفحة فتحت قبل السيرفر اعمل تحديث. من الفوتر افتح وضع التجربة لاختيار حساب أو لإعادة الضبط. ده بيمسح كل تغييرات التجربة.

With Node 22 or 24 installed, the included dist build runs offline with no npm downloads. Run **node offline.js** in the Dorak folder or double-click Start-Dorak.cmd. Open http://127.0.0.1:5173 in both tabs. Stop the server with Ctrl+C before starting another one. Avoid localhost, private windows and other ports because storage is origin-specific.

For development open Command Prompt in the extracted Dorak folder. Use internet for the first install.

```bat
npm install
npm test
npm run compare
npm run dev
```

For a fresh production build stop dev first, then run these commands offline.

```bat
npm run build
npm run preview
```

## Two-minute demonstration

1. Complete the three-step guide or select Skip. Replay using How to book in the footer. Open Demo mode in the footer of each tab for the quick accounts and reset controls. Reset once. Select the fixed demo clock if necessary (16 December 2026 at 09:00 Cairo). Changing clock mode replaces the data. Tab A uses Clinic owner, B uses Salma. One-click sign-in or mobile 01000000000 for owner and 01000000001 for Salma. Both demo PINs are 3130.
2. B chooses Book, Mariam, today, 09:00 to 12:00. Check Request priority and confirm. Ticket 9 receives 09:45. A checks in Salma before recording approval. Pending still gives 09:45.
3. A records Clinician approved. B now shows 09:00. A opens Decision and move to see the weight, then Outbox to preview the change. Never send a message. B cancels. Repeat after reset.
4. For capacity, choose Omar today from 09:00 to 10:00. Three 20-minute visits fill the hour. Choose the alternative only if desired. For conflict handling, book Salma again in Mariam's morning session after reset and record a 130-minute doctor delay. Use Reschedule in B to accept the afternoon.
5. Open docs/Dorak-Slides.html directly. Use arrows or print landscape with browser headers disabled. docs/Notes.md contains Egyptian Arabic speaker notes and ten viva answers.

## Problem and PEAS

The model-based utility agent holds a minute clock, session capacity, bookings, status and prior assignments. It can insert, keep, swap and relocate visits. Its goal is a feasible plan with low expected cost. One decision maker simulates scheduling. The real environment is multi-agent because patients, clinicians and staff act independently. Future arrivals are partially observable, durations stochastic and queues dynamic. Choices are sequential because they change later options. Continuous time is discretized into minutes.

| PEAS | Clinic model |
|---|---|
| Performance | Zero invalid appointments, lower weighted waiting, fewer disruptive moves |
| Environment | Sessions, doctors, patients, arrivals and varying visit lengths |
| Actuators | Assign slots, reorder, offer alternatives, prepare notifications |
| Sensors | Clock, booking events, check-ins, clinician decisions and visit status |

## Method and assumptions

A candidate orders movable ticket IDs in one session. Decode around fixed commitments. Half-open intervals permit adjacent visits. Check duration, availability, breaks, days off, doctor and beneficiary conflicts. Check-in establishes presence and permits earlier service. Otherwise confirmed start is a lower bound. Active and completed visits stay fixed. A late ticket follows all currently waiting tickets. Manual moves require a reason and must pass the decoder. All state changes use a validated draft. Failed rescheduling leaves the original untouched. A successful reschedule creates a fresh ticket and priority request if selected.

The weight is 1 + 5 for approval + 2 for age 60 or older + min(3, checked-in minutes / 30) + booking rank bonus. The earliest movable request gets 1 and latest 0, linearly spaced with 0 for a singleton. IDs encode insertion order. Freeze weights per run. Minimize weighted minutes since session start or later readiness plus twice absolute confirmed minutes moved. Prefer fewer changes then earlier IDs on planned ties. These are classroom choices, not clinical policy.

Compare current plan and FCFS. Try direct insertion and bounded fallback search (1800 nodes). A failed search is inconclusive. Hill Climbing starts from the base plan and makes five random restarts using seed 7313. Each climb takes the best strictly improving swap or insertion for up to 16 rounds, or two above 12 visits. The best of all six results survives. Feasible starts may repeat when the bounded search finds fewer than five alternatives.

لو وقف عند local optimum؟ بنعيد البدء من 5 ترتيبات عشوائية ثابتة الـ seed وبناخد أحسنهم

GA uses feasible seeds, tournament selection with fitness 1/(1+cost), order crossover, swap mutation 0.15, two elites, up to 24 members and 30 generations. Both limit exploration of factorial order spaces. Neither guarantees optimality. No assumptions about course coverage.

Monte Carlo evaluates up to seven distinct plans including baseline with 100 shared seeded draws by ticket. Duration multipliers 0.8, 1, 1.3 have probabilities 0.2, 0.6, 0.2. Simulated starts respect planned times, preceding visits and breaks. Mean weighted wait plus stability and three times mean overtime determines selection, preserving baseline on a tie. Planned feasibility does not guarantee actual completion times. The comparison script reproduces slide 5. Both searches tie at 320 while simulation favors a different order with equal planned cost.

## Files and limits

- src/core/engine.js implements scoring, decoding, search and simulation. src/core/clinic.js handles data, transactions and the clock. src/main.jsx loads React, Bootstrap and local fonts. src/App.jsx coordinates session state. src/pages contains access, booking, queue, messages and management. src/components contains the shared layout, illustration, appointment and session picker. Edit src/brand.js for the clinic display name and src/styles for design tokens. Rebuild after any source change. The onboarding flag dorak.intro.v1 is per browser origin and persists across data resets. clinic.test.js and compare.js run on Node.
- Shared versioned localStorage and tab sessionStorage simulate accounts. Web Locks serialize writes when supported. Without them use one writer at a time. No secure authentication, remote sync, real delivery or external runtime services. WhatsApp links require internet and manual action. Copy works locally on supported browsers.
- Designed for small queues. Planning runs synchronously. The seven-day dataset starts at reset. Reset again on another day for a fresh window. Two editable sessions per doctor per day, one optional break each, specialty stored on the doctor. Real mode starts with the same fictional morning bookings, so historical slots may need staff review. The fixed clock stays at 09:00. Actual overruns require staff delay entry. A failed action can require staff to reschedule or clear a conflict before retrying.
- Before sharing, verify both tabs, tests and slides on the presentation laptop. Include source, lockfile, dist and docs. Exclude node_modules and real personal data. If sharing by Drive or GitHub, check viewer access from a signed-out window and verify the downloaded copy starts. No publication is automated.

## V3 comparison
Open owner → Queue → Compare sorting with the AI agent. Switch ticket 1 between 15 and 45 minutes. This runs the real planner on an isolated fixture. The separate last-plan panel records the most recent automated run, not a prediction from the fixture. A descending weight sort with ID tie-break uses the same decoder, constraints and scenarios. Include that plan in the shortlist when feasible. The visit type and main symptom are optional fictional inputs stored locally for staff review only. Never enter real health data.
