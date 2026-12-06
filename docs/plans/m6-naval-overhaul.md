# Milestone 6 — Auto-Heal & Phase B Naval Overhaul Plan

Concrete plan for adding end-of-turn auto-heal for untouched units and the full modern Polytopia naval system (shallow `water` vs deep `ocean`, Ports, Rafts, Rammers, Scouts, Bombers, Juggernauts, and Starfish).

## 1. End-of-Turn Auto-Heal
- In `src/logic/economy.ts` (`endTurn`): before switching `activePlayerId`, every unit belonging to the ending player that took no action (`!hasMoved && !hasAttacked`) and is below `maxHp` automatically recovers (`+4 HP` in owned territory, `+2 HP` outside, `+2` with Meditation, capped at `maxHp`).

## 2. Naval Data Model (`src/types/game.ts`, `src/config/constants.ts`)
- `TerrainType`: add `'ocean'` (deep water not touching land; shallow coastal tiles remain `'water'`).
- `ResourceType`: add `'starfish'` (spawns in `ocean`, visible with `fishing`, harvested automatically for `+10 ★` when a unit with `navigation` enters the tile, or via tile action if inside borders).
- `ImprovementType` & `TileActionId`: add `'port'` (`fishing`, `7 ★ → +1 Pop` on shallow `water` inside owned territory).
- `ShipType = 'raft' | 'rammer' | 'scout' | 'bomber' | 'juggernaut'`
- `Unit.shipType?: ShipType` — carrying a land unit (`unit.type`) preserves its HP, Veteran status, kills, and `homeCityId`.

## 3. Naval Rules (`src/logic/`)
- **Embarkation:** Moving a land unit onto an owned `port` embarks it into a `raft` (or `juggernaut` for `giant`). Land units cannot step onto open `water`/`ocean` without a Port.
- **Disembarkation:** Moving any ship onto a passable land tile (`plains`, `forest`, or `mountain` with `climbing`) automatically disembarks back into `unit.type` (`shipType: undefined`) and ends movement.
- **Ocean Access:** Ships enter shallow `water` freely; entering deep `ocean` requires `sailing`.
- **Upgrades (`src/logic/naval.ts`):**
  - `raft` → `rammer` (`5 ★`, `ramming`): `ATK 3, DEF 3, MOV 3, RNG 1, Dash`
  - `raft` → `scout` (`5 ★`, `sailing`): `ATK 2, DEF 1, MOV 3, RNG 2, Dash, Scout (5×5 vision)`
  - `raft` → `bomber` (`15 ★`, `navigation`): `ATK 3, DEF 2, MOV 2, RNG 3, Splash, Stiff, noMoveAndAttack`
  - `juggernaut` (from `giant` on Port): `ATK 4, DEF 4, MOV 2, RNG 1, Splash, Stiff`
- **Naval Combat (`src/logic/combat.ts`):**
  - Effective stats read from `SHIP_STATS[unit.shipType]` when embarked.
  - `Stiff` units (`bomber`, `juggernaut`) do not retaliate.
  - `Splash` deals 50% primary damage (`Math.floor(damage / 2)`) to enemy units adjacent to the target.
  - `Aquatism` grants `1.5×` defense bonus on both `water` and `ocean` tiles.

## 4. Visuals & Verification
- Distinct 3D low-poly `ocean` tiles, coral `Starfish`, wooden `Port` piers, and 5 distinct ship hulls (`raft`, `rammer`, `scout`, `bomber`, `juggernaut`).
- Ship upgrade buttons in `ActionBar` when selecting a `Raft`.
- Full Vitest suite + production build + live browser check.
