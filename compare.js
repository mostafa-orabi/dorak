import { seed, book, action, transaction } from "./src/core/clinic.js";
let d = transaction(seed(), (d) => book(d, 1, 0, 0, true));
d = transaction(d, (d) => action(d, 9, "check"));
console.log("Before", d.visits.at(-1).t);
d = transaction(d, (d) =>
  console.table(
    action(d, 9, "approved").map(([planned, mean, moved, violations], i) => ({
      method: ["FCFS", "Hill Climbing", "GA", "Monte Carlo"][i],
      planned,
      mean,
      moved,
      violations,
    })),
  ),
);
console.log("After", d.visits.at(-1).t);
import { plan } from "./src/core/engine.js";
for (const minutes of [15, 30, 45]) {
  const fixture = seed();
  fixture.visits[0].len = minutes;
  const { sort, agent } = plan(fixture, fixture.sessions[0], 540).report;
  console.log("Ticket 1 minutes", minutes);
  console.table({ sort, agent });
}
