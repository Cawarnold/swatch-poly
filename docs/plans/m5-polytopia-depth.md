# Milestone 5 — Polytopia Depth Plan

Concrete plan for adding Polytopia's City Level-Up Reward system (Workshop/Explorer, City Wall/Resources, 5×5 Border Growth/Population Growth, Giant/Park), Unit Recover (healing), and Veteran Promotion.

## 1. Governance & Scope
- Follow [`.agents/rules/architecture.md`](../../.agents/rules/architecture.md) strictly.
- All new rules (reward resolution, deterministic Explorer scouting, 4× wall defense bonus, Recover healing, Veteran promotion, AI reward choices) live in pure, unit-tested `src/logic/` modules.
- Maintain backward-compatible JSON save loading in `src/logic/saveLoad.ts`.

## 2. Core Data Model Additions (`src/types/game.ts`)
- Extend `UnitType`: `'warrior' | 'rider' | 'archer' | 'defender' | 'swordsman' | 'giant'`
- Add `CityRewardType`: `'workshop' | 'explorer' | 'wall' | 'resources' | 'border_growth' | 'pop_growth' | 'giant' | 'park'`
- Extend `Unit`:
  - `kills: number` (default `0`)
  - `isVeteran: boolean` (default `false`)
- Extend `City`:
  - `hasWorkshop: boolean` (`+1 ★/turn`)
  - `hasWall: boolean` (`4.0×` defense bonus + 3D stone battlements)
  - `borderRadius: 1 | 2` (`1` = 3×3, `2` = 5×5 after Border Growth)
  - `parks: number` (`+1 ★/turn` each)
  - `pendingRewards: number[]` (queue of reached city levels awaiting reward choice, e.g. `[2]`)

## 3. Pure Logic Modules (`src/logic/`)

### A. City Level-Up Rewards (`src/logic/cities.ts`, `queries.ts`, `combat.ts`)
- Whenever `harvestResource` (or `pop_growth`) increments `city.level`, push the new level onto `city.pendingRewards`.
- `getRewardOptionsForLevel(level: number): [CityRewardType, CityRewardType]`:
  - **Lv. 2:** `['workshop', 'explorer']`
    - `workshop`: sets `city.hasWorkshop = true` (`+1 ★/turn` in `getCityIncome`).
    - `explorer`: deterministic seeded random walk (12 steps from city using `createRng(seed ^ turn ^ city.x ^ city.z)`) that prioritizes tiles revealing maximum unexplored fog (clearing ~10–15 nearby cloud tiles instantly!).
  - **Lv. 3:** `['wall', 'resources']`
    - `wall`: sets `city.hasWall = true` (`WALL_DEFENSE_BONUS = 4.0` in `combat.ts` `getDefenseBonus` when defending inside an owned walled city!).
    - `resources`: grants `+5 ★` immediately to `player.stars`.
  - **Lv. 4:** `['border_growth', 'pop_growth']`
    - `border_growth`: sets `city.borderRadius = 2` and runs `claimTerritory(state, cityId, 2)` to claim unclaimed tiles in a **5×5** square around the city!
    - `pop_growth`: adds `+3` population to the city (which can immediately trigger Lv. 5 and queue its reward cleanly!).
  - **Lv. 5+:** `['giant', 'park']`
    - `giant`: spawns a **Giant** (`HP 40, ATK 5, DEF 4, MOV 1, RNG 1`) at the city. If a friendly unit stands on the city tile, nudges that unit to the first open adjacent passable tile (matching Polytopia!). Giants are bonus Super Units and do **not** consume city unit capacity (`u.type !== 'giant'` in `getCityUnitCount`).
    - `park`: increments `city.parks += 1` (`+1 ★/turn`).
- `claimCityReward(state: GameState, cityId: string, reward: CityRewardType): GameState` — validates `pendingRewards[0]` matches the offered pair, applies the reward, and shifts `pendingRewards`.

### B. Unit Recover & Veteran Promotion (`src/logic/combat.ts`)
- **Recover (`canRecoverUnit`, `recoverUnit`):**
  - Available when unit belongs to `activePlayerId`, `!unit.hasMoved`, `!unit.hasAttacked`, and `unit.hp < unit.maxHp`.
  - Heals **`+4 HP`** if standing inside owned territory (`getTerritoryOwnerId === unit.ownerId`), or **`+2 HP`** outside owned territory, clamped to `unit.maxHp`.
  - Consumes the unit's turn (`hasMoved: true, hasAttacked: true`).
- **Veteran Promotion (`canPromoteUnit`, `promoteUnit`):**
  - Every killing blow in `attackUnit` increments `attacker.kills += 1`.
  - Available when `!unit.isVeteran`, `unit.type !== 'giant'`, and `unit.kills >= 3`.
  - Grants `+5 maxHp`, heals to full (`hp = newMaxHp`), sets `isVeteran: true`, and does **not** consume movement/attack.

### C. AI Integration (`src/logic/ai.ts`)
- New `AiAction` variants: `claimReward`, `promote`, `recover`.
- Priority updates:
  1. Resolve any `pendingRewards` on AI cities (`workshop` → `wall` → `border_growth` → `giant`).
  2. Promote any veteran-eligible AI units immediately (free action!).
  3. Existing Capture → Harvest → Attack → Recover (if damaged ≤ 50% HP and not standing on a village/enemy city) → Move → Research → Train → End Turn.

## 4. Store, 3D Visuals & UI (`src/store/`, `src/components/`)
- **`useGameStore.ts`:**
  - Expose `pendingRewardCityId` (first owned city with `pendingRewards.length > 0`), `canRecover`, `canPromote`, plus actions `claimCityReward`, `recoverSelectedUnit`, `promoteSelectedUnit`.
- **`CityRewardModal.tsx`:**
  - Automatically displays when `pendingRewardCityId` is set for the active human player — two crisp choice cards showing icon, title, and exact effect.
- **`ActionBar.tsx`:**
  - Unit panel adds **`Promote Veteran (+5 Max HP)`** (gold button when eligible) and **`Recover (+4 HP / +2 HP)`** (emerald button when damaged & ready), plus a gold `★ Veteran` badge on promoted units.
- **`CityMesh.tsx`:**
  - Renders a stylized low-poly **stone perimeter wall with corner battlements** around the city whenever `city.hasWall === true`!
  - Displays a subtle workshop chimney / park tree accent when unlocked.
- **`UnitMesh.tsx`:**
  - Adds imposing 3D low-poly **Giant** silhouette (1.45× scale colossus) and a golden star indicator / gold border on Veteran HP badges.

## 5. Verification Plan
- Unit tests in `src/logic/__tests__/depthMechanics.test.ts` covering:
  - All 4 city level-up reward tiers (Workshop income, deterministic Explorer fog reveal, 4× City Wall defense math, +5 Stars Resources, 5×5 Border Growth, +3 Pop Growth chaining into Lv.5, Giant spawning with unit nudge & exempt from unit cap, Park income).
  - Recover (`+4 HP` in owned territory vs `+2 HP` outside).
  - Veteran Promotion after 3 kills (`+5 maxHp`, full heal, Giant excluded).
  - AI automatically claiming rewards, promoting veterans, and recovering.
- `npm test`, `npm run build`, and live browser verification of leveling Imperia to Lv.2, picking a reward in `CityRewardModal`, and checking zero console errors.
