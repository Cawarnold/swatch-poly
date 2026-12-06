# SwatchPoly — Complete Units Reference

> **Status:** Living unit stats, skills, actions, and implementation tracker (standard Land & modern Naval roster; legacy/removed/special-tribe units excluded).

## 1. Core Unit Stats
Every unit's stats are determined by its unit type:

| Stat | Description |
| :--- | :--- |
| **Health (HP)** | Maximum health of the unit. Veteran promotion (3 kills, non-Super/non-static units) permanently increases max HP by **+5** and heals to full. |
| **Attack (ATK)** | Determines damage dealt when attacking (scaled by `hp / maxHp`). |
| **Defence (DEF)** | Determines damage reduction and retaliation damage dealt when attacked (scaled by `hp / maxHp × defenseBonus`). |
| **Movement (MOV)** | Tiles the unit can move per turn (8-directional Chebyshev grid; roads halve movement cost). |
| **Range (RNG)** | Maximum Chebyshev (chessboard) distance to target enemy units. |

---

## 2. Unit Actions

| Action | Status | Description |
| :--- | :---: | :--- |
| **Recover** | `[x]` | Heals up to **+4 HP** in friendly territory or **+2 HP** elsewhere (`+2` extra with Meditation), capped at `maxHp`. Available to any damaged unit that hasn't moved or attacked. **Auto-heal:** Any damaged unit that takes no action before End Turn automatically recovers at end of turn. |
| **Disband** | `[x]` | Removes the unit and refunds `Math.floor(cost / 2)` Stars. Unlocked by **Free Spirit**. |
| **Heal Others** | `[x]` | Heals all adjacent friendly units by up to **+4 HP** (capped at `maxHp`). Exclusive to units with **Heal** (`Mind Bender`). |
| **Capture** | `[x]` | Captures a neutral village or enemy city at the start of the turn after occupying it. |
| **Promote (Veteran)** | `[x]` | Free action after **3 kills** (non-Giants / non-static): `+5 maxHp` and full heal. |
| **Disembark** | `[x]` | Converts a carrying naval unit back into the land unit it carries when moving onto passable land. |

---

## 3. Land Units (11 Standard Units)

Legend: `[x]` Implemented · `[~]` Implemented (missing one or more skills) · `[ ]` Planned

| Unit | Cost | HP | ATK | DEF | MOV | RNG | Tech Required | Skills | Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- | :--- | :---: |
| **Warrior** | 2 ★ | 10 | 2 | 2 | 1 | 1 | Starting | `Dash`, `Fortify` | `[~]` *(Dash done; Fortify city bonus done)* |
| **Rider** | 3 ★ | 10 | 2 | 1 | 2 | 1 | Riding | `Dash`, `Escape`, `Fortify` | `[~]` *(Dash done; Escape pending)* |
| **Archer** | 3 ★ | 10 | 2 | 1 | 1 | 2 | Archery | `Dash`, `Fortify` | `[x]` |
| **Defender** | 3 ★ | 15 | 1 | 3 | 1 | 1 | Strategy | `Fortify` | `[x]` |
| **Swordsman** | 5 ★ | 15 | 3 | 3 | 1 | 1 | Smithery | `Dash` | `[x]` |
| **Mind Bender** | 5 ★ | 10 | 0 | 1 | 1 | 1 | Philosophy | `Heal`, `Convert`, `Detect` | `[~]` *(Heal & Convert done; Detect for Cloaks pending)* |
| **Catapult** | 8 ★ | 10 | 4 | 0 | 1 | 3 | Mathematics | *(Cannot move & fire same turn)* | `[x]` |
| **Knight** | 8 ★ | 10 | 3.5 | 1 | 3 | 1 | Chivalry | `Dash`, `Persist`, `Fortify` | `[x]` |
| **Giant** | — *(Lv.5+)* | 40 | 5 | 4 | 1 | 1 | City Lv.5+ Reward | `Static` *(no Veteran, exempt from unit cap)* | `[x]` |
| **Cloak** | 8 ★ | 5 | 0 | 0.5 | 2 | 1 | Diplomacy | `Hide`, `Creep`, `Infiltrate`, `Scout` | `[ ]` *(Phase C)* |
| **Dagger** | — *(Spawned)* | 10 | 2 | 2 | 1 | 1 | Spawned by Cloak | `Dash`, `Surprise`, `Independent` | `[ ]` *(Phase C)* |

