# Milestone 1 — Playable MVP Plan

This is the refined build specification for scaffolding and implementing Milestone 1 once the planning phase is approved.

## 1. Governance First
Follow [`.agents/rules/architecture.md`](../../.agents/rules/architecture.md) throughout implementation.

## 2. Tech Stack & Dependencies
Initialize Vite + React + TypeScript and install:
- **3D Rendering:** `three`, `@types/three`, `@react-three/fiber@^9`, `@react-three/drei@^10` *(React 19 compatible)*
- **State:** `zustand`
- **Styling:** `tailwindcss`, `@tailwindcss/vite` *(Tailwind v4 — configured for full-screen `100vw` × `100vh` canvas with `overflow-hidden`)*
- **Testing:** `vitest` *(devDependency, for pure `src/logic/` unit tests)*

## 3. Core Types (`src/types/game.ts`)
Keep `GameState` 100% JSON-serializable and multi-player ready from day one:

```ts
export type TerrainType = 'water' | 'plains' | 'forest' | 'mountain';
export type UnitType = 'warrior';
export type TileKey = string; // Always produced by tileKey(x, z) -> `${x},${z}`

export interface Tile {
  x: number;
  z: number;
  terrain: TerrainType;
}

export interface Player {
  id: string;
  name: string;
  color: string;
  stars: number;
  isAI: boolean;
  exploredTiles: Record<TileKey, true>;
}

export interface Unit {
  id: string;
  ownerId: string;
  type: UnitType;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  movement: number;
  hasMoved: boolean;
  hasAttacked: boolean;
  x: number;
  z: number;
}

export interface City {
  id: string;
  ownerId: string;
  name: string;
  level: number;
  population: number;
  x: number;
  z: number;
}

export interface GameState {
  seed: number;
  mapSize: number;
  turn: number;
  activePlayerId: string;
  players: Record<string, Player>;
  tiles: Record<TileKey, Tile>;
  units: Record<string, Unit>;
  cities: Record<string, City>;
}
```

### Transient UI State (in `src/store/useGameStore.ts`, outside `GameState`)
```ts
export interface UIState {
  selectedUnitId: string | null;
  selectedCityId: string | null;
  hoveredTileKey: TileKey | null;
}
```

## 4. Pure Logic Modules (`src/logic/`)
All modules must have unit tests in `src/logic/__tests__/`:
- `coords.ts`: `tileKey(x, z)`, `inBounds(x, z, mapSize)`, `getNeighbors8(x, z, mapSize)`, `chebyshevDistance(a, b)`.
- `rng.ts`: Deterministic seeded PRNG (e.g., Mulberry32).
- `mapGen.ts`: Generate an `11x11` island grid from `seed` (water edges, organic landmass of `plains`, `forest`, `mountain`), place Player 1's starting City on a valid land tile and starting Warrior on the city tile (or adjacent passable tile), and reveal initial 3×3 fog of war.
- `visibility.ts`: Reveal 3×3 (Chebyshev radius 1) around a coordinate for a given player.
- `movement.ts`: Compute valid movement targets for a unit (8-directional, within `movement` range, passable terrain — `plains`/`forest` passable, `water`/`mountain` impassable in MVP, and unoccupied by another unit) and apply move + fog reveal.
- `economy.ts`: Compute per-turn Star income (`+2` per level-1 city), validate/execute Warrior training (2 Stars, city owned by active player, tile unoccupied by a unit), and resolve End Turn (reset unit `hasMoved`/`hasAttacked`, add Stars, increment `turn`).

## 5. Playable MVP Visuals & UX
- **Isometric Camera:** Low-FOV perspective (or orthographic) camera with `OrbitControls` supporting pan, zoom, and rotate, with `maxPolarAngle` clamped so the camera never clips below the board.
- **Fog of War Visuals:** Unexplored tiles render as stylized low-poly cloud blocks; explored tiles render beveled terrain blocks with geometric low-poly trees (`forest`), peaks (`mountain`), cities, and warriors with directional lighting and soft shadows.
- **Interactive Loop:**
  - Start with 5 Stars, 1 City (+2 Stars/turn), and 1 Warrior.
  - Clicking an owned unit with moves remaining highlights valid adjacent movement tiles; clicking a highlighted tile moves the unit and reveals fog of war.
  - Clicking an owned city opens a bottom contextual Action Bar to train a Warrior for 2 Stars (disabled with clear reason if unaffordable or tile occupied).
  - Clicking **End Turn** adds Star income, resets unit movement flags, and increments the turn counter.

## 6. Verification Checklist (When Implementing M1)
- `npm run test` (Vitest) passes for all `src/logic/` tests.
- `npm run build` (TypeScript + Vite) compiles cleanly with zero errors.
- Manual/browser verification of 3D scene rendering, camera clamping, unit selection & movement, fog reveal, city training, and End Turn loop.
