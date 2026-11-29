# Milestone 1 — Playable MVP Plan

Concrete technical plan, type contracts, pure logic API, and build order for Milestone 1.

## 1. Governance & Scope
- Follow [`.agents/rules/architecture.md`](../../.agents/rules/architecture.md) strictly.
- **Scope:** Single-player playable vertical slice on an `11×11` seeded island with fog of war, 8-way Warrior movement, Capital Star economy, Warrior training, isometric 3D visuals, and 2D HUD.
- **Explicitly Out of Scope for M1:** Combat, AI turns, city leveling/resources, neutral villages, tech tree, audio.

## 2. Tech Stack & Tooling
Initialize Vite (`react-ts`) and install:
- **3D Rendering:** `three`, `@types/three`, `@react-three/fiber@^9`, `@react-three/drei@^10` *(React 19 compatible)*
- **State:** `zustand`
- **Styling:** `tailwindcss`, `@tailwindcss/vite` *(Tailwind v4, full-viewport `100vw` × `100vh` with `overflow-hidden`)*
- **Testing:** `vitest` *(devDependency; `"test": "vitest run"` and `"test:watch": "vitest"` in `package.json`)*

## 3. Core Types (`src/types/game.ts`)
100% JSON-serializable, multi-player ready, single source of truth for positions:

```ts
export type TerrainType = 'water' | 'plains' | 'forest' | 'mountain';
export type UnitType = 'warrior';
export type TileKey = string; // Always created via tileKey(x, z) -> `${x},${z}`

export interface Coord {
  x: number;
  z: number;
}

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
  isCapital: boolean;
  x: number;
  z: number;
}

export interface GameState {
  seed: number;
  mapSize: number;
  turn: number;
  activePlayerId: string;
  playerOrder: string[];
  nextEntityId: number;
  players: Record<string, Player>;
  tiles: Record<TileKey, Tile>;
  units: Record<string, Unit>;
  cities: Record<string, City>;
}
```

### Balance & Visual Constants (`src/config/constants.ts`)
- `MAP_SIZE = 11`
- `STARTING_STARS = 5`
- `CAPITAL_BONUS_STARS = 1` *(Level 1 Capital = `level + CAPITAL_BONUS_STARS = 2` Stars/turn)*
- `TERRAIN_PASSABLE: Record<TerrainType, boolean>` → `{ water: false, plains: true, forest: true, mountain: false }`
- `UNIT_STATS: Record<UnitType, { cost: number; maxHp: number; attack: number; defense: number; movement: number }>` → `warrior: { cost: 2, maxHp: 10, attack: 2, defense: 2, movement: 1 }`
- `TERRAIN_COLORS` and `PLAYER_COLORS` *(clean Polytopia-inspired low-poly palette)*

## 4. Pure Logic Modules (`src/logic/`)
Every module is pure TypeScript with unit tests in `src/logic/__tests__/`:

| Module | Exports / Responsibilities |
| :--- | :--- |
| `coords.ts` | `tileKey(x, z)`, `parseTileKey(key)`, `inBounds(x, z, mapSize)`, `getNeighbors8(x, z, mapSize)`, `getTilesInRadius(x, z, radius, mapSize)`, `chebyshevDistance(a, b)` |
| `rng.ts` | `createRng(seed)` (deterministic Mulberry32 returning `() => number` in `[0, 1)`) |
| `queries.ts` | `getUnitAt(state, x, z)`, `getCityAt(state, x, z)`, `isTileExplored(state, playerId, x, z)`, `getPlayerIncome(state, playerId)` |
| `visibility.ts` | `revealTilesAround(state, playerId, x, z, radius = 1): GameState` |
| `mapGen.ts` | `createInitialGame(seed: number, mapSize = 11): GameState` — generates seeded island (`water` perimeter + organic land), places Player 1 Capital on a guaranteed `plains` tile with ≥3 passable neighbors, spawns starting `warrior` on the Capital, reveals initial 3×3 fog of war |
| `movement.ts` | `getValidMoveTiles(state, unitId): TileKey[]` (8-way, passable terrain, unoccupied, unit belongs to `activePlayerId` and `!hasMoved`), `moveUnit(state, unitId, targetX, targetZ): GameState` (validates, updates `x, z`, sets `hasMoved: true`, reveals 3×3 around destination) |
| `economy.ts` | `canTrainUnit(state, cityId, unitType): { ok: boolean; reason?: string }` (checks ownership, sufficient stars, tile unoccupied), `trainUnit(state, cityId, unitType): GameState` (deducts stars, spawns unit with `hasMoved: true, hasAttacked: true`, increments `nextEntityId`), `endTurn(state): GameState` (advances active player/turn, adds star income, resets `hasMoved` & `hasAttacked`) |

