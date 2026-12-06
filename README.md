# SwatchPoly

A 3D low-poly turn-based strategy game inspired by *The Battle of Polytopia*, built with Vite, React, TypeScript, React Three Fiber, Zustand, and Tailwind CSS.

> **Status:** Milestone 6 (Full 25-Tech Radial Tree, End-of-Turn Auto-Heal, Modern Naval Overhaul with Ports/Ocean/Starfish/Raft/Rammer/Scout/Bomber/Juggernaut, City Rewards, AI & Save/Load) implemented — run `npm run dev` to play in your browser.

## Getting Started

```bash
npm install
npm run dev      # Start local dev server at http://localhost:5173
npm test         # Run pure logic unit tests (Vitest)
npm run build    # Type-check and build production bundle
```

## Project Structure

```text
swatch-poly/
├── .agents/rules/architecture.md  # Compact guardrails & plan index
├── AGENTS.md                      # Cross-agent pointer to architecture.md
├── docs/
│   ├── GDD.md                     # Game Design Document (mechanics, swatches, tech)
│   ├── ROADMAP.md                 # Phased development milestones
│   └── plans/
│       └── m1-mvp.md              # Milestone 1 (Playable MVP) plan
└── src/
    ├── types/                     # Pure TypeScript domain interfaces
    ├── config/                    # Balance constants, terrain rules, palettes
    ├── logic/                     # Pure TS rules (ZERO React/Zustand/Three imports)
    │   └── __tests__/             # Vitest unit tests
    ├── store/                     # Zustand store (serializable game + transient UI)
    └── components/
        ├── canvas/                # Purely visual React Three Fiber 3D scene
        └── ui/                    # Purely visual 2D HUD overlays
```

## Architecture Principles

1. **Pure Logic Core (`src/logic/`):** All rules, map generation, fog of war, movement, pathfinding, combat math, and economy live in pure TypeScript with zero UI or rendering dependencies.
2. **Single State Gateway (`src/store/`):** All state mutations flow through Zustand actions that delegate to `src/logic/`.
3. **Read-Only Views (`src/components/`):** 3D canvas meshes and 2D HUD overlays render state and dispatch store actions without embedding game rules.

See [`.agents/rules/architecture.md`](.agents/rules/architecture.md) for the full governance contract.
