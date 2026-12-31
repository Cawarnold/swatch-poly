# Milestone 7 Plan — Stealth Units (Cloak / Dagger / Dinghy / Pirate) & Rider Escape

> **Goal:** Complete the remaining unit roster & signature skills from [`docs/UNITS.md`](../UNITS.md) — **Diplomacy** stealth warfare (`Cloak`, `Dagger`, `Dinghy`, `Pirate`) and **Rider `Escape`** — while keeping `src/logic/` 100% pure, deterministic, and unit-tested.

---

## 1. Rider `Escape`

- **Mechanic:** A land unit with `escape: true` (`Rider`, when not embarked in a ship) may perform **one bonus move after attacking** in the same turn (even if it already moved before attacking).
- **State (`Unit`):** Add optional `hasEscaped?: boolean` (reset to `false` on `endTurn()`).
- **Rules:**
  - In `combat.ts` (`attackUnit`): if a surviving attacker has `eff.escape && !attacker.hasEscaped`, set `hasAttacked: true` and `hasMoved: false` so it can immediately reposition.
  - In `movement.ts` (`moveUnit`): if `unit.hasAttacked && eff.escape`, mark `hasMoved: true, hasEscaped: true` (preventing multiple escape moves in one turn).
  - In `useGameStore.ts` (`clickTile`): keep the Rider selected right after attacking if it has valid escape moves remaining.
  - In `selectors.ts` (`getUnitReadiness`): a Rider that attacked with an unused escape move stays `'action-ready'` (pulsing orange-red ring) until it moves or the turn ends.

---

## 2. Stealth Units: `Cloak`, `Dagger`, `Dinghy`, and `Pirate`

### Stats & Skills
| Unit | Type / Ship | Cost | HP | ATK | DEF | MOV | RNG | Unlocked By | Skills |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| **Cloak** | `UnitType: 'cloak'` | `8 ★` | 5 | 0 | 0.5 | 2 | 1 | `Diplomacy` | `Hide`, `Creep`, `Infiltrate`, `Scout` |
| **Dagger** | `UnitType: 'dagger'` | — | 10 | 2 | 2 | 1 | 1 | Infiltrate (land) | `Dash`, `Surprise`, `Independent` |
| **Dinghy** | `ShipType: 'dinghy'` | Free *(Cloak on Port)* | 5 | 0 | 0.5 | 2 | 1 | `Fishing` + `Diplomacy` | `Carry`, `Float`, `Hide`, `Infiltrate`, `Scout` |
| **Pirate** | `UnitType: 'pirate'` | — | 10 | 2 | 2 | 2 | 1 | Infiltrate (water) | `Dash`, `Surprise`, `Float`, `Independent` |

### Core Mechanics
1. **`Hide` & `Detect` (`Unit.isHidden?: boolean`):**
   - Cloaks spawn visible in their home city (`isHidden: false`) and automatically cloak (`isHidden: true`) whenever they move (unless moving adjacent to an enemy `Mind Bender`).
   - Hidden units are **invisible to enemy players** on the 3D board, in `TilePanel`, in `getValidAttackTargets`, and to the AI. The owning player sees their own hidden Cloak/Dinghy with a translucent stealth style and a `Hidden` badge.
   - **Detection:** Any enemy unit moving adjacent (Chebyshev distance `<= 1`) reveals hidden units, and attempting to move onto a tile occupied by a hidden enemy unit **bump-reveals** it (sets `isHidden: false`, stops the moving unit on its original tile with `hasMoved: true`) so cyan move circles never leak a Cloak's hidden location.
2. **`Creep`:** Cloaks on land ignore the forest/mountain stop-on-entry penalty (still require `Climbing` to enter mountains).
3. **`Scout`:** Cloaks and Dinghies reveal a **5×5 area (radius 2)** when moving.
4. **`Infiltrate`:**
   - Moving adjacent (`distance <= 1`) to an **enemy city** lets a `Cloak` or `Dinghy` target that city tile (shown as a valid attack/action target in `getValidAttackTargets` with a purple/emerald preview: `"Infiltrate City"`).
   - Executing Infiltrate **consumes the Cloak/Dinghy**, **steals `Math.min(enemy.stars, city.level)` Stars** from the city's owner, and spawns up to **`Math.min(city.level, 5)`** rebel units on empty tiles adjacent to the city:
     - Passable land tiles → **`Dagger`**
     - Shallow `water` (or `ocean` with `Sailing`) → **`Pirate`**
   - Spawned Daggers/Pirates are **`Independent`** (don't consume city unit capacity) and spawn **ready to act immediately** (`hasMoved: false, hasAttacked: false`).
5. **`Surprise` (`Dagger`, `Pirate`):** Defenders **do not retaliate** (`damageToAttacker = 0`) when attacked by a unit with `Surprise`.
6. **`Dinghy` & `Pirate` Sea Movement:**
   - Stepping a `Cloak` onto an owned `Port` embarks it into a `Dinghy` (cannot upgrade into Rammer/Scout/Bomber); disembarking onto passable land reverts it to a `Cloak`.
   - `Pirate` is a native sea unit (`Float`): moves 2 tiles across `water` (and `ocean` with `Sailing`), does not embark/disembark onto land.

---

## 3. UI, 3D Visuals & AI Scope
- **3D Models:**
  - `UnitFigure.tsx`: hooded `Cloak` (translucent stealth tint when `isHidden`), twin-blade `Dagger`, and corsair `Pirate` skiff.
  - `ShipHull.tsx`: low-profile stealth `Dinghy` rowboat.
  - `Board.tsx`: filter out enemy units with `unit.isHidden === true` from rendering.
- **HUD:**
  - `UnitPanel.tsx`: show `Hidden`, `Creep`, `Infiltrate`, `Surprise`, `Escape`, `Independent` tags and Infiltrate preview banner.
  - `TechTreeModal.tsx` & `config/tech.ts`: update `Diplomacy` description to reflect live `Cloak` unlock.
- **AI (`src/logic/ai.ts`):**
  - Ignore hidden player Cloaks/Dinghies until detected; allow AI Cloaks to infiltrate player cities and damaged AI Riders to escape after attacking.
- **Tests (`src/logic/__tests__/stealthAndEscape.test.ts`):**
  - Cover Rider `Escape` (1 post-attack move max, reset on next turn), Cloak `Hide`/`Creep`/`Scout`/bump-reveal/Mind Bender detection, `Dinghy` embark/disembark, `Infiltrate` (star theft + `Dagger`/`Pirate` spawning + `Independent` unit cap), and `Surprise` zero-retaliation combat.