---

## 4. Naval Units (7 Modern Polytopia Naval Units)

*Core fleet implemented in **Milestone 6 / Phase B — Naval Overhaul** (`Dinghy` & `Pirate` follow with `Cloak` in Phase C).*

| Unit | Upgrade Cost | HP | ATK | DEF | MOV | RNG | Tech Required | Skills | Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- | :--- | :---: |
| **Raft** | Free *(via Port)* | Carried unit HP | 0 | 1 | 2 | 1 | Fishing | `Carry`, `Float`, `Static` | `[x]` |
| **Rammer** | 5 ★ *(from Raft)* | Carried unit HP | 3 | 3 | 3 | 1 | Ramming | `Carry`, `Dash`, `Float` | `[x]` |
| **Scout** | 5 ★ *(from Raft)* | Carried unit HP | 2 | 1 | 3 | 2 | Sailing | `Carry`, `Dash`, `Float`, `Scout` | `[x]` |
| **Bomber** | 15 ★ *(from Raft)* | Carried unit HP | 3 | 2 | 2 | 3 | Navigation | `Carry`, `Float`, `Splash`, `Stiff` | `[x]` |
| **Juggernaut** | Free *(Giant on Port)* | 40 | 4 | 4 | 2 | 1 | Fishing *(Giant)* | `Carry`, `Float`, `Stiff`, `Static`, `Splash` | `[x]` |
| **Dinghy** | Free *(Cloak on Port)* | 5 | 0 | 0.5 | 2 | 1 | Fishing + Diplomacy | `Carry`, `Hide`, `Infiltrate`, `Scout` | `[ ]` *(Phase C)* |
| **Pirate** | — *(Dinghy Infiltrate)* | 10 | 2 | 2 | 2 | 1 | Spawned on water | `Dash`, `Surprise`, `Float`, `Independent` | `[ ]` *(Phase C)* |

---

## 5. Unit Skills Glossary
- **Dash:** Can move and attack on the same turn.
- **Escape:** Can move again after attacking (even if it already moved).
- **Fortify:** Receives defense bonuses inside owned cities (`1.5×`, or `4.0×` with City Wall). *(Swordsmen, Catapults, Mind Benders, and Giants do not gain Fortify wall bonus in strict Polytopia rules—note if we want to enforce that distinction.)*
- **Persist:** Killing an enemy resets attack so the unit can chain-attack again on the same turn (`Knight`).
- **Heal:** Can use **Heal Others** (`+4 HP` to all adjacent allies).
- **Convert:** Attacking an enemy unit converts it to your faction instead of dealing damage (`Mind Bender`).
- **Carry / Float:** Naval unit carries a land unit across water/ocean and reverts on landing (`Disembark`).
- **Splash:** Deals 50% splash damage to all enemy units adjacent to the primary target (`Bomber`, `Juggernaut`).
- **Stiff:** Cannot retaliate when attacked (`Bomber`, `Juggernaut`).
- **Scout:** Reveals a 5×5 area (radius 2) when moving.
- **Hide / Detect / Infiltrate / Surprise:** Stealth mechanics for `Cloak` / `Dagger` / `Pirate` (Phase C).
- **Independent:** Does not consume a city's unit capacity slot (`Dagger`, `Pirate`, `Giant`).
- **Static:** Cannot be promoted to Veteran (`Giant`, `Raft`, `Juggernaut`).

---

## 6. Excluded / Legacy Units
The following wiki entries under *Other* are intentionally excluded from SwatchPoly:
- **Removed naval units:** `Boat`, `Ship`, `Battleship`, `Scout (Removed)` *(superseded by Raft / Rammer / Scout / Bomber)*.
- **Special / Easter-egg / Removed units:** `Bunny`, `Bunta`, `Guard Tower`, `Navalon`.