## 5. Zustand Store Contract (`src/store/useGameStore.ts`)
Keep `game` and `ui` strictly separate:

```ts
export interface UIState {
  selectedUnitId: string | null;
  selectedCityId: string | null;
  hoveredTileKey: TileKey | null;
}
```

**Store Actions:**
- `newGame(seed?: number)` — resets `game` via `createInitialGame` and clears `ui`.
- `clickTile(x, z)` — smart interaction router:
  1. If a unit is selected and `(x, z)` is a valid move target → calls `moveUnit`, keeps or clears selection cleanly.
  2. Otherwise inspects tile: if both an owned unit and owned city occupy `(x, z)`, selects the unit first (when `!hasMoved` and not already selected); clicking again (or when unit has moved) selects the city.
  3. Clicking an owned unit selects it; clicking an owned city selects it; clicking anything else clears selection.
- `trainUnitInSelectedCity(unitType)` — calls `trainUnit` and clears/updates selection cleanly.
- `endTurn()` — calls `endTurn` and clears selection.
- `setHoveredTile(key | null)` / `clearSelection()`.

## 6. Visuals & UI Components (`src/components/`)

### 3D Canvas (`src/components/canvas/`)
- `GameCanvas.tsx` — Full-viewport R3F `<Canvas shadows>`, low-FOV perspective camera (`fov={30}`, initial isometric position looking at board center), directional key light with shadow map + ambient/hemisphere fill, and clamped `<OrbitControls enableDamping minDistance={8} maxDistance={26} minPolarAngle={Math.PI / 6} maxPolarAngle={Math.PI / 2.6} />`.
- `Board.tsx` — Iterates `tiles`, renders `TileMesh`, `CityMesh`, `UnitMesh`, and glowing move-target rings for the currently selected unit.
- `TileMesh.tsx` — Beveled/stepped low-poly tile block; renders low-poly cloud cluster when unexplored, or terrain geometry (recessed water, flat plains, geometric cone trees for forest, snow-capped pyramid for mountain) when explored.
- `CityMesh.tsx` — Stylized low-poly buildings cluster colored with the owning player's color + subtle level/capital indicator.
- `UnitMesh.tsx` — Stylized low-poly Warrior figure (body + head + shield/club) in player color, subtly dimmed when `hasMoved` is true, gentle bob/ring when selected.

### 2D HUD (`src/components/ui/`)
- `TopBar.tsx` — Turn counter (`Turn 1`), Star count with income (`★ 5 (+2)`), and a quick `New Map` button (generates a fresh seed).
- `ActionBar.tsx` — Contextual bottom bar:
  - When a **City** is selected: city name, level, income, and **Train Warrior (2 ★)** button (disabled with tooltip/reason if tile occupied or not enough Stars).
  - When a **Unit** is selected: unit type, HP (`10/10`), Atk/Def/Move stats, and status (`Ready` / `Moved`).
- `EndTurnButton.tsx` — Prominent bottom-right **End Turn** button.

## 7. Implementation Order (When Approved)
1. **Scaffold & Tooling:** Create Vite React-TS app, install dependencies, configure Tailwind v4 and Vitest (`npm run test` & `npm run build` pass).
2. **Types & Config:** Write `src/types/game.ts` and `src/config/constants.ts`.
3. **Pure Logic + Tests:** Implement `coords`, `rng`, `queries`, `visibility`, `mapGen`, `movement`, `economy` and full Vitest unit test suite; verify `npm run test` passes 100%.
4. **Zustand Store:** Implement `src/store/useGameStore.ts` + store interaction tests if helpful.
5. **3D Scene:** Implement `GameCanvas`, `Board`, `TileMesh`, `CityMesh`, `UnitMesh`.
6. **2D HUD:** Implement `TopBar`, `ActionBar`, `EndTurnButton`, wire `App.tsx` + `Escape` key handler.
7. **Verification:** Run `npm run test`, `npm run build`, and visually test the live 3D board and full turn loop in the browser.
