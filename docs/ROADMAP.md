# SwatchPoly — Roadmap

## Milestone 0: Planning & Repo Foundation *(Current)*
- [x] Establish repository & folder structure
- [x] Lock in governance rules (`.agents/rules/architecture.md` & `AGENTS.md`)
- [x] Review and refine [`docs/GDD.md`](GDD.md) and [`docs/plans/m1-mvp.md`](plans/m1-mvp.md)
- [x] Finalize MVP type contracts before scaffolding

## Milestone 1: Playable Single-Player MVP *(Complete)*
*Branching note: now that Milestone 1 is working on `main`, switch to feature branches + PRs for all subsequent milestones.*
- [x] Scaffold Vite + React + TypeScript + R3F v9 / Drei v10 + Zustand + Tailwind v4 + Vitest
- [x] Implement core types (`src/types/game.ts`) and constants (`src/config/constants.ts`)
- [x] Implement pure `src/logic/` modules (`coords`, `rng`, `mapGen`, `visibility`, `movement`, `economy`) + Vitest test suite
- [x] Wire `src/store/useGameStore.ts` (`game` + `ui` slices)
- [x] Build low-poly 3D scene (`src/components/canvas/`) with isometric camera & clouds
- [x] Build 2D HUD (`src/components/ui/`: TopBar, ActionBar, End Turn)
- [x] Verify build, unit tests, and interactive browser playtest

## Milestone 2: Combat, Territory & Cities *(Complete)*
- [x] Second faction (2-player hotseat) to test multi-player state
- [x] Attack resolution, counterattack math, HP badges, unit death & melee advance
- [x] Neutral villages & city capture
- [x] City 3×3 borders, harvestable resources, population & city leveling

## Milestone 3: AI Opponent & Match Loop *(Complete)*
- [x] Headless, fog-respecting AI agent running purely against `src/logic/`
- [x] Paced AI turn transition, Domination victory/defeat overlay, rematch & seed/mode picker

## Milestone 4: Tech Tree, Swatch Factions & Polish *(via feature branches + PRs)*
- [ ] Tech tree unlocking terrain movement (Climbing, Sailing), resources, and unit types
- [ ] Distinct Swatch tribes with unique starting techs and color palettes
- [ ] Audio cues, smooth unit movement animations, save/load (`JSON` export/import of `GameState`)
