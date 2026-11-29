# Milestone 3 — AI Opponent & Match Loop Plan

Concrete plan for adding a headless, fair (fog-respecting) AI opponent, Domination victory/defeat conditions, animated/paced AI turns, and a New Game / Seed & Mode picker.

## 1. Governance & Scope
- Follow [`.agents/rules/architecture.md`](../../.agents/rules/architecture.md) strictly.
- **Core Rule:** The AI (`src/logic/ai.ts`) MUST be 100% pure TypeScript with zero React/Zustand/Three imports, deterministic (no `Math.random()`), and fair (only sees tiles in its own `exploredTiles`).
- **Out of Scope for M3:** Tech Tree & additional unit types (Milestone 4), audio, save/load export (Milestone 4).

## 2. Core Data Model Additions (`src/types/game.ts`)
Keep changes minimal and backward-compatible:

```ts
export type GameMode = 'vs-ai' | 'hotseat';

export interface GameState {
  seed: number;
  mapSize: number;
  mode: GameMode;
  turn: number;
  activePlayerId: string;
  playerOrder: string[];
  nextEntityId: number;
  winnerId: string | null;
  players: Record<string, Player>;
  tiles: Record<TileKey, Tile>;
  units: Record<string, Unit>;
  cities: Record<string, City>;
}
```

- `createInitialGame(seed, mapSize = 11, mode: GameMode = 'vs-ai')` sets `p2.isAI = mode === 'vs-ai'` and `winnerId: null`.

## 3. Pure Logic Modules (`src/logic/`)

### A. Victory & Match Rules (`src/logic/match.ts`)
- `evaluateWinner(state: GameState): string | null`:
  - Checks Domination: if only one player in `playerOrder` owns any Capital (`city.isCapital`) — or only one player owns any city — returns that player's ID; otherwise `null`.
- `applyWinnerCheck(state: GameState): GameState`:
  - Attaches `winnerId` cleanly whenever a city is captured (`captureAtUnit`).
- Guard action helpers (`moveUnit`, `attackUnit`, `trainUnit`, `captureAtUnit`, `harvestResource`, `endTurn`) so once `state.winnerId !== null`, state transitions become no-ops.

### B. Headless AI Engine (`src/logic/ai.ts`)
Structured as a pure single-step decision function so tests can run instant full-game simulations while the UI can step through AI actions with readable pacing:

```ts
export type AiAction =
  | { type: 'capture'; unitId: string }
  | { type: 'harvest'; x: number; z: number }
  | { type: 'train'; cityId: string; unitType: UnitType }
  | { type: 'attack'; attackerId: string; targetX: number; targetZ: number }
  | { type: 'move'; unitId: string; targetX: number; targetZ: number }
  | { type: 'endTurn' };
```

- `chooseNextAiAction(state: GameState): AiAction` — strict priority order using only tiles in `aiPlayer.exploredTiles`:
  1. **Capture:** Any ready AI unit that can capture a village or enemy city captures immediately.
  2. **Harvest:** Harvest any affordable resource inside AI territory (prioritizing cities closest to leveling up).
  3. **Attack:** Any AI unit with valid attack targets picks the highest-scoring attack (strong bonus for lethal kills; prefers favorable `damageToDefender - damageToAttacker`; avoids suicidal non-lethal attacks).
  4. **Move:** Any unmoved AI unit evaluates all `getValidMoveTiles` + staying put:
     - Huge bonus for stepping onto a neutral village or enemy city.
     - High bonus for landing adjacent to an attackable enemy (enabling same-turn move + attack).
     - Attraction toward nearest known neutral village, enemy city, or enemy unit.
     - Exploration bonus proportional to newly revealed fog tiles (`unexplored` count in 3×3 around candidate) so the AI actively scouts!
  5. **Train:** Train a Warrior in any unoccupied owned city while Stars allow (prioritizing Capitals / front-line cities).
  6. **End Turn:** When no beneficial actions remain, return `{ type: 'endTurn' }`.
- `applyAiAction(state: GameState, action: AiAction): GameState` — dispatches to existing pure logic functions.
- `runAiTurn(state: GameState, maxSteps = 50): GameState` — executes `chooseNextAiAction` + `applyAiAction` until `activePlayerId` changes or `winnerId` is set (safety-capped by `maxSteps`).

## 4. Store & Turn Pacing (`src/store/useGameStore.ts`)
- Default initial game uses `mode: 'vs-ai'` (`Player 1` Human Blue vs `Player 2 (AI)` Red).
- Track `ui.isAiThinking: boolean` and `ui.viewingPlayerId: string`:
  - In `vs-ai` mode, `viewingPlayerId` stays locked to `'p1'` (human's fog of war, so you never see the AI's hidden territory, only its units entering your vision!).
  - In `hotseat` mode, `viewingPlayerId === game.activePlayerId`.
- When the human clicks **End Turn** in `vs-ai` mode:
  - Store sets `isAiThinking: true`, steps through `chooseNextAiAction` with a short readable delay (~220ms per visible action, instant for hidden actions) via a cancellable timer token (cancelled cleanly on `newGame`!), and returns control to `Player 1` once the AI finishes its turn.
- Block human clicks while `ui.isAiThinking` or `game.winnerId !== null`.

## 5. UI Updates (`src/components/ui/`)
- **`TopBar.tsx`:**
  - Shows active player badge (`Player 1` vs `Player 2 (AI)` with subtle pulsing dot while AI is acting), Turn, Stars, Explored, and current map Seed (`#2026`).
  - `New Game` button opens a compact popover/modal to pick **Mode (`vs AI` / `2P Hotseat`)** and **Seed** (custom or random).
- **`MatchOverlay.tsx`:**
  - Clean Victory / Defeat banner when `game.winnerId` is set, showing Turn count, Cities controlled, and **Rematch (Same Seed)** + **New Map** buttons.
- **`EndTurnButton.tsx`:**
  - Disabled with `"AI Turn..."` label while `ui.isAiThinking` is true.

## 6. Implementation & Verification Order
1. Update `src/types/game.ts`, `src/logic/mapGen.ts`, and `src/logic/match.ts`; wire winner checks in `cities.ts`.
2. Implement `src/logic/ai.ts`.
3. Add Vitest tests in `src/logic/__tests__/aiAndMatch.test.ts` (including multi-turn headless AI-vs-AI simulation verifying zero crashes, fog fairness, scouting, village capture, combat, and domination victory).
4. Update `src/store/useGameStore.ts` (AI pacing, `viewingPlayerId`, `newGame(seed, mode)`).
5. Update `Board.tsx` (use `viewingPlayerId`), `TopBar.tsx`, `EndTurnButton.tsx`, and add `MatchOverlay.tsx` & `NewGameModal.tsx`.
6. Run `npm test`, `npm run build`, and verify live `vs AI` gameplay, AI turn pacing, New Game modal (seed/mode), and Domination victory in the browser.
