# Milestone 2 — Combat, Territory & Cities Plan

Concrete plan for adding 2-player hotseat, Polytopia combat math, neutral villages, city capture, 3×3 territory borders, harvestable resources, and city leveling.

## 1. Governance & Scope
- Follow [`.agents/rules/architecture.md`](../../.agents/rules/architecture.md) strictly (all new rules live in pure, unit-tested `src/logic/` modules).
- **Goal:** Turn the Milestone 1 sandbox into a real two-faction tactical game where two players (hotseat on one screen) explore, fight, capture villages/cities, harvest resources, and grow their economies.
- **Out of Scope for M2:** Headless AI opponent (Milestone 3), Tech Tree & extra unit types beyond Warrior (Milestone 4), audio.

## 2. Core Data Model Additions (`src/types/game.ts`)
Extend existing serializable types cleanly (no breaking rewrites):

```ts
export type ResourceType = 'fruit' | 'game';

export interface Tile {
  x: number;
  z: number;
  terrain: TerrainType;
  resource?: ResourceType;    // Harvestable inside owned city territory
  hasVillage?: boolean;       // Neutral capturable village (cleared once captured)
  territoryCityId?: string;   // Single source of truth for 3x3 city borders
}
```

- `GameState` already supports `playerOrder: ['p1', 'p2']`, `players`, `activePlayerId`, per-player `exploredTiles`, and `unit.hasAttacked` — zero structural refactor needed!

## 3. Pure Logic Modules (`src/logic/`)

### A. Map Generation Updates (`mapGen.ts`)
- Spawn **Player 1** (Blue) and **Player 2** (Red) in opposite quadrants of the `11×11` island (minimum Chebyshev distance ≥ 5), each with:
  - `5` Stars, Level 1 Capital (`+2 ★/turn`), 1 Warrior on Capital, 3×3 explored fog, and initial 3×3 `territoryCityId` claimed around their Capital.
  - Guarantee ≥ 3 passable neighbors around each Capital.
