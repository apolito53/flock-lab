# Flock Lab

**The canonical home for our swarm-behavior experiments, from 2D flocking to 3D autonomous systems.**

Flock Lab is a place to investigate how many independent agents can produce coherent, expressive collective motion through local interactions. The experiments begin with Reynolds-style flocking, then add elected leaders, leader gravity, environmental influences, alternative movement models, and full 3D simulation.

## Current experiments

### Crosswake

[Play Crosswake](./experiments/fleet-combat/). Pick a flagship and take 72 fighters across five sectors. Daybreak launches interceptors, Bulwark refreshes shields, and Revenant unlocks after two sector wins. Earn alloy even in defeat and spend it in the shipyard to improve future expeditions.

- **Expedition** — Protect the flagship, choose a reward after each victory, and take a patrol or an elite route to Nightfall. Surviving wings gain veteran ranks. A lost wing takes its experience with it.
- **Command** — Select all wings or one class and issue Engage, Strike, or Guard. Click the field for a temporary movement order. Spend foundry charge on six fighters at a time or turn on automatic production. Up to 48 wings per side can fly at once.
- **Observe** — Drag to orbit, Shift-drag to pan, and scroll or pinch to zoom. Space pauses the field, 1–3 issue orders, and Q activates your flagship ability. Resolve simulates the rest of the encounter with current orders.
- **Skirmish** — Try any flagship with 18, 72, 144, or 288 fighters per side. Skirmishes leave the expedition intact. The [classic fighter simulator](./experiments/fleet-combat/skirmish.html) remains available.

The expedition and permanent research save locally in the same browser. Resuming a battle restores the initial seed and replays recorded orders up to the saved tick. Sound is optional.

### 3D Swarm Observatory

[Enter the 3D experiment](./experiments/3d-flocking/). The observation camera orbits, pans, and zooms around autonomous XYZ boids. Top and side views use orthographic projection. A single leader flies a climbing figure-eight. Its spherical gravity has adjustable strength and range. Disable leadership for a local-rules baseline, or disable only the leader’s momentum to compare its steering. Pause, scatter, replay the seed, or inspect world-space trails and the live heading agreement, RMS radius, and mean speed.

### 2D Flocking & Leadership Explorer

The original browser experiment lives at [`experiments/2d-flocking/`](./experiments/2d-flocking/).

It includes:
- Alignment, cohesion, and separation with independent controls.
- Random, vanguard, and weighted Director leader election.
- Shared-heading and leader-wake follower behaviors.
- Independent leader gravity strength and radius.
- A leader-only momentum toggle. Followers retain inertia when the leader switches to direct steering.
- Population, crosswind, pointer repulsion, startle, pause, and directional-coherence controls.

The previous hosted preview remains available at [The Flock Lab on Nova Projects](https://nova-projects-xi.vercel.app/projects/2026-11-16-the-flock-lab).

## Repository map

- `experiments/2d-flocking/` — original 2D interactive sandbox and experiment notes.
- `experiments/3d-flocking/` — 3D CPU simulation, observer camera, and controls.
- `experiments/fleet-combat/` — fleet campaign, shipyard, and starfighter simulators.
- `docs/behavior-model.md` — behavior model, steering layers, and current assumptions.
- `docs/roadmap.md` — staged direction for 3D and GPU-accelerated work.
- `references/README.md` — related projects and technical references.

## Working principles

1. Keep experiments inspectable. Prefer small controls that isolate one behavior at a time.
2. Preserve baselines. New forces and movement models should be independently switchable and comparable.
3. Keep individual agents individual. Collective behavior should emerge from local rules and shared influences, not from secretly animating a single blob.
4. Separate behavior from simulation scale and rendering. A 2D CPU prototype, a 3D CPU prototype, and a WebGPU implementation should share concepts without being forced into one architecture.
5. Preserve working experiments and their notes. This repository is the long-term home for the work.

## Run the experiments

The experiments are buildless and have no external dependencies. Serve the repository root locally.

```bash
python -m http.server 8000
```

Visit `http://localhost:8000/` to choose an experiment, or go directly to `http://localhost:8000/experiments/3d-flocking/`.

Run `node --test tests/*.test.mjs` to check fleet sizes, seeded replay, class orders, automatic production, flagship abilities, progression, and a full five-sector expedition.

## 3D direction

The CPU prototype extends agent state and neighborhood behavior into XYZ space. GPU compute and rendering remain a future scaling experiment. The existing [WebGPU Particle Lab](https://github.com/apolito53/web-gpu-lab) is a technical reference for raw WebGPU compute, WGSL, storage buffers, 3D projection, trails, profiling, and large particle workloads. It is a reference point, not a claim that its current particle simulation already implements flocking.

See [the roadmap](./docs/roadmap.md) before choosing the next implementation step.
