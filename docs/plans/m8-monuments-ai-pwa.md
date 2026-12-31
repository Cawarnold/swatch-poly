# Milestone 8 Plan — Monuments & Tasks, Smarter Builder/Naval AI, PWA & Hardening

> **Goal:** Deepen strategy with Polytopia-style Tasks & Monuments (`+3 Pop`), upgrade AI to build Ports/improvements/Monuments, make SwatchPoly an installable offline-ready PWA, and harden saves (`schemaVersion`), Vite chunking, and WebGL recovery.

---

## 1. Save Schema Versioning & Validation (`src/logic/saveLoad.ts`)
- Add `schemaVersion: 2` to serialized save payloads (`CURRENT_SAVE_SCHEMA_VERSION = 2`).
- Reject unknown future schema versions gracefully and validate enum fields (`terrain`, `resource`, `improvement`, `monument`, `unit.type`, `shipType`) so malformed JSON imports cannot crash 3D meshes.
- Maintain seamless backward migration from `v1` (pre-M8 saves without `schemaVersion`, `player.stats`, or `unlockedMonuments` / `placedMonuments`).

## 2. Tasks & Monuments (`src/config/monuments.ts`, `src/logic/tasks.ts`)
Six earnable unique Monuments (each buildable **once** for **0 ★ → +3 City Population** on any empty passable land/water tile inside owned territory):

| Monument | Task | Tech Prereq | Goal |
| :--- | :--- | :--- | :--- |
| **Gate of Power** | Killer | — | Defeat **5 enemy units** in combat |
| **Eye of God** | Explorer | — | Explore **100% of the map** |
| **Altar of Peace** | Pacifist | `Meditation` | **5 consecutive turns** without attacking |
| **Grand Bazaar** | Network | `Roads` | Build **5 Roads** or connect **2+ cities** via Roads/Ports |
| **Emperor's Tomb** | Wealth | `Trade` | Hold **50 ★** in your treasury |
| **Tower of Wisdom** | Genius | `Philosophy` | Unlock **10 technologies** |

- Track per-player progress in `player.stats` (`kills`, `peacefulTurns`, `attackedThisTurn`, `roadsBuilt`), `player.unlockedMonuments`, and `player.placedMonuments`.
- Surface progress in a lazy-loaded `TasksModal` (with glowing badge in `TopBar` when an unplaced Monument is ready) and offer `Build <Monument> (Free · +3 Pop)` in `TilePanel`.
- Render 6 distinct low-poly 3D Monument sculptures in `ImprovementProps.tsx`.

## 3. Smarter Builder & Naval AI (`src/logic/ai.ts`)
- Add `tileAction` to `AiAction` so AI evaluates and executes `getAvailableTileActions` inside its territory:
  - Builds earned **Monuments** (`+3 Pop`) immediately.
  - Builds **Lumber Huts**, **Sawmills**, **Windmills**, **Forges**, and **Markets**.
  - Builds **Ports** on coastal water (and researches `fishing` / `sailing` / `ramming` / `navigation` when bordering water) so AI embarks fleets & fights at sea!
  - Builds **Roads** when `roads` is unlocked and economy is healthy.

## 4. Installable PWA, Code-Splitting & WebGL Recovery
- **PWA:** `public/manifest.webmanifest`, generated `192×192` & `512×512` PNG + SVG app icons, mobile web-app meta tags in `index.html`, and production-only `public/sw.js` offline service worker registered in `src/main.tsx`.
- **Vite Code-Splitting:** `manualChunks` in `vite.config.ts` (`three-vendor`, `react-vendor`) + `React.lazy()` for `TechTreeModal`, `NewGameModal`, and `TasksModal` in `App.tsx`.
- **WebGL Recovery:** `CanvasErrorBoundary.tsx` wrapping `<Canvas>` + `webglcontextlost` / `webglcontextrestored` handling with a clean tap-to-restore overlay.
