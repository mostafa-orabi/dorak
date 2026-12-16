export const config = {
  population: 24,
  generations: 30,
  mutation: 0.15,
  runs: 100,
  move: 2,
  overtime: 3,
  approval: 5,
  senior: 2,
};

export function rng(seed) {
  return function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function overlap(firstStart, firstEnd, secondStart, secondEnd) {
  return firstStart < secondEnd && secondStart < firstEnd;
}

export function age(date, birth) {
  const years = Number(date.slice(0, 4)) - Number(birth.slice(0, 4));
  const beforeBirthday = date.slice(5) < birth.slice(5);
  return years - Number(beforeBirthday);
}

// Weight components stay in the order displayed in the decision panel.
export function factors(booking, session, now, rank, queueSize) {
  const approval = config.approval * (booking.priority === "approved");
  const senior = config.senior * (age(session.date, booking.birth) >= 60);
  const waited = booking.check == null ? 0 : Math.max(0, now - booking.check);
  const waitBonus = Math.min(3, waited / 30);
  const rankBonus = queueSize < 2 ? 0 : 1 - rank / (queueSize - 1);
  return [1, approval, senior, waitBonus, rankBonus];
}

export function cross(firstParent, secondParent, random) {
  const start = Math.floor(random() * firstParent.length);
  const end = start + 1 + Math.floor(random() * (firstParent.length - start));
  const block = firstParent.slice(start, end);
  const child = secondParent.filter((id) => !block.includes(id));
  child.splice(start, 0, ...block);
  return child;
}

export function live(booking) {
  return !["cancel", "absent"].includes(booking.status);
}

export function waiting(booking) {
  return booking.status === "wait";
}

export function byTime(first, second) {
  return first.t - second.t || first.id - second.id;
}

function conflicts(session, booking, startMinute, other) {
  const sameResource = other.doc === session.doc || other.person === booking.person;
  return other.date === session.date && sameResource &&
    overlap(startMinute, startMinute + booking.len, other.t, other.t + other.len);
}

export function fits(session, booking, startMinute, others) {
  const endMinute = startMinute + booking.len;
  const inSession = startMinute >= session.start && endMinute <= session.end;
  if (session.off || !inSession || !(startMinute >= booking.ready)) {
    return false;
  }
  const hitsBreak = session.breaks.some(([start, end]) =>
    overlap(startMinute, endMinute, start, end)
  );
  return !hitsBreak && !others.some((other) =>
    live(other) && other.id !== booking.id && conflicts(session, booking, startMinute, other)
  );
}

export function plan(state, session, now, manual, restartCount = 5) {
  const visits = state.visits.filter(live);
  const queue = visits
    .filter((booking) => booking.sid === session.id && waiting(booking))
    .sort((first, second) => first.id - second.id);
  const ids = queue.map((booking) => booking.id);
  const fixed = visits.filter((booking) => !ids.includes(booking.id));

  // Freeze weights so every candidate is scored against the same queue.
  const bookings = new Map();
  for (const [rank, booking] of queue.entries()) {
    const parts = factors(booking, session, now, rank, ids.length);
    const weight = parts.reduce((sum, component) => sum + component);
    bookings.set(booking.id, {
      ...booking,
      parts,
      w: weight,
      eligible: Math.max(session.start, booking.ready),
    });
  }

  const activeEnds = fixed
    .filter((visit) => visit.sid === session.id && visit.status === "active")
    .map((visit) => visit.t + visit.len);

  function earliestStart(booking) {
    const arrivalLimit = booking.check == null ? (booking.t ?? 0) : 0;
    return Math.max(session.start + session.delay, now, booking.ready, arrivalLimit, ...activeEnds);
  }

  const cache = new Map();
  const validPlans = [];

  // Decode a ticket order into a feasible timetable, skipping breaks and fixed visits.
  function decode(order, keepTimes = false) {
    const key = order.join(",") + (keepTimes ? "k" : "");
    if (cache.has(key)) {
      return cache.get(key);
    }
    cache.set(key, null);
    let cursor = session.start;
    let weightedWait = 0;
    let penalty = 0;
    let moved = 0;
    const rows = [];

    for (const id of order) {
      const booking = bookings.get(id);
      const missingPredecessor = booking.after?.some((priorId) =>
        ids.includes(priorId) && !rows.some((row) => row.id === priorId)
      );
      if (missingPredecessor) {
        return null;
      }

      let startMinute = Math.max(cursor, earliestStart(booking));
      const locked = keepTimes && booking.t != null;
      if (locked) {
        if (booking.t < startMinute) {
          return null;
        }
        startMinute = booking.t;
      }

      while (startMinute + booking.len <= session.end && !fits(session, booking, startMinute, fixed)) {
        if (locked || session.off) {
          return null;
        }
        const blockingBreak = session.breaks.find(([start, end]) =>
          overlap(startMinute, startMinute + booking.len, start, end)
        );
        const collision = fixed.find((other) => conflicts(session, booking, startMinute, other));
        if (blockingBreak) {
          startMinute = blockingBreak[1];
        } else if (collision) {
          startMinute = collision.t + collision.len;
        } else {
          startMinute++;
        }
      }
      if (startMinute + booking.len > session.end) {
        return null;
      }

      const minutesMoved = booking.t == null ? 0 : Math.abs(startMinute - booking.t);
      penalty += config.move * minutesMoved;
      moved += Number(minutesMoved > 0);
      weightedWait += booking.w * (startMinute - booking.eligible);
      rows.push({ ...booking, t: startMinute, old: booking.t });
      cursor = startMinute + booking.len;
    }

    const candidate = { order, rows, cost: weightedWait + penalty, penalty, moved };
    validPlans.push(candidate);
    cache.set(key, candidate);
    return candidate;
  }

  if (manual) {
    const complete = manual.length === ids.length && ids.every((id) => manual.includes(id));
    return complete ? decode(manual) : null;
  }

  const currentOrder = queue.slice()
    .sort((first, second) => (first.t ?? Infinity) - (second.t ?? Infinity))
    .map((booking) => booking.id);
  const fcfs = decode(ids);
  const saved = decode(currentOrder, true);
  let base = saved || fcfs || decode(currentOrder);

  // Try direct insertion before a bounded fallback search over permutations.
  for (let position = 0; !base && position < ids.length; position++) {
    const order = currentOrder.slice();
    const lastId = order.pop();
    order.splice(position, 0, lastId);
    base = decode(order, true) || decode(order);
  }

  let budget = 1800;
  function search(prefix, remaining) {
    budget--;
    if (budget < 0) {
      return;
    }
    if (!remaining.length) {
      return decode(prefix);
    }
    for (const id of remaining) {
      const rest = remaining.filter((otherId) => otherId !== id);
      const found = search([...prefix, id], rest);
      if (found || budget < 0) {
        return found;
      }
    }
  }

  base = base || search([], ids);
  if (!base) {
    return null;
  }

  function compare(first, second) {
    const difference = first.cost - second.cost || first.moved - second.moved;
    if (difference) {
      return difference;
    }
    for (let index = 0; index < ids.length; index++) {
      if (first.order[index] !== second.order[index]) {
        return first.order[index] - second.order[index];
      }
    }
    return 0;
  }

  // Hill Climbing accepts the best strict improvement among swaps and insertions.
  function climb(startingPlan) {
    let current = startingPlan;
    const stepLimit = ids.length > 12 ? 2 : 16;
    for (let step = 0; step < stepLimit; step++) {
      let best = current;
      for (let from = 0; from < ids.length; from++) {
        for (let to = 0; to < ids.length; to++) {
          if (from === to) {
            continue;
          }
          const swap = current.order.slice();
          const insertion = current.order.slice();
          [swap[from], swap[to]] = [swap[to], swap[from]];
          const [ticket] = insertion.splice(from, 1);
          insertion.splice(to, 0, ticket);
          for (const order of [swap, insertion]) {
            const neighbor = decode(order);
            if (neighbor && compare(neighbor, best) < 0) {
              best = neighbor;
            }
          }
        }
      }
      if (best.cost >= current.cost) {
        break;
      }
      current = best;
    }
    return current;
  }

  let hill = climb(base);

  // Use a separate seed so restarts never consume GA or simulation draws.
  const restartRandom = rng(7313);
  const starts = new Map();
  const baseKey = base.order.join(",");
  const attemptLimit = restartCount * 20;
  for (let attempt = 0; attempt < attemptLimit && starts.size < restartCount; attempt++) {
    if (ids.length < 2) {
      break;
    }
    const order = ids.slice();
    for (let index = order.length - 1; index > 0; index--) {
      const other = Math.floor(restartRandom() * (index + 1));
      [order[index], order[other]] = [order[other], order[index]];
    }
    const key = order.join(",");
    if (key === baseKey || starts.has(key)) {
      continue;
    }
    const candidate = decode(order);
    if (candidate) {
      starts.set(key, candidate);
    }
  }

  // Short or constrained queues may require sampling feasible starts with replacement.
  const feasibleStarts = [...starts.values()];
  if (!feasibleStarts.length) {
    feasibleStarts.push(base);
  }
  for (let restart = 0; restart < restartCount; restart++) {
    const start = feasibleStarts[restart] ??
      feasibleStarts[Math.floor(restartRandom() * feasibleStarts.length)];
    const result = climb(start);
    if (compare(result, hill) < 0) {
      hill = result;
    }
  }

  // Genetic Algorithm seeds feasible orders, then evolves them with two elites.
  const random = rng(313);
  let population = [base, hill];

  function pick() {
    return population[Math.floor(random() * population.length)];
  }

  function mutate(order) {
    const first = Math.floor(random() * order.length);
    const second = Math.floor(random() * order.length);
    [order[first], order[second]] = [order[second], order[first]];
    return order;
  }

  function fitness(candidate) {
    return 1 / (1 + candidate.cost);
  }

  function selectParent() {
    const tournament = [pick(), pick(), pick()];
    tournament.sort((first, second) => fitness(second) - fitness(first));
    return tournament[0].order;
  }

  if (ids.length > 1) {
    for (let attempt = 0; attempt < config.population * 4 && population.length < config.population; attempt++) {
      const order = ids.slice();
      for (let index = 0; index < order.length; index++) {
        mutate(order);
      }
      const candidate = decode(order);
      if (candidate) {
        population.push(candidate);
      }
    }

    for (let generation = 0; generation < config.generations; generation++) {
      const next = population.sort(compare).slice(0, 2);
      for (let attempt = 0; attempt < config.population * 3 && next.length < config.population; attempt++) {
        const child = cross(selectParent(), selectParent(), random);
        if (random() < config.mutation) {
          mutate(child);
        }
        const candidate = decode(child);
        if (candidate) {
          next.push(candidate);
        }
      }
      population = next;
    }
  }
  const geneticBest = population.sort(compare)[0];

  // Monte Carlo shares duration draws by ticket across all candidate timetables.
  const durationRandom = rng(920);
  const draws = Array.from({ length: config.runs }, () =>
    Object.fromEntries(ids.map((id) => {
      const sample = durationRandom();
      const multiplier = sample < 0.2 ? 0.8 : sample < 0.8 ? 1 : 1.3;
      return [id, multiplier];
    }))
  );

  function simulate(candidate) {
    if (!candidate || candidate.mean != null) {
      return;
    }
    let total = 0;
    for (const draw of draws) {
      let endMinute = session.start;
      for (const booking of candidate.rows) {
        let startMinute = Math.max(endMinute, booking.t);
        const duration = booking.len * draw[booking.id];
        for (const [breakStart, breakEnd] of session.breaks) {
          if (overlap(startMinute, startMinute + duration, breakStart, breakEnd)) {
            startMinute = breakEnd;
          }
        }
        total += booking.w * (startMinute - booking.eligible);
        endMinute = startMinute + duration;
      }
      total += candidate.penalty + config.overtime * Math.max(0, endMinute - session.end);
    }
    candidate.mean = total / config.runs;
  }

  const ranked = [...ids].sort((first, second) =>
    bookings.get(second).w - bookings.get(first).w || first - second
  );
  const sorted = decode(ranked);
  const pool = new Map();
  const candidates = [base, fcfs, hill, geneticBest, sorted, ...validPlans.sort(compare)];
  for (const candidate of candidates) {
    if (!candidate) {
      continue;
    }
    simulate(candidate);
    const key = candidate.rows.map((row) => row.id + "@" + row.t).join();
    if (!pool.has(key)) {
      pool.set(key, candidate);
    }
    if (pool.size >= 7) {
      break;
    }
  }

  // Final selection minimizes simulated cost and favors the baseline on ties.
  const winner = [...pool.values()].sort((first, second) => {
    if (first.mean !== second.mean) {
      return first.mean - second.mean;
    }
    if (first === base) {
      return -1;
    }
    if (second === base) {
      return 1;
    }
    return compare(first, second);
  })[0];

  const metrics = [fcfs, hill, geneticBest, winner].map((candidate) => {
    if (!candidate) {
      return null;
    }
    const others = [...fixed, ...candidate.rows];
    const violations = candidate.rows.filter((row) => !fits(session, row, row.t, others));
    return [
      +candidate.cost.toFixed(2),
      +candidate.mean.toFixed(2),
      candidate.moved,
      violations.length,
    ];
  });

  function snapshot(candidate) {
    if (!candidate) {
      return null;
    }
    return {
      order: candidate.order,
      starts: candidate.rows.map((row) => row.t),
      mean: +candidate.mean.toFixed(2),
      moved: candidate.moved,
      penalty: candidate.penalty,
    };
  }

  const report = {
    restarts: restartCount,
    runs: config.runs,
    checked: cache.size,
    shortlist: pool.size,
    ranked,
    sort: snapshot(sorted),
    agent: snapshot(winner),
    fc: snapshot(fcfs),
    hill: snapshot(hill),
    ga: snapshot(geneticBest),
  };
  return { ...winner, metrics, report };
}
