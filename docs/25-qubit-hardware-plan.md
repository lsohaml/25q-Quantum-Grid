# 25-qubit hardware experiment plan

## What exists now

The copied application contains the MDP-Smart-Grid city, its simulated generation, load, batteries and EVs, plus a four-qubit QAOA example. That example builds and samples a full statevector in JavaScript in the browser. It is useful as a small teaching reference, but it is not suitable for simply increasing the register size to 25.

## Experiment definition

- **Decision variable:** x_i = 1 when EV i receives a charging slot during the current simulated interval; otherwise x_i = 0.
- **Target size:** up to 25 candidate EVs, mapped one decision variable per qubit.
- **Constraint:** select the allowed number of EVs for the available charger slots.
- **Objective:** prioritize EVs with lower state of charge and nearer departure times, subject to the slot limit.
- **Classical reference:** calculate the best feasible schedule for exactly the same snapshot and objective. For a simple equal-power, fixed-slot problem, selecting the highest-priority eligible EVs gives the exact baseline.
- **Quantum experiment:** encode the objective and slot constraint into a QAOA cost model, prepare and measure a parameterized circuit for a fixed number of shots, then rank only valid measured bitstrings.

The provider-independent problem definition and bitstring scorer live in `src/simulation/evSchedulingProblem.js`. This is the shared contract for a later hardware adapter; it does not pretend to submit a job to a device.

## Hardware connection

The provider and device available through VIT Chennai must be confirmed before choosing the SDK or implementing the final adapter. The hardware workflow will need to:

1. Create a circuit and measurements for the 25 decision qubits.
2. Transpile the circuit for the selected device's supported gates and qubit connectivity.
3. Submit a bounded number of shots through the approved account or service.
4. Collect the job identifier, counts, backend name, calibration/run metadata available from the provider, and completion status.
5. Score feasible measured schedules with the same objective used by the classical baseline.
6. Return a compact result to the dashboard.

The quantum account credential must remain on the trusted execution side and must never be placed in the public browser bundle or committed to this repository. The city page should request a hardware run explicitly; the normal animation loop must not repeatedly submit quantum jobs.

## Planned separation of responsibilities

```text
React 3D city and dashboard
          │ user requests one hardware experiment
          ▼
Small trusted service or approved notebook
          │ constructs, transpiles, and submits QAOA
          ▼
VIT-approved quantum provider and device
          │ returns measurement counts and job metadata
          ▼
Classical result scorer ───── classical baseline
          │                           │
          └──────── results ──────────┘
                      ▼
              Dashboard comparison
```

## Important scaling note

The browser statevector implementation stores 2^n amplitudes. At 25 qubits that is 33,554,432 complex amplitudes, roughly 512 MiB for one double-precision statevector before temporary arrays and repeated parameter evaluations. Therefore the current browser loop must not be changed to 25 qubits and run unchanged. Use provider hardware or a shot-based simulator designed for this register size.

## Required information before a real-device run

- Provider/platform name and exact device/backend name.
- SDK and version supported by the provider.
- Approved account or access flow, and where the code is allowed to run.
- Shot/job limits, queue expectations, and whether 25 connected usable qubits are available for the circuit.
- Teacher's required QAOA depth and evaluation criteria.

No hardware result should be described as a quantum advantage unless a fair, statistically supported comparison establishes that claim. The initial goal is to demonstrate a real device execution and transparently compare its noisy measured outcomes with the classical baseline.
