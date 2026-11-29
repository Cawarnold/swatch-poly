# SwatchPoly — Game Design Document (GDD)

> **Status:** Draft / Planning Phase. Fill in and refine sections before each milestone.

## 1. High Concept
A stylized, tactile 3D low-poly turn-based 4X strategy game inspired by *The Battle of Polytopia*, with a distinct color-swatch visual identity.

- **Genre:** Turn-based 4X / tactical strategy
- **Perspective:** Stylized low-poly 3D isometric board
- **Core Pillars:**
  1. Readable at a glance (clean color-swatch coding for terrain, factions, and state)
  2. Fast, snappy turns with meaningful spatial decisions
  3. Deterministic, headless-testable rules engine

## 2. Swatch Aesthetic & Visual Direction *(TBD)*
- **Color Swatches / Factions:** *(Define how swatch palettes differentiate tribes, terrain biomes, and units)*
- **Board Feel:** Low-poly beveled tile blocks, crisp directional shadows, tactile hover/selection highlights, soft low-poly cloud cover for unexplored fog of war.
- **Camera:** Isometric-feel perspective (low FOV) or orthographic camera with clamped `OrbitControls` (pan, zoom, rotate without clipping under the board).

## 3. Map & Terrain
- **Grid:** Square grid (`11x11` for MVP; scalable to larger sizes later).
- **Adjacency:** 8-directional (orthogonal + diagonal, Chebyshev distance = 1).
- **Terrain Types (MVP):**
  | Terrain | Passable (MVP) | Defense Bonus (Future) | Notes |
  | :--- | :--- | :--- | :--- |
  | `water` | No | — | Requires Sailing/Port tech later |
  | `plains` | Yes | 1.0× | Base buildable/walkable tile |
  | `forest` | Yes | 1.5× (future) | May slow movement or provide lumber later |
  | `mountain` | No | 1.5× (future) | Requires Climbing tech later |

## 4. Fog of War & Visibility
- Per-player exploration tracking (`exploredTiles` per player, not a single global flag).
- Unexplored tiles render as low-poly cloud blocks.
- Starting Capital and starting Warrior reveal a 3×3 area (Chebyshev radius 1).
- Moving a unit reveals a 3×3 area around its destination tile.

## 5. Economy & Cities
- **Currency:** Stars.
- **Starting State (MVP):** 5 Stars, 1 Capital City (+2 Stars/turn), 1 Warrior.
- **Training Units:** Selecting an owned unoccupied city allows training a Warrior for 2 Stars.
- **Future Expansion:** City territory borders (3×3), harvestable resources, population growth & city leveling, monuments/improvements.

## 6. Units & Combat
- **MVP Unit:** `warrior` (`hp: 10`, `maxHp: 10`, `attack: 2`, `defense: 2`, `movement: 1`, `cost: 2`).
- **Action Flags:** Separate `hasMoved` and `hasAttacked` (so warriors can move and attack on the same turn once combat is added).
- **Future Units & Combat Math:** *(Define Polytopia-style attack/retaliation formula, veteran promotion, Riders, Archers, Defenders, Catapults, etc. in Milestone 2.)*

## 7. Open Design Questions
- [ ] What makes the **Swatch** theme mechanically or visually unique compared to standard Polytopia?
- [ ] Map generation rules: single island vs. Pangaea vs. continents, and guaranteed fair spawns?
- [ ] Win conditions for first full match: Domination (capture all capitals) vs. Perfection (score in 30 turns)?
- [ ] Tech tree scope for Milestone 4?
