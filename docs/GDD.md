# SwatchPoly — Game Design Document (GDD)

> **Status:** Milestone 0 baseline complete — faithful *Battle of Polytopia* ruleset for now; custom "Swatch" twist deferred until core gameplay is proven.

## 1. High Concept
A stylized 3D low-poly turn-based 4X strategy game faithful to *The Battle of Polytopia*'s crisp spatial strategy loop, designed with clean architecture so a distinct "Swatch" theme or twist can be layered in later.

- **Genre:** Turn-based 4X / tactical strategy
- **Perspective:** Stylized low-poly 3D board with low-FOV perspective isometric camera
- **Core Pillars:**
  1. **Readable at a glance:** Clear silhouettes and color contrast for terrain, units, cities, and valid moves.
  2. **Snappy turns:** Meaningful movement, exploration, and economy choices on a tight grid.
  3. **Pure deterministic rules:** Headless rules engine (`src/logic/`) for unit tests, reproducible seeds, and future AI opponents.

## 2. Visual Direction & Camera
- **Camera (Locked):** Low-FOV perspective camera (`fov: 28–32`) angled isometrically over the board center for subtle 3D depth with smooth zoom.
- **Controls:** `OrbitControls` with damping, pan, zoom (clamped min/max distance), rotate, and polar angle clamped (`minPolarAngle` / `maxPolarAngle`) so the camera never flips overhead or clips under the board.
- **Board Aesthetic:**
  - Floating low-poly square board made of beveled tile blocks with subtle height variation (water recessed, plains level, forest with geometric tree clusters, mountains as snow-capped faceted pyramids).
  - Unexplored tiles covered by low-poly cloud puffs with gentle idle motion.
  - Directional sunlight + soft hemisphere fill lighting and crisp shadows.
  - Tactile selection feedback: subtle hover outline, glowing movement markers on valid destination tiles, and clear active/exhausted unit visual state (e.g., muted/dimmed or lowered badge after moving).

## 3. Map & Terrain
- **Grid:** Square grid (`11×11` Tiny map for MVP; scales to `14×14`, `16×16`, `18×18` later).
- **Adjacency:** 8-directional (orthogonal + diagonal, Chebyshev distance = 1).
- **Seeded Island Generation (MVP):**
  - Outer perimeter is predominantly `water` so the playable landmass reads as a crisp floating island.
  - Interior landmass mixes `plains` (~60%), `forest` (~28%), and `mountain` (~12%) using deterministic seeded noise/clustering.
  - **Spawn Guarantee:** Player 1's Capital always spawns on a `plains` tile near the island's interior with at least 3 passable adjacent tiles so the player is never trapped on Turn 1.
- **Terrain Rules:**
  | Terrain | Passable (MVP) | Defense Bonus (M2+) | Future Notes |
  | :--- | :--- | :--- | :--- |
  | `water` | No | — | Passable via Ports / Sailing tech |
  | `plains` | Yes | 1.0× | Base tile; hosts cities, farms, fruit |
  | `forest` | Yes | 1.5× | Stops multi-tile units; lumber / hunting |
  | `mountain` | No | 1.5× | Passable with Climbing tech; mines / ore |

## 4. Fog of War & Visibility
- Exploration is tracked **per player** (`player.exploredTiles`), ready for multi-player and AI.
- Unexplored tiles render as low-poly cloud blocks and cannot be inspected or moved onto.
- **Initial Reveal:** Starting Capital reveals a 3×3 area (Chebyshev radius 1).
- **Exploration:** Moving a unit reveals a 3×3 area around its destination tile (future: climbing a mountain reveals a 5×5 area / radius 2).

## 5. Cities, Territory & Economy
- **Currency:** Stars.
- **Starting State (MVP):**
  - `5` Stars
  - `1` Capital City (Level 1, `+2` Stars/turn: `+1` base + `+1` capital bonus)
  - `1` Warrior spawned on the Capital tile (authentic Polytopia opening — moving the Warrior off the Capital on Turn 1 frees the city to train a second Warrior)
- **Unit Training (MVP):**
  - Selecting an owned city opens a contextual bottom Action Bar.
  - Training a Warrior costs `2` Stars and requires the city tile to be unoccupied by another unit.
  - Newly trained units spawn with `hasMoved: true` and `hasAttacked: true` (cannot act on the turn they are trained, matching Polytopia).
- **End Turn Resolution:**
  - Add per-turn Star income from all owned cities to the active player.
  - Reset `hasMoved` and `hasAttacked` to `false` on all units belonging to the next active player.
  - Increment `turn` once all players in turn order have acted (in 1-player MVP, every End Turn increments `turn`).
- **Future Expansion (M2+):**
  - 3×3 territory borders owned by each city; neutral villages capturable by occupying them for a turn.
  - Population growth (`level + 1` pop required to level up) via harvesting resources (`fruit`, `game`, `fish`, `crop`, `ore`).
  - Level-up rewards (Workshop `+1` Star/turn, Explorer, City Wall, Border Growth, Population Growth, Super Unit).

## 6. Units & Combat
- **MVP Unit:**
  | Unit | Cost | HP | Attack | Defense | Movement | Range | Notes |
  | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
  | `warrior` | 2 ★ | 10 | 2 | 2 | 1 | 1 | Can move and attack on the same turn (M2+) |
- **Selection UX (Shared Tile Rule):**
  - Clicking a tile containing **both** an owned Unit and an owned City selects the **Unit** first (if it has not yet moved).
  - Clicking the same tile a second time — or clicking a tile whose unit has already moved — selects the **City** so the player can always inspect or train without getting stuck.
  - Clicking an invalid/water tile or pressing `Escape` clears selection.
- **Polytopia Combat Formula (Planned for M2):**
  ```text
  attackForce  = attacker.attack * (attacker.hp / attacker.maxHp)
  defenseForce = defender.defense * (defender.hp / defender.maxHp) * defenseBonus
  totalDamage  = attackForce + defenseForce
  attackResult = round((attackForce / totalDamage) * attacker.attack * 4.5)
  // Retaliation (if defender survives and attacker is within defender's range):
  defenseResult = round((defenseForce / totalDamage) * defender.defense * 4.5)
  ```
- **Future Units (M2–M4):** Rider (Movement 2, Dash + Escape), Archer (Range 2), Defender (HP 15, Defense 3), Swordsman, Catapult, Knight, Giant.

## 7. Future Game Modes & Open Decisions (Post-M1)
- **Win Conditions (M3):** Domination (capture all enemy capitals) first; Perfection (30-turn score mode) later.
- **Swatch Twist (Deferred):** Revisit after M1/M2 is fun to play — options include color-swatch tribes/palettes, pigment/territory painting mechanics, or swatch-themed unit/biome aesthetics.
- **Tech Tree (M4):** Start with Polytopia's 5 starter branches (Climbing, Fishing, Hunting, Organization, Riding) and expand incrementally.
