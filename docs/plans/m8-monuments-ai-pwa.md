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

## 4. Installable PWA, GitHub Pages Deploy, Code-Splitting & WebGL Recovery
- **PWA & Offline Support:** `public/manifest.webmanifest`, generated `192×192` & `512×512` PNG + SVG app icons, mobile standalone meta tags in `index.html`, and production-only `public/sw.js` (`swatch-poly-pwa-v3`) offline service worker registered via `import.meta.env.BASE_URL` in `src/main.tsx`.
- **GitHub Pages HTTPS Auto-Deploy:** `.github/workflows/deploy.yml` runs `npm test` and builds with `VITE_BASE_PATH=/swatch-poly/` (read via Vite `loadEnv` in `vite.config.ts`) on every push to `main`, publishing to `https://cawarnold.github.io/swatch-poly/` with relative `./` PWA paths so mobile browsers allow Home Screen installation and offline caching.
- **Autosave & Mobile Gameplay Refinements:**
  - Automatic `localStorage` autosave (`swatch-poly-autosave-v1` in `src/store/persistence.ts`) restores the active match after locking/closing or reloading the phone app (skipping mid-AI-turn snapshots).
  - Sea-route **Port connections** (`arePortsConnectedOverSea` / `getConnectedCityIds` in `src/logic/tasks.ts`): Ports within 5 steps across explored, non-enemy shallow `water` tiles connect cities just like Roads (counting toward *Grand Bazaar* and showing a `Connected` badge in `CityPanel`).
  - `Starfish` visibility moved to `Sailing` (`src/config/terrain.ts`).
- **iOS Standalone Home Screen Safe-Area Layout & Automated Tests:**
  - `index.html`, `src/index.css`, and `src/App.tsx` define `--safe-top`, `--safe-right`, `--safe-bottom`, and `--safe-left` bound to `env(safe-area-inset-*, 0px)` and pin `#root` / `<main>` with `fixed inset-0` (instead of `100dvh`/`100vh`, which iOS standalone `viewport-fit=cover` clips short of the bottom safe area) so the 3D ocean canvas spans full edge-to-edge height (`#0c2340`).
  - `TopBar`, `CameraControls`, `EndTurnButton`, `ActionBar`, and all 5 modals (`TechTreeModal`, `TasksModal`, `NewGameModal`, `CityRewardModal`, `MatchOverlay`) offset cleanly inside all four safe-area insets so the Home Screen app clears the iPhone Dynamic Island, status-bar blur, and bottom home indicator in both portrait and landscape while keeping standard browser layout unchanged.
  - Automated regression suite in `src/components/ui/__tests__/pwaSafeArea.test.tsx` renders the live HUD components & modals and verifies pixel placement against simulated iPhone Dynamic Island portrait (`59px` top / `34px` bottom), landscape (`59px` left/right / `21px` bottom), and browser (`0px`) insets on every `npm test` and CI deploy.
- **Vite Code-Splitting:** `manualChunks` in `vite.config.ts` (`three-vendor`, `react-vendor`) + `React.lazy()` for `TechTreeModal`, `NewGameModal`, and `TasksModal` in `App.tsx`.
- **WebGL Recovery:** `CanvasErrorBoundary.tsx` wrapping `<Canvas>` + `webglcontextlost` / `webglcontextrestored` handling with a clean tap-to-restore overlay.
