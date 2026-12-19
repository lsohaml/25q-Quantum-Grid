# 25Q Quantum Smart Grid

A research and learning project that extends the 3D smart-grid city with a planned 25-qubit EV charging optimization experiment.

## Current starting point

This repository starts from the MDP-Smart-Grid city and dashboard. It currently contains its browser-based classical grid simulation and a four-qubit QAOA demonstration implemented as a local JavaScript statevector simulator.

## 25-qubit goal

The target experiment will represent up to 25 EV charging decisions as binary variables, construct a QAOA circuit for the charging-slot problem, run it through the quantum platform available through VIT Chennai, and compare measured schedules with a classical baseline. The hardware provider, device, SDK, and access method still need to be confirmed before adding a real-device connector.

The existing four-qubit browser simulator is a reference implementation; it is not the 25-qubit hardware program. A 25-qubit circuit must use a shot-based simulator or the approved quantum device, not the current full-statevector browser loop. Hardware credentials must stay outside the public React app.

## Project boundaries

All city readings are simulated. The project does not connect to or control a real electricity grid. A future quantum-device run will be reported as an experiment; using hardware does not by itself demonstrate quantum advantage.

See [the existing grid model and QAOA notes](docs/grid-simulation-and-qaoa.md) for the current model, assumptions, and limitations.

## Run locally

```bash
npm ci
npm run dev
```

The 25-qubit problem definition is in `src/simulation/evSchedulingProblem.js`; its design and next hardware steps are in [the 25-qubit experiment plan](docs/25-qubit-hardware-plan.md).
