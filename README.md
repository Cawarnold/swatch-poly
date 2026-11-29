# SwatchPoly

A 3D low-poly turn-based strategy game inspired by *The Battle of Polytopia*, built with Vite, React, TypeScript, React Three Fiber, Zustand, and Tailwind CSS.

> **Status:** Planning phase — architecture, folder structure, and design specs are being finalized before scaffolding the Vite application.

## Project Structure

```text
swatch-poly/
├── .agents/rules/architecture.md  # Strict layer boundaries & determinism rules
├── AGENTS.md                      # Cross-agent entrypoint & quick reference
├── docs/
│   ├── GDD.md                     # Game Design Document (mechanics, swatches, tech)
│   ├── ROADMAP.md                 # Phased development milestones
│   └── MVP_SPEC.md                # Refined specification for Milestone 1 (MVP)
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
