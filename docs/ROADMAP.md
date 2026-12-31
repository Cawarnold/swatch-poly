# SwatchPoly — Roadmap

## Milestone 0: Planning & Repo Foundation *(Current)*
- [x] Establish repository & folder structure
- [x] Lock in governance rules (`.agents/rules/architecture.md` & `AGENTS.md`)
- [x] Review and refine [`docs/GDD.md`](GDD.md) and [`docs/plans/m1-mvp.md`](plans/m1-mvp.md)
- [x] Finalize MVP type contracts before scaffolding

## Milestone 1: Playable Single-Player MVP *(Complete)*
*Branching note: now that Milestone 1 is working on `main`, switch to feature branches + PRs for all subsequent milestones.*
- [x] Scaffold Vite + React + TypeScript + R3F v9 / Drei v10 + Zustand + Tailwind v4 + Vitest
- [x] Implement core types (`src/types/game.ts`) and constants (`src/config/constants.ts`)
- [x] Implement pure `src/logic/` modules (`coords`, `rng`, `mapGen`, `visibility`, `movement`, `economy`) + Vitest test suite
- [x] Wire `src/store/useGameStore.ts` (`game` + `ui` slices)
- [x] Build low-poly 3D scene (`src/components/canvas/`) with isometric camera & clouds
- [x] Build 2D HUD (`src/components/ui/`: TopBar, ActionBar, End Turn)
- [x] Verify build, unit tests, and interactive browser playtest

## Milestone 2: Combat, Territory & Cities *(Complete)*
- [x] Second faction (2-player hotseat) to test multi-player state
- [x] Attack resolution, counterattack math, HP badges, unit death & melee advance
- [x] Neutral villages & city capture
- [x] City 3×3 borders, harvestable resources, population & city leveling

## Milestone 3: AI Opponent & Match Loop *(Complete)*
- [x] Headless, fog-respecting AI agent running purely against `src/logic/`
- [x] Paced AI turn transition, Domination victory/defeat overlay, rematch & seed/mode picker

## Milestone 4: Tech Tree, Unit Roster & Polish *(Complete)*
- [x] Tech tree unlocking terrain movement (Climbing + 5×5 mountain vision, Sailing), and unit classes (Rider, Archer, Defender, Swordsman)
- [x] Distinct 3D low-poly silhouettes per unit class + wooden boat hull on water + smooth movement glide animation
- [x] Quick Save / Load (`localStorage`) + JSON Save Export / Import

## Milestone 5: Polytopia Depth *(Complete)*
- [x] City level-up reward choices (Lv.2 Workshop/Explorer, Lv.3 4× City Wall/Resources, Lv.4 5×5 Border Growth/Pop Growth, Lv.5+ Giant/Park)
- [x] 3D stone battlements, workshop/park city accents, and Giant colossus silhouette
- [x] Unit Recover (+4 HP in owned territory / +2 HP outside), End-of-Turn Auto-Heal & Veteran Promotion (3 kills → +5 max HP & full heal)
- [x] Full 25-tech radial tree with exact Polytopia cost scaling (`4 + tier × cities`) & Literacy discount, plus full land economy & unit roster (`Knight`, `Catapult`, `Mind Bender`, `Mine`, `Farm`, `Lumber Hut`, `Sawmill`, `Windmill`, `Forge`, `Market`, `Roads`, `Temples`)
- [x] AI auto-claims city rewards, promotes veterans, and recovers wounded units

## Milestone 6: Naval Overhaul *(Complete)*
- [x] Shallow coastal `water` vs deep `ocean` terrain + `Starfish` (`+10 ★` with Navigation, revealed by Fishing)
- [x] `Port` improvement (`7 ★ → +1 Pop`, Market synergy) & embarkation into `Raft` / `Juggernaut` + automatic landing `Disembark`
- [x] Modern Polytopia naval ships (`Raft`, `Rammer`, `Scout`, `Bomber`, `Juggernaut`) with `Splash`, `Stiff`, and radius-2 `Scout` vision
- [x] Distinct 3D low-poly hulls, harbor pier ports, and coral starfish props + HUD ship upgrade controls

## Milestone 7: Stealth Warfare & Rider Escape *(Complete)*
- [x] **Rider `Escape`:** 1 post-attack bonus move per turn (stays selected & pulses action-ready until retreated)
- [x] **Stealth Units:** `Cloak` (`Diplomacy`, `Hide`, `Creep`, `Scout`, `Infiltrate`), `Dinghy` (Cloak on Port), `Dagger` & `Pirate` rebels (`Dash`, `Surprise` zero-retaliation, `Independent`)
- [x] **Detection & Fog Integrity:** Mind Bender `Detect`, adjacent reveal, bump-reveal without leaking hidden tiles, and AI stealth/infiltration/escape awareness
- [x] Distinct 3D models (`Cloak` translucent when hidden, twin-blade `Dagger`, corsair `Pirate`, stealth `Dinghy`) + HUD skill pills & Infiltrate preview

## Milestone 8: Monuments, Builder AI, PWA & Hardening *(Complete)*
- [x] **Tasks & 6 Unique Monuments (`+3 Pop`):** *Gate of Power* (Killer), *Eye of God* (Explorer), *Altar of Peace* (Pacifist), *Grand Bazaar* (Network), *Emperor's Tomb* (Wealth), *Tower of Wisdom* (Genius) with 3D Monument sculptures & live `TasksModal`
- [x] **Smarter Builder & Naval AI:** AI builds Monuments, Lumber Huts, synergy buildings, Ports, and Roads, and researches naval techs
- [x] **Mobile Gameplay & Autosave:** Port-to-Port sea-route connections (≤ 5 explored non-enemy shallow `water` tiles), Starfish revealed by `Sailing`, and automatic `localStorage` match autosave across phone lock/reopen
- [x] **Installable PWA & GitHub Pages Deploy:** `manifest.webmanifest`, `icon.svg` + `192×192` / `512×512` PNG app icons, subpath-safe `sw.js` offline service worker, and `.github/workflows/deploy.yml` auto-deploy to HTTPS GitHub Pages
- [x] **iOS Home Screen Safe-Area Layout & Tests:** `fixed inset-0` edge-to-edge canvas + `env(safe-area-inset-*)` offsets across HUD & all 5 modals so the standalone Home Screen app fills the full display and clears the Dynamic Island & home indicator, verified in CI by `src/components/ui/__tests__/pwaSafeArea.test.tsx`
- [x] **Hardening:** Save `schemaVersion: 2` + strict enum validation, Vite vendor code-splitting (`three-vendor`, `react-vendor`) + lazy modals, and `CanvasErrorBoundary` + WebGL context-loss recovery overlay
- [ ] Optional next: Procedural Web Audio SFX, Embassies / Peace Treaties, map sizes / Archipelago / 3–4P FFA, store unit tests