- Place **2–3 Neutral Villages** on interior `plains` tiles spaced ≥ 2 tiles from Capitals and each other (so each village can claim meaningful territory).
- Scatter **Resources** deterministically:
  - `fruit` on ~25% of non-city, non-village `plains` tiles (guarantee at least 1 `fruit` inside each starting Capital's 3×3 border so leveling is immediately testable).
  - `game` on ~30% of `forest` tiles.

### B. Combat Engine (`src/logic/combat.ts`)
- `getDefenseBonus(state, defender): number` — `1.5` if standing in an owned city or on `forest`/`mountain`; otherwise `1.0`.
- `previewCombat(state, attackerId, defenderId): CombatPreview` — pure Polytopia formula:
  - `attackForce = attacker.attack * (attacker.hp / attacker.maxHp)`
  - `defenseForce = defender.defense * (defender.hp / defender.maxHp) * defenseBonus`
  - `totalDamage = attackForce + defenseForce`
  - `damageToDefender = Math.round((attackForce / totalDamage) * attacker.attack * 4.5)`
  - `defenderSurvives = defender.hp - damageToDefender > 0`
  - `damageToAttacker = defenderSurvives && chebyshevDistance(attacker, defender) <= 1 ? Math.round((defenseForce / totalDamage) * defender.defense * 4.5) : 0`
- `getValidAttackTargets(state, unitId): TileKey[]` — returns enemy unit tiles within Chebyshev distance 1 when unit belongs to `activePlayerId` and `!unit.hasAttacked`.
- `attackUnit(state, attackerId, targetX, targetZ): GameState`:
  - Applies `damageToDefender`; if defender dies (`hp <= 0`), removes defender and advances melee attacker onto `(targetX, targetZ)` + reveals 3×3 fog!
  - If defender survives, applies `damageToAttacker` (removing attacker if `hp <= 0`).
  - Marks surviving attacker `hasMoved: true, hasAttacked: true`.
- **Move + Attack flow:** Moving a Warrior sets `hasMoved: true` while leaving `hasAttacked: false`, so a Warrior can move adjacent to an enemy and attack on the same turn (and `useGameStore` keeps the unit selected if it still has valid attack targets after moving!).

### C. Villages, Capture, Territory & Leveling (`src/logic/cities.ts`)
- `claimTerritory(state, cityId): GameState` — assigns `territoryCityId = cityId` to all in-bounds tiles within Chebyshev radius 1 of the city that do not already belong to another city.
- `canCaptureAtUnit(state, unitId): { ok: boolean; kind?: 'village' | 'city'; reason?: string }`:
  - Unit belongs to `activePlayerId`, `!unit.hasMoved`, `!unit.hasAttacked`, and is standing on either a tile with `hasVillage: true` OR a city owned by another player.
- `captureAtUnit(state, unitId): GameState`:
  - **Village:** clears `hasVillage`, creates a new Level 1 City (`isCapital: false`, `+1 ★/turn`) owned by `activePlayerId`, claims unclaimed 3×3 territory, and marks unit `hasMoved: true, hasAttacked: true`.
  - **Enemy City:** transfers `city.ownerId` to `activePlayerId` (clearing `isCapital` or keeping capital status for domination tracking) and marks unit `hasMoved: true, hasAttacked: true`.
- `getPopulationForNextLevel(level): number` — `level + 1` (Lv 1→2 takes 2 pop, Lv 2→3 takes 3 pop, etc.).
- `canHarvestResource(state, x, z): { ok: boolean; cost?: number; resource?: ResourceType; cityId?: string; reason?: string }`:
  - Tile is explored, has `resource`, belongs to a city owned by `activePlayerId`, and player has ≥ `2` Stars (`RESOURCE_HARVEST_COST = 2`).
- `harvestResource(state, x, z): GameState`:
  - Deducts `2` Stars, clears `tile.resource`, adds `+1` population to the owning city.
  - If `city.population >= getPopulationForNextLevel(city.level)`: increments `city.level += 1` and carries over remaining population (`population -= needed`), immediately increasing city Star income by `+1/turn`!

## 4. Store & Hotseat UX (`src/store/useGameStore.ts`)
- Add to `UIState`:
  - `validAttackKeys: TileKey[]`
  - `selectedTileKey: TileKey | null` *(for inspecting a resource tile to harvest!)*
  - `canCapture: CaptureCheckResult`
  - `canHarvest: HarvestCheckResult`
  - `combatPreview: { targetUnitId: string; damageToDefender: number; damageToAttacker: number; defenderDies: boolean } | null` *(computed when hovering an attackable enemy tile!)*
- **Click flow (`clickTile`):**
  1. If a unit is selected and `(x, z)` is in `validAttackKeys` → calls `attackUnit`.
  2. If a unit is selected and `(x, z)` is in `validMoveKeys` → calls `moveUnit`; if the moved unit now has `validAttackKeys.length > 0`, keep it selected so the player can immediately attack!
  3. Otherwise select owned unit / owned city (existing shared-tile toggle), OR select an explored owned-territory resource tile so the bottom ActionBar offers **Harvest Fruit / Hunt Game (2 ★ → +1 Pop)**.
- **End Turn (Hotseat):**
  - Switches `activePlayerId` (`p1` ↔ `p2`), increments `turn` when wrapping back to `p1`, awards the incoming player's Star income, resets their unit flags, and updates the board's fog of war to the active player's view.

## 5. Visuals & 2D HUD Updates (`src/components/`)
- **`TileMesh.tsx`:**
  - Colored territory border trim on tiles with `territoryCityId` (tinted to owning player's color).
  - Low-poly resource props: red/purple berry bush for `fruit`, small low-poly stag/animal prop for `game`.
  - Low-poly hut cluster for neutral `hasVillage` tiles.
  - Glowing **red target ring** on tiles in `validAttackKeys`.
- **`CityMesh.tsx`:**
  - Scales building count/height subtly with `city.level`, and displays population progress in its badge (e.g., `Imperia · Lv.1 (1/2)`).
- **`UnitMesh.tsx`:**
  - Displays current HP badge colored by owner (`blue` for P1, `red` for P2), and visibly reflects damage (e.g., red border when damaged).
- **`TopBar.tsx`:**
  - Displays active player badge (`Player 1` Blue / `Player 2` Red) so hotseat turns are unmistakable.
- **`ActionBar.tsx`:**
  - **Unit on village/enemy city:** shows prominent **Capture Village / Capture City** button when ready.
  - **Hovering an attack target while unit is selected:** shows live combat preview (`Deal 5 dmg · Take 2 dmg` or `Lethal!`).
  - **Resource tile selected:** shows **Harvest Fruit (2 ★ → +1 Pop)** or **Hunt Game (2 ★ → +1 Pop)** button (with disabled reason if unaffordable).

## 6. Implementation & Verification Order
1. Update `src/types/game.ts` and `src/config/constants.ts`.
2. Implement `src/logic/combat.ts`, `src/logic/cities.ts`, and update `src/logic/mapGen.ts` & `src/logic/queries.ts`.
3. Add comprehensive Vitest tests for combat math, melee advance, village/city capture, territory claiming, resource harvesting, city leveling, and 2-player hotseat turns.
4. Wire `src/store/useGameStore.ts`.
5. Update 3D components (`TileMesh`, `CityMesh`, `UnitMesh`, `Board`) and 2D HUD (`TopBar`, `ActionBar`).
6. Run `npm test`, `npm run build`, and verify the full 2-player combat, capture, and resource harvesting loop in the browser.
