# Milestone 4 — Tech Tree, Unit Roster, Save/Load & Polish Plan

Concrete plan for adding Polytopia's Tech Tree, 4 additional unit classes with ranged/movement/terrain abilities, smooth 3D movement animation, and clean JSON Save/Load.

## 1. Governance & Scope
- Follow [`.agents/rules/architecture.md`](../../.agents/rules/architecture.md) strictly.
- All tech rules, passability checks, ranged combat math, AI tech/unit choices, and save validation live in pure, unit-tested `src/logic/`.

## 2. Tech Tree (`src/types/game.ts`, `src/config/constants.ts`, `src/logic/tech.ts`)
Per-player `unlockedTechs: Record<TechId, true>` on `Player`:

| Tech | ID | Tier | Prereq | Formula Cost | Effect |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Climbing** | `climbing` | 1 | — | `4 + cities` | Units can move onto `mountain` tiles and gain 5×5 vision (radius 2) from peaks |
| **Riding** | `riding` | 1 | — | `4 + cities` | Unlocks **Rider** (`3 ★`, HP 10, ATK 2, DEF 1, MOV 2, RNG 1) |
| **Archery** | `archery` | 1 | — | `4 + cities` | Unlocks **Archer** (`3 ★`, HP 10, ATK 2, DEF 1, MOV 1, RNG 2) |
| **Shields** | `shields` | 1 | — | `4 + cities` | Unlocks **Defender** (`3 ★`, HP 15, ATK 1, DEF 3, MOV 1, RNG 1) |
| **Sailing** | `sailing` | 1 | — | `5 + cities` | Units can cross `water` tiles (rendered in low-poly boats) |
| **Smithery** | `smithery` | 2 | `climbing` | `5 + cities * 2` | Unlocks **Swordsman** (`5 ★`, HP 15, ATK 3, DEF 3, MOV 1, RNG 1) |

## 3. Unit Roster & Mechanics
- `UnitType = 'warrior' | 'rider' | 'archer' | 'defender' | 'swordsman'`
- Add `range: number` to `Unit` and `UnitStats`.
- **Movement (`src/logic/movement.ts`):**
  - Dynamic terrain passability based on `player.unlockedTechs` (`climbing` → mountains, `sailing` → water).
  - Entering a `forest` ends a multi-tile unit's movement (authentic Polytopia Rider rule).
  - Moving onto a `mountain` reveals Chebyshev radius 2 (5×5 area).
- **Combat (`src/logic/combat.ts`):**
  - Attack targeting uses `unit.range` (`1` for melee, `2` for Archer).
  - Defender only retaliates if `defender.range >= chebyshevDistance(attacker, defender)`.
  - Only melee kills (`distance === 1`) advance the attacker onto the defender's tile (ranged Archers hold position).
- **Economy (`src/logic/economy.ts`):**
  - `canTrainUnit` verifies required tech (`requiredTech` in `UNIT_STATS`) is unlocked by `activePlayerId`.
- **AI (`src/logic/ai.ts`):**
  - Researches useful techs when Stars permit (`riding`, `archery`, `shields`, `climbing`, `smithery`) and trains diverse unit types.

## 4. Save / Load (`src/logic/saveLoad.ts`)
- Pure `serializeGameState(state)` and `deserializeGameState(json)` with structural validation.
- Store supports Quick Save / Quick Load (`localStorage`) plus JSON file Export / Import inside the Match / Save menu.

## 5. Visual Polish & UI (`src/components/`)
- **`TechTreeModal.tsx`:** Clean Tech Tree overlay triggered from `TopBar` (`Tech` button) showing unlocked/available/locked techs, dynamic Star costs, prereqs, and 1-click Research.
- **`ActionBar.tsx`:** City panel displays all unlocked unit training buttons (`Warrior`, `Rider`, `Archer`, `Defender`, `Swordsman`) with costs and stats.
- **`UnitMesh.tsx`:** Distinct low-poly 3D silhouettes per unit class (steed for Rider, bow for Archer, kite shield for Defender, gleaming sword for Swordsman, wooden boat hull when on water) + smooth position interpolation (`useFrame` lerp) when units glide across tiles.
