# SwatchPoly — Architecture Review & Recommendations

> **Reviewed At:** Post-Milestone 6 (~9,900 LOC across 43 source files)  
> **Reference Contract:** [`.agents/rules/architecture.md`](../../.agents/rules/architecture.md)

---

## 1. Executive Summary

SwatchPoly's core architecture is strong where it matters most: **`src/logic/` is 100% pure, deterministic, acyclic, and fast to test** (51 Vitest tests in ~250 ms). As features expanded rapidly through Milestones 4–6 (25-tech tree, city rewards, 9 land units, and the 5-ship naval overhaul), structural debt accumulated in the **Zustand store**, **3D React Three Fiber rendering path**, and a handful of **oversized single-file modules**.

---

## 2. Strengths Verified

- **Strict Logic Purity (`src/logic/`):** Zero imports of React, Zustand, Three.js, R3F, Drei, DOM APIs, or `Math.random()` across all 15 pure logic modules.
- **Acyclic 6-Layer Dependency DAG:** `coords` / `rng` / `tech` / `match` → `queries` / `visibility` / `naval` → `movement` / `combat` → `cities` / `economy` → `improvements` / `mapGen` → `ai`. Zero circular imports.
- **Canonical Serializable State (`src/types/game.ts`):** Plain JSON `GameState` with unit/city coordinates stored canonically on entities (no stale back-pointers on `Tile`).
- **WebGL-Native Badges (`SpriteBadge.tsx`):** Properly disposes `CanvasTexture`s and avoids React 19 + Drei `<Html>` portal unmount errors.

---

## 3. Prioritized Recommendations & Refactor Tracker

### Priority 1 — High Impact (Refactor Pass #2 — Completed)

- [x] **Split & Streamline `src/store/useGameStore.ts` (932 → 427 LOC)**
  - **Issue:** `computeUIState()` ran synchronously on every click/clear, eagerly recomputing all 25 `techChecks`, 8 `trainChecks`, 3 `shipUpgradeChecks`, and reading `localStorage` (`checkHasQuickSave()`) every time. 15+ actions duplicated an 8-argument `computeUIState(...)` call, and persistence + AI scheduling lived inline inside the store factory.
  - **Completed:** Extracted `src/store/persistence.ts`, `src/store/aiRunner.ts`, and `src/store/selectors.ts`. Replaced repeated `computeUIState(...)` blocks with a concise `commit(nextGame, overrides)` helper; moved `selectTechChecks` to lazy memoization inside `TechTreeModal`; checked `hasQuickSave` only on init/save/menu-open; isolated `hoveredTileKey` & `combatPreview` outside `ui`.

- [x] **Eliminate Full-Board Hover Re-Renders & Per-Tile `useFrame` Overhead**
  - **Issue:** `Board.tsx` subscribed to the entire `game` and `ui` objects, so hovering over tiles updated `ui.hoveredTileKey` and re-rendered `Board`, all 121 `TileMesh`es, and every `CityMesh`/`UnitMesh`. Up to ~110 unexplored `CloudCover` components each registered an independent `useFrame` loop.
  - **Completed:** Wrapped `TileMesh`, `CityMesh`, and `UnitMesh` in `React.memo`; isolated hover rendering into `src/components/canvas/HoverHighlight.tsx` subscribing only to `hoveredTileKey`; replaced per-tile `CloudCover` loops with a single `CloudLayer` sharing 1 `useFrame` and static Three.js geometries/materials; shared tile base/cap geometries across all 121 tiles.

- [x] **Remove Direct `src/logic/` Imports From View Components**
  - **Issue:** `Board.tsx` imported 6 read helpers directly from `src/logic/`, and `ActionBar.tsx` imported `isResourceVisibleToPlayer`.
  - **Completed:** Routed all view projections (`selectBoardProjection`, `selectTechChecks`, `selectedTileVisibleResource`) through `src/store/selectors.ts`. Zero `src/logic/` imports remain in `src/components/`.

- [x] **Split Oversized Single-File Modules**
  - **Completed:**
    - `src/config/constants.ts` (650 LOC) → split into `terrain.ts`, `units.ts`, `tech.ts` with `constants.ts` as a 3-line barrel re-export.
    - `src/components/canvas/TileMesh.tsx` (723 → 221 LOC) → extracted `props/TerrainProps.tsx`, `props/ResourceProps.tsx`, `props/ImprovementProps.tsx`.
    - `src/components/canvas/UnitMesh.tsx` (585 → 169 LOC) → extracted `props/ShipHull.tsx` and `props/UnitFigure.tsx`.
    - `src/components/ui/ActionBar.tsx` (463 → 54 LOC) → extracted `panels/CityPanel.tsx`, `panels/UnitPanel.tsx`, `panels/TilePanel.tsx`.

---

### Priority 2 — Medium Impact (Before Phase C / Larger Maps)

- [ ] **Save Schema Versioning & Strict Enum Validation (`src/logic/saveLoad.ts`)**
  - **Issue:** Backfills rely on ad-hoc patches (`shields → strategy`, `hasMine → improvement`) without an explicit `schemaVersion` or validation of enum fields (`terrain`, `shipType`, `improvement`), meaning corrupted imports could crash 3D renderers.
  - **Recommendation:** Add `schemaVersion: number` to serialized saves, run ordered migration functions (`v1 → v2`), and validate enum sets during deserialization.

- [ ] **Production Bundle Code-Splitting (`vite.config.ts` & `src/App.tsx`)**
  - **Issue:** Production output ships as a single **1.24 MB** JS chunk (~339 KB gzipped) bundling Three.js, Drei, React, and all modals together.
  - **Recommendation:** Configure Vite `build.rollupOptions.output.manualChunks` (separate `three` / `r3f` vendor chunk) and `React.lazy()` for secondary modals (`TechTreeModal`, `NewGameModal`).

---

### Priority 3 — Low Impact (Hardening & Scale)

- [ ] **WebGL Resilience & React ErrorBoundary (`src/components/canvas/GameCanvas.tsx`)**
  - Wrap `<Canvas>` in an ErrorBoundary and listen for `webglcontextlost` / `webglcontextrestored` with a clean recovery banner.
- [ ] **Store & Integration Tests (`src/store/__tests__/`)**
  - Add Vitest coverage for `useGameStore` workflows (`clickTile` selection cycling on city+unit tiles, `quickSave`/`quickLoad`, AI session cancellation on `newGame`).
- [ ] **Spatial Entity Indexing (`src/logic/queries.ts`)**
  - `getUnitAt` / `getCityAt` scan `Object.values(...)` linearly—fine on `11×11`, worth indexing by `TileKey` if scaling to `16×16`+ 4-player FFA maps.
- [ ] **Branching Hygiene**
  - Follow [`.agents/rules/architecture.md`](../../.agents/rules/architecture.md) by cutting `feat/*` or `refactor/*` branches + PRs rather than accumulating multi-milestone diffs directly on `main`.
