# Dorak (دورك): an AI clinic agent that predicts no-shows and plans arrival times

**CS313 Artificial Intelligence** · Faculty of Computers and Information, Tanta University · Team project, 2026

> In many Egyptian clinics, "booking" means *come at 7, first come, first served*. Patients wait for hours, while some booked patients never show up and the doctor sits idle.
> **Dorak** learns which patients are likely to miss their appointment, simulates the evening hundreds of times, and tells every patient the best time to arrive.

Status: **proposal and plan (week 0)**. Results will be added as the prototype produces them. No result numbers are claimed yet.

---

## 1. The problem

**Who suffers, and where?** Patients and doctors in outpatient clinics: private clinics and university-hospital outpatient departments in Egypt.

**Evidence that it is real**

| Finding | Source |
|---|---|
| 46.7% of 484 outpatients at Ain Shams University Hospitals reported long waits (1999) | Journal of the Egyptian Public Health Association, [abstract](https://search.bvsalud.org/gim/resource/pt/emr-51226) |
| Clinics usually overbook "blindly", without considering when a no-show is likely. In the authors' simulations, overbooking only where a no-show is predicted cut patient waiting by at least 6% and overtime by 27% compared with flat overbooking (2014) | Huang and Hanauer, Applied Clinical Informatics, [PMC4187098](https://pmc.ncbi.nlm.nih.gov/articles/PMC4187098) |

We will add local evidence from interviews with clinics in Tanta.

**Why it matters:** hours lost by patients, crowded waiting rooms, idle doctor time, lost clinic income, and patients who give up and never get treated.

## 2. Where is the intelligence?

Traced with the course framework from Section 1 (*AI Around Us*):

| Stage | What Dorak does |
|---|---|
| **Sense** | reads each booking (age, gender, days between booking and visit, SMS reminder, chronic conditions, the patient's past no-shows) and live check-ins |
| **Perceive** | notices who is late, who is absent, and which visit is running long |
| **Represent** | each patient as a show-up probability plus a visit-length distribution; the evening as a list of time slots |
| **Reason / Predict** | *predicts* each patient's chance of not showing up; *reasons* that an absent patient frees a slot |
| **Solve / Plan / Decide** | searches for the arrival times and double-bookings with the best expected outcome |
| **Act** | sends every patient an arrival time, and "come 15 minutes later" messages when plans change |
| **Learn / Adapt** | *adapts* by re-planning live during the evening; *learns* by retraining on the clinic's own new appointments |

The intelligence is not the booking list. It is what Dorak does with the information.

## 3. The agent

### PEAS

| | |
|---|---|
| **Performance measure** | average and maximum patient waiting time; doctor idle time; overtime after closing; share of patients who wait more than 30 minutes |
| **Environment** | one clinic session (for example 7 pm to 11 pm), one doctor (extendable), the list of booked patients, random visit lengths, no-shows and late arrivals |
| **Actuators** | publish each patient's arrival time; send "come later" messages; double-book selected slots; reorder the queue when someone is absent |
| **Sensors** | booking data (patient history, days since booking, SMS reminder, visit type where the clinic records it); check-in events (who arrived, when); start and end time of each consultation |

### Environment properties

| Property | Dorak's environment | Why |
|---|---|---|
| Observable | **Partially observable** | it cannot see who will show up or how long each visit will take |
| Deterministic | **Stochastic** | attendance and visit length are random |
| Episodic | **Sequential** | every arrival time affects everyone after it |
| Static | **Dynamic** | the evening keeps moving while the agent re-plans |
| Discrete | **Continuous time**, discretised into 5-minute slots | |
| Agents | **Single agent** | patients act randomly, not strategically |
| Known | **Partly known** | the rules of the clinic are known; the probabilities are learned from data |

### Climbing the agent ladder (Section 2)

| Agent type | In the clinic |
|---|---|
| Simple reflex | "Everyone come at 7." The same rule every evening, whoever is booked. |
| Model-based | a receptionist who keeps track of who is inside and who is waiting |
| Goal-based | "see every patient before 11 pm" |
| Utility-based | scores every plan with one number: waiting + idle time + overtime, and picks the best |
| **Learning (Dorak)** | learns each patient's no-show chance from 110,527 real appointments, and gets better with the clinic's own data |

Dorak is rational in the course's sense: it cannot know who will show up (*rational is not omniscient*), so it makes the **best expected decision** with what it can perceive and know.

## 4. Methods, and why these

1. **Learning: predict the no-show probability of each appointment.** Simple, explainable models first (Naive Bayes, logistic regression, decision tree). Trained on earlier dates and tested on later dates the model never saw, so the result reflects real future use.
2. **Uncertainty: model the evening as random.** Show-up is a coin flip with the predicted probability; visit length follows a distribution taken from the Tanta clinic interviews (stated as assumptions until measured). A plan is scored by simulating many evenings (Monte Carlo) and averaging waiting, idle time and overtime.
3. **Search: find the best plan.** The plan is an assignment, not a path: each patient gets a time slot, and some slots are double-booked. We compare two searches over complete plans:
   - **Hill climbing** with random restarts: change one arrival time and keep the change if the simulated cost drops.
   - **Genetic algorithm** (Section 7): a chromosome holds one gene per patient, the gene is the time slot; fitness is the simulated expected cost.

**Problem formulation (Section 3 style)**

| | |
|---|---|
| State | a complete plan: an arrival slot for every booked patient |
| Actions | move one patient one slot earlier or later; swap two patients; add or remove a double-booking |
| Constraints | one doctor at a time; arrivals inside the session; nobody booked before the session starts |
| Objective | minimise expected cost = waiting + idle time + overtime (weights chosen with clinic staff) |

**Why not the other methods?**
- *Classical path search (BFS, UCS, A\*)*: there is no path to a goal; only the final plan matters, and its quality is noisy, so search over complete plans fits better.
- *Pure constraint satisfaction*: many plans satisfy the rules; the real question is which one is best under randomness.
- *Fixed rules*: a rule cannot adapt to who is booked tonight. We keep rules as baselines and measure the difference.

## 5. Honest evaluation: baselines Dorak must beat

| Strategy | Description |
|---|---|
| B1: Come at 7 | everyone is told the session start time, first come first served |
| B2: Fixed slots | one patient every average-visit-length minutes |
| B3: Blind overbooking | double-book every k-th slot, regardless of who is booked |
| **Dorak** | risk-aware arrival times and double-booking, found by search |

Metrics: average and maximum wait, doctor idle time, overtime, share of patients waiting more than 30 minutes. Tested on clinic days the model never saw.

## 6. Data

- **[Medical Appointment No Shows](https://www.kaggle.com/datasets/joniarroba/noshowappointments)** (Kaggle, licence CC BY-NC-SA 4.0): 110,527 real appointments from public clinics in Vitória, Brazil, each labelled *showed* or *no-show*. Its 14 columns: patient ID, appointment ID, gender, scheduled day, appointment day, age, neighbourhood, welfare programme (Bolsa Família), hypertension, diabetes, alcoholism, disability, SMS received, no-show.
- **What it does not contain:** visit type, visit length or time of day. Visit lengths and session hours come from the Tanta interviews.
- **Local field data:** short interviews with clinics in Tanta (how they book, typical visit length, how often patients miss). Every number in the project will say whether it comes from Brazil or from Tanta.

## 7. Research we build on

- Huang and Hanauer (2014): predictive, patient-specific overbooking, compared with flat overbooking ([PMC4187098](https://pmc.ncbi.nlm.nih.gov/articles/PMC4187098)).
- LaGanga and Lawrence: the value of overbooking under different no-show rates, using analytical and simulation models ([working paper](https://leeds-faculty.colorado.edu/lawrencs/Research/ApptSched/SchedOvbCost101905.pdf)).
- Li et al. (2019), *Production and Operations Management* 28(8): individualised no-show predictions for overbooking and reminders ([record](https://ideas.repec.org/a/bla/popmgt/v28y2019i8p2068-2086.html)).
- Reading list: Klassen and Yoogalingam (2009), simulation optimisation for outpatient appointments.

## 8. How Dorak uses the whole course

| CS313 phase | In Dorak |
|---|---|
| Foundations: agents, problem formulation | PEAS, environment properties, the agent ladder, the plan as a formulated problem |
| Solving by search: search, constraints | hill climbing and a genetic algorithm over complete plans, with the clinic's rules as constraints |
| Knowledge and reasoning: uncertainty | probabilities, expected cost, Monte Carlo simulation of the evening |
| Learning | the no-show model, tested on future days |

*"Real systems combine every idea from the course."* Dorak is our integrated case.

## 9. Prototype: the Dorak Lab

An interactive web page in the spirit of the course labs:

1. Pick tonight's booked patients (sampled from test days) and see each patient's predicted risk.
2. Press **Plan** and watch the search improve the plan, generation by generation.
3. Watch the same evening simulated under B1, B2, B3 and Dorak side by side: an animated waiting room plus the metrics.
4. **Live mode:** mark a patient absent or a visit running long, and Dorak re-plans and shows the "come later" messages.

## 10. Team and roles

| Role | Responsibility |
|---|---|
| Team lead | problem research, coordination, presentation |
| Learning | no-show model and its evaluation on unseen days |
| Uncertainty and search | the evening simulator, hill climbing and the genetic algorithm |
| Interface | the Dorak Lab web page and visuals |
| Field research and report | clinic interviews, business case, documentation |

## 11. Timeline

| Week | Goal |
|---|---|
| 1 | explore the data, no-show model v1, clinic interviews, simulator v1 |
| 2 | hill climbing and genetic algorithm, baselines, first results |
| 3 | Dorak Lab web page, live re-planning, evaluation on unseen days |
| 4 | visuals, slides, rehearsal |

## 12. What we expect to learn beyond the course

Simulation-based optimisation; testing a model on future data instead of a random split; handling imbalanced data (most patients do show up); how real clinics actually book.

## 13. Business angle

Clinics lose income from empty slots and patients lose hours. Dorak could become a "smart arrival time" add-on for clinic booking, delivered as simple text or WhatsApp messages. (A commercial version would need data with a commercial licence; the Kaggle set is non-commercial.)
