# SwatchPoly — Architecture Guardrails & Plan Index

Keep this file concise (< 50 lines). Put detailed designs, schemas, and feature specs in `docs/` or `docs/plans/` and link them below.

## Non-Negotiable Guardrails
- **Pure logic (`src/logic/`):** Zero imports from React, Zustand, Three.js, R3F, Drei, or DOM APIs. Only import from `src/types/`, `src/config/`, and sibling `src/logic/` files. Pure functions, seeded RNG (`src/logic/rng.ts`, never `Math.random()`), single `tileKey(x, z)` helper (`src/logic/coords.ts`), and mandatory Vitest tests in `src/logic/__tests__/`.
- **Single state gateway (`src/store/useGameStore.ts`):** All live state mutations go through thin Zustand actions delegating to `src/logic/`. Keep serializable `game: GameState` separate from transient `ui: UIState`.
- **Visual-only views (`src/components/`):** `canvas/` (R3F 3D) and `ui/` (Tailwind 2D) read via selectors and dispatch store actions. Zero game rules in components.
- **Data integrity:** Unit and city `(x, z)` live only on `Unit`/`City` (no unverified back-pointers on `Tile`). Movement and vision use an 8-directional (Chebyshev) square grid unless overridden by a unit ability.
- **Plan before building:** Align on scope in `docs/plans/` before writing non-trivial code.
- **Human-owned Git (Option A):** Never run `git commit`, `git push`, or merge PRs unless explicitly asked in that turn. Work on `main` through Milestone 1; use feature branches (`feat/*`, `fix/*`) + PRs thereafter.

## Plans & Docs Index (Read On Demand)
| Document | Read When... |
| :--- | :--- |
| [`docs/GDD.md`](../../docs/GDD.md) | Designing mechanics, terrain, combat, tech tree, or swatch aesthetics |
| [`docs/TECH_TREE.md`](../../docs/TECH_TREE.md) | Working on technologies, costs, prerequisites, improvements, or units |
| [`docs/UNITS.md`](../../docs/UNITS.md) | Working on unit stats, skills, actions, or naval units |
| [`docs/ROADMAP.md`](../../docs/ROADMAP.md) | Checking current milestone, priorities, or upcoming work |
| [`docs/plans/m1-mvp.md`](../../docs/plans/m1-mvp.md) | Scaffolding or implementing Milestone 1 (Playable MVP) |
| [`docs/plans/m2-combat-cities.md`](../../docs/plans/m2-combat-cities.md) | Implementing Milestone 2 (Combat, Villages, Territory & Leveling) |
| [`docs/plans/m3-ai-match.md`](../../docs/plans/m3-ai-match.md) | Implementing Milestone 3 (AI Opponent, Seed Picker & Victory Loop) |
| [`docs/plans/m4-tech-units-polish.md`](../../docs/plans/m4-tech-units-polish.md) | Implementing Milestone 4 (Tech Tree, Unit Roster, Save/Load & Polish) |
| [`docs/plans/m5-polytopia-depth.md`](../../docs/plans/m5-polytopia-depth.md) | Implementing Milestone 5 (City Level-Up Rewards, Recover & Veteran Promotion) |
| [`docs/plans/m6-naval-overhaul.md`](../../docs/plans/m6-naval-overhaul.md) | Implementing Milestone 6 (Auto-Heal & Phase B Naval Overhaul) |
| [`docs/plans/m7-stealth-and-escape.md`](../../docs/plans/m7-stealth-and-escape.md) | Implementing Milestone 7 (Cloak/Dagger/Dinghy/Pirate & Rider Escape) |
| [`docs/plans/m8-monuments-ai-pwa.md`](../../docs/plans/m8-monuments-ai-pwa.md) | Implementing Milestone 8 (Monuments/Tasks, Builder AI, PWA & Hardening) |
| [`docs/reviews/architecture-review.md`](../../docs/reviews/architecture-review.md) | Reviewing architecture audit findings & refactor backlog |
