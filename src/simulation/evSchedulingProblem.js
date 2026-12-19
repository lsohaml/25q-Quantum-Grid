/**
 * Provider-independent definition of the 25-decision EV charging problem.
 * Candidate order defines variable/qubit order: candidate i maps to x_i.
 * This module only defines and scores the problem; it does not run quantum jobs.
 */
export const MAX_QUBITS = 25;

function clampSlots(slots, eligibleCount) {
  return Math.max(0, Math.min(MAX_QUBITS, eligibleCount, Math.floor(slots)));
}

export function createEvSchedulingProblem(candidates, requestedSlots) {
  if (!Array.isArray(candidates) || candidates.length === 0 || candidates.length > MAX_QUBITS) {
    throw new RangeError(`Provide between 1 and ${MAX_QUBITS} EV candidates.`);
  }
  if (!Number.isFinite(Number(requestedSlots)) || Number(requestedSlots) < 0) {
    throw new RangeError("Requested charger slots must be a non-negative number.");
  }

  const ids = new Set();
  const normalized = candidates.map((candidate, index) => {
    if (!candidate || candidate.id == null || ids.has(String(candidate.id))) {
      throw new TypeError(`Candidate ${index + 1} must have a unique id.`);
    }
    ids.add(String(candidate.id));
    const priority = Number(candidate.priority);
    if (!Number.isFinite(priority) || priority < 0) {
      throw new TypeError(`Candidate ${candidate.id} must have a non-negative numeric priority.`);
    }
    return {
      ...candidate,
      id: String(candidate.id),
      priority,
      available: candidate.available !== false,
    };
  });

  const eligibleCount = normalized.filter((candidate) => candidate.available).length;
  const slots = clampSlots(requestedSlots, eligibleCount);
  const eligiblePriorityTotal = normalized.reduce(
    (total, candidate) => total + (candidate.available ? candidate.priority : 0),
    0,
  );
  // Any wrong slot count costs more than the entire possible priority swing.
  const slotPenalty = eligiblePriorityTotal + 1;
  // Selecting an unavailable EV must remain worse than every feasible schedule.
  const unavailablePenalty = eligiblePriorityTotal + slotPenalty * (normalized.length + 1) + 1;

  const linear = normalized.map((candidate, index) => ({
    index,
    id: candidate.id,
    coefficient: slotPenalty * (1 - 2 * slots)
      - (candidate.available ? candidate.priority : 0)
      + (candidate.available ? 0 : unavailablePenalty),
  }));
  const quadratic = [];
  for (let i = 0; i < normalized.length; i += 1) {
    for (let j = i + 1; j < normalized.length; j += 1) {
      quadratic.push({ i, j, coefficient: 2 * slotPenalty });
    }
  }

  return {
    variableCount: normalized.length,
    qubitCount: normalized.length,
    slots,
    candidates: normalized,
    variableOrder: normalized.map((candidate) => candidate.id),
    objective: {
      name: "priority-weighted EV charging with an exact charger-slot constraint",
      sense: "minimize",
      constant: slotPenalty * slots * slots,
      slotPenalty,
      unavailablePenalty,
      linear,
      quadratic,
    },
  };
}

export function scoreEvSchedule(problem, bitstring) {
  const bits = String(bitstring).replaceAll(/[^01]/g, "");
  if (bits.length !== problem.variableCount) {
    throw new RangeError(`Expected ${problem.variableCount} decision bits; received ${bits.length}.`);
  }

  // Bitstrings are normalized to candidate order, x_0 through x_(n-1).
  const selectedIds = [];
  let priorityScore = 0;
  let unavailableSelections = 0;
  for (let index = 0; index < bits.length; index += 1) {
    if (bits[index] !== "1") continue;
    const candidate = problem.candidates[index];
    selectedIds.push(candidate.id);
    if (candidate.available) priorityScore += candidate.priority;
    else unavailableSelections += 1;
  }

  const feasible = selectedIds.length === problem.slots && unavailableSelections === 0;
  const slotError = selectedIds.length - problem.slots;
  const quboCost = -priorityScore
    + problem.objective.slotPenalty * slotError * slotError
    + problem.objective.unavailablePenalty * unavailableSelections;

  return { bitstring: bits, selectedIds, count: selectedIds.length, priorityScore, feasible, quboCost };
}

export function solveClassicalEvSchedule(problem) {
  const selected = problem.candidates
    .filter((candidate) => candidate.available)
    .sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id))
    .slice(0, problem.slots);
  const selectedSet = new Set(selected.map((candidate) => candidate.id));
  const bitstring = problem.candidates
    .map((candidate) => selectedSet.has(candidate.id) ? "1" : "0")
    .join("");
  return { ...scoreEvSchedule(problem, bitstring), method: "exact classical ranking" };
}

export function scoreMeasurementCounts(problem, counts) {
  if (!counts || typeof counts !== "object") {
    throw new TypeError("Measurement counts must be an object of bitstrings and shot counts.");
  }
  return Object.entries(counts)
    .map(([bitstring, shots]) => ({
      ...scoreEvSchedule(problem, bitstring),
      shots: Number(shots) || 0,
    }))
    .sort((a, b) => Number(b.feasible) - Number(a.feasible)
      || b.priorityScore - a.priorityScore
      || b.shots - a.shots);
}
