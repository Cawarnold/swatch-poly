import { create } from 'zustand';
import { MAP_SIZE } from '../config/constants';
import {
  captureAtUnit,
  claimCityReward as applyCityReward,
  harvestResource,
} from '../logic/cities';
import {
  attackUnit,
  canPromoteUnit,
  disbandUnit,
  getValidAttackTargets,
  mindBendHealAllies,
  promoteUnit,
  recoverUnit,
  type CombatPreview,
} from '../logic/combat';
import { parseTileKey, tileKey } from '../logic/coords';
import { endTurn as resolveEndTurn, trainUnit } from '../logic/economy';
import { applyTileAction } from '../logic/improvements';
import { createInitialGame } from '../logic/mapGen';
import { getValidMoveTiles, moveUnit } from '../logic/movement';
import { upgradeShip } from '../logic/naval';
import {
  getCityAt,
  getTile,
  getUnitAt,
  isTileExplored,
} from '../logic/queries';
import { researchTech as applyResearchTech } from '../logic/tech';
import type {
  CityRewardType,
  GameMode,
  GameState,
  TechId,
  TileActionId,
  TileKey,
  TrainableUnitType,
  UpgradeableShipType,
} from '../types/game';
import { createAiRunner, executeSingleAiStep, finalizeAiTurn } from './aiRunner';
import {
  exportGameJson,
  hasQuickSaveInStorage,
  importGameJson,
  readAutoSave,
  readQuickSave,
  writeAutoSave,
  writeQuickSave,
} from './persistence';
import {
  buildUIState,
  computeCombatPreview,
  getViewingPlayerId,
  type PendingCityReward,
  type UIBuildOptions,
  type UIState,
} from './selectors';

export type { PendingCityReward, UIState };

export interface GameStore {
  game: GameState;
  ui: UIState;
  hoveredTileKey: TileKey | null;
  combatPreview: CombatPreview | null;
  newGame: (seed?: number, mode?: GameMode) => void;
  rematch: () => void;
  setNewGameModalOpen: (open: boolean) => void;
  setTechTreeOpen: (open: boolean) => void;
  setTasksModalOpen: (open: boolean) => void;
  clickTile: (x: number, z: number) => void;
  trainUnitInSelectedCity: (unitType: TrainableUnitType) => void;
  researchTech: (techId: TechId) => void;
  claimCityReward: (cityId: string, reward: CityRewardType) => void;
  captureWithSelectedUnit: () => void;
  recoverSelectedUnit: () => void;
  promoteSelectedUnit: () => void;
  disbandSelectedUnit: () => void;
  mindBendHealSelectedUnit: () => void;
  upgradeSelectedShip: (targetShip: UpgradeableShipType) => void;
  harvestSelectedTile: () => void;
  harvestUnderSelectedUnit: () => void;
  inspectTileUnderSelectedUnit: () => void;
  performTileAction: (actionId: TileActionId) => void;
  quickSave: () => boolean;
  quickLoad: () => { ok: boolean; error?: string };
  exportSaveJson: () => string;
  importSaveJson: (json: string) => { ok: boolean; error?: string };
  endTurn: () => void;
  setHoveredTile: (key: TileKey | null) => void;
  clearSelection: () => void;
}

const DEFAULT_SEED = 2026;
const initialGame = readAutoSave() ?? createInitialGame(DEFAULT_SEED, MAP_SIZE, 'vs-ai');
const aiRunner = createAiRunner();

const CLEAR_SELECTION: UIBuildOptions = {
  selectedUnitId: null,
  selectedCityId: null,
  selectedTileKey: null,
};

export const useGameStore = create<GameStore>((set, get) => {
  const commit = (nextGame: GameState, overrides: UIBuildOptions = {}) => {
    const { game: prevGame, ui, hoveredTileKey } = get();
    if (
      nextGame !== prevGame &&
      (!nextGame.players[nextGame.activePlayerId]?.isAI || Boolean(nextGame.winnerId))
    ) {
      writeAutoSave(nextGame);
    }
    const nextUi = buildUIState(nextGame, ui, overrides);
    const nextPreview = computeCombatPreview(
      nextGame,
      nextUi.selectedUnitId,
      nextUi.validAttackKeys,
      hoveredTileKey,
    );
    set({ game: nextGame, ui: nextUi, combatPreview: nextPreview });
  };

  const canAct = (): boolean => {
    const { game, ui } = get();
    return !ui.isAiThinking && !game.winnerId && !ui.pendingReward;
  };

  const runAiLoop = (token: number, stepsRemaining: number) => {
    if (!aiRunner.isCurrent(token)) return;
    const { game } = get();
    const activePlayer = game.players[game.activePlayerId];

    if (game.winnerId || !activePlayer?.isAI || stepsRemaining <= 0) {
      commit(finalizeAiTurn(game), { ...CLEAR_SELECTION, isAiThinking: false });
      return;
    }

    const { nextGame, nextActiveIsAi, delayMs } = executeSingleAiStep(
      game,
      getViewingPlayerId(game),
    );
    commit(nextGame, { ...CLEAR_SELECTION, isAiThinking: nextActiveIsAi });

    if (nextActiveIsAi) {
      aiRunner.scheduleNext(token, () => runAiLoop(token, stepsRemaining - 1), delayMs);
    }
  };

  return {
    game: initialGame,
    ui: buildUIState(initialGame, null, { hasQuickSave: hasQuickSaveInStorage() }),
    hoveredTileKey: null,
    combatPreview: null,

    newGame: (seed, mode) => {
      aiRunner.cancel();
      const currentMode = mode ?? get().game.mode;
      const nextSeed =
        seed ?? ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0);
      const nextGame = createInitialGame(nextSeed, MAP_SIZE, currentMode);
      commit(nextGame, {
        ...CLEAR_SELECTION,
        isAiThinking: false,
        isNewGameModalOpen: false,
        isTechTreeOpen: false,
        isTasksModalOpen: false,
      });
    },

    rematch: () => {
      const { game } = get();
      get().newGame(game.seed, game.mode);
    },

    setNewGameModalOpen: (open) => {
      const { ui } = get();
      set({
        ui: {
          ...ui,
          isNewGameModalOpen: open,
          isTechTreeOpen: open ? false : ui.isTechTreeOpen,
          isTasksModalOpen: open ? false : ui.isTasksModalOpen,
          hasQuickSave: open ? hasQuickSaveInStorage() : ui.hasQuickSave,
        },
      });
    },

    setTechTreeOpen: (open) => {
      const { ui } = get();
      set({
        ui: {
          ...ui,
          isTechTreeOpen: open,
          isNewGameModalOpen: open ? false : ui.isNewGameModalOpen,
          isTasksModalOpen: open ? false : ui.isTasksModalOpen,
        },
      });
    },

    setTasksModalOpen: (open) => {
      const { ui } = get();
      set({
        ui: {
          ...ui,
          isTasksModalOpen: open,
          isNewGameModalOpen: open ? false : ui.isNewGameModalOpen,
          isTechTreeOpen: open ? false : ui.isTechTreeOpen,
        },
      });
    },

    clickTile: (x, z) => {
      if (!canAct()) return;
      const { game, ui } = get();
      const key = tileKey(x, z);

      if (ui.selectedUnitId && ui.validAttackKeys.includes(key)) {
        const nextGame = attackUnit(game, ui.selectedUnitId, x, z);
        const persistTargets = getValidAttackTargets(nextGame, ui.selectedUnitId);
        const escapeMoves = getValidMoveTiles(nextGame, ui.selectedUnitId);
        const keepSelected =
          persistTargets.length > 0 ||
          escapeMoves.length > 0 ||
          canPromoteUnit(nextGame, ui.selectedUnitId)
            ? ui.selectedUnitId
            : null;
        commit(nextGame, { ...CLEAR_SELECTION, selectedUnitId: keepSelected });
        return;
      }

      if (ui.selectedUnitId && ui.validMoveKeys.includes(key)) {
        const nextGame = moveUnit(game, ui.selectedUnitId, x, z);
        const movedUnit = nextGame.units[ui.selectedUnitId];
        const followUpAttacks = getValidAttackTargets(nextGame, ui.selectedUnitId);
        const keepSelected =
          followUpAttacks.length > 0 || movedUnit?.shipType === 'raft'
            ? ui.selectedUnitId
            : null;
        commit(nextGame, { ...CLEAR_SELECTION, selectedUnitId: keepSelected });
        return;
      }

      if (!isTileExplored(game, ui.viewingPlayerId, x, z)) {
        commit(game, CLEAR_SELECTION);
        return;
      }

      const unit = getUnitAt(game, x, z);
      const ownedUnit = unit && unit.ownerId === game.activePlayerId ? unit : undefined;
      const city = getCityAt(game, x, z);
      const ownedCity = city && city.ownerId === game.activePlayerId ? city : undefined;
      const tile = getTile(game, x, z);

      if (ownedUnit && ownedCity) {
        const unitCanAct =
          !ownedUnit.hasMoved ||
          !ownedUnit.hasAttacked ||
          canPromoteUnit(game, ownedUnit.id);
        if (unitCanAct && ui.selectedUnitId !== ownedUnit.id) {
          commit(game, { ...CLEAR_SELECTION, selectedUnitId: ownedUnit.id });
        } else if (ui.selectedCityId !== ownedCity.id) {
          commit(game, { ...CLEAR_SELECTION, selectedCityId: ownedCity.id });
        } else {
          commit(game, { ...CLEAR_SELECTION, selectedUnitId: ownedUnit.id });
        }
        return;
      }

      if (ownedUnit) {
        if (ui.selectedUnitId === ownedUnit.id && tile) {
          commit(game, { ...CLEAR_SELECTION, selectedTileKey: key });
        } else {
          commit(game, { ...CLEAR_SELECTION, selectedUnitId: ownedUnit.id });
        }
        return;
      }

      if (ownedCity) {
        commit(game, { ...CLEAR_SELECTION, selectedCityId: ownedCity.id });
        return;
      }

      if (tile) {
        commit(game, { ...CLEAR_SELECTION, selectedTileKey: key });
        return;
      }

      commit(game, CLEAR_SELECTION);
    },

    trainUnitInSelectedCity: (unitType) => {
      const { game, ui } = get();
      if (!canAct() || !ui.selectedCityId) return;
      const nextGame = trainUnit(game, ui.selectedCityId, unitType);
      if (nextGame === game) return;
      commit(nextGame, { ...CLEAR_SELECTION, selectedCityId: ui.selectedCityId });
    },

    researchTech: (techId) => {
      const { game } = get();
      if (!canAct()) return;
      const nextGame = applyResearchTech(game, game.activePlayerId, techId);
      if (nextGame === game) return;
      commit(nextGame);
    },

    claimCityReward: (cityId, reward) => {
      const { game, ui } = get();
      if (ui.isAiThinking || game.winnerId) return;
      const nextGame = applyCityReward(game, cityId, reward);
      if (nextGame === game) return;
      commit(nextGame, { ...CLEAR_SELECTION, selectedCityId: cityId });
    },

    captureWithSelectedUnit: () => {
      const { game, ui } = get();
      if (!canAct() || !ui.selectedUnitId) return;
      const nextGame = captureAtUnit(game, ui.selectedUnitId);
      if (nextGame === game) return;
      commit(nextGame, CLEAR_SELECTION);
    },

    recoverSelectedUnit: () => {
      const { game, ui } = get();
      if (!canAct() || !ui.selectedUnitId) return;
      const nextGame = recoverUnit(game, ui.selectedUnitId);
      if (nextGame === game) return;
      commit(nextGame, CLEAR_SELECTION);
    },

    promoteSelectedUnit: () => {
      const { game, ui } = get();
      if (!canAct() || !ui.selectedUnitId) return;
      const nextGame = promoteUnit(game, ui.selectedUnitId);
      if (nextGame === game) return;
      commit(nextGame, { ...CLEAR_SELECTION, selectedUnitId: ui.selectedUnitId });
    },

    disbandSelectedUnit: () => {
      const { game, ui } = get();
      if (!canAct() || !ui.selectedUnitId) return;
      const nextGame = disbandUnit(game, ui.selectedUnitId);
      if (nextGame === game) return;
      commit(nextGame, CLEAR_SELECTION);
    },

    mindBendHealSelectedUnit: () => {
      const { game, ui } = get();
      if (!canAct() || !ui.selectedUnitId) return;
      const nextGame = mindBendHealAllies(game, ui.selectedUnitId);
      if (nextGame === game) return;
      commit(nextGame, CLEAR_SELECTION);
    },

    upgradeSelectedShip: (targetShip) => {
      const { game, ui } = get();
      if (!canAct() || !ui.selectedUnitId) return;
      const nextGame = upgradeShip(game, ui.selectedUnitId, targetShip);
      if (nextGame === game) return;
      commit(nextGame, { ...CLEAR_SELECTION, selectedUnitId: ui.selectedUnitId });
    },

    harvestSelectedTile: () => {
      const { game, ui } = get();
      if (!canAct() || !ui.selectedTileKey) return;
      const { x, z } = parseTileKey(ui.selectedTileKey);
      const nextGame = harvestResource(game, x, z);
      if (nextGame === game) return;
      commit(nextGame, CLEAR_SELECTION);
    },

    harvestUnderSelectedUnit: () => {
      const { game, ui } = get();
      if (!canAct() || !ui.selectedUnitId) return;
      const unit = game.units[ui.selectedUnitId];
      if (!unit) return;
      const nextGame = harvestResource(game, unit.x, unit.z);
      if (nextGame === game) return;
      commit(nextGame, { ...CLEAR_SELECTION, selectedUnitId: ui.selectedUnitId });
    },

    inspectTileUnderSelectedUnit: () => {
      const { game, ui } = get();
      if (!canAct() || !ui.selectedUnitId) return;
      const unit = game.units[ui.selectedUnitId];
      if (!unit) return;
      commit(game, { ...CLEAR_SELECTION, selectedTileKey: tileKey(unit.x, unit.z) });
    },

    performTileAction: (actionId) => {
      const { game, ui } = get();
      if (!canAct() || !ui.selectedTileKey) return;
      const { x, z } = parseTileKey(ui.selectedTileKey);
      const nextGame = applyTileAction(game, x, z, actionId);
      if (nextGame === game) return;
      commit(nextGame, CLEAR_SELECTION);
    },

    quickSave: () => {
      const ok = writeQuickSave(get().game);
      if (ok) {
        set({ ui: { ...get().ui, hasQuickSave: true } });
      }
      return ok;
    },

    quickLoad: () => {
      const result = readQuickSave();
      if (!result.ok) return { ok: false, error: result.error };
      aiRunner.cancel();
      commit(result.state, {
        ...CLEAR_SELECTION,
        isAiThinking: false,
        isNewGameModalOpen: false,
        isTechTreeOpen: false,
      });
      return { ok: true };
    },

    exportSaveJson: () => exportGameJson(get().game),

    importSaveJson: (json) => {
      const result = importGameJson(json);
      if (!result.ok) return { ok: false, error: result.error };
      aiRunner.cancel();
      commit(result.state, {
        ...CLEAR_SELECTION,
        isAiThinking: false,
        isNewGameModalOpen: false,
        isTechTreeOpen: false,
      });
      return { ok: true };
    },

    endTurn: () => {
      if (!canAct()) return;
      const nextGame = resolveEndTurn(get().game);
      const nextActiveIsAi = Boolean(
        !nextGame.winnerId && nextGame.players[nextGame.activePlayerId]?.isAI,
      );
      commit(nextGame, {
        ...CLEAR_SELECTION,
        isAiThinking: nextActiveIsAi,
        isTechTreeOpen: false,
        isTasksModalOpen: false,
      });

      if (nextActiveIsAi) {
        aiRunner.startTurn(runAiLoop, 50);
      }
    },

    setHoveredTile: (key) => {
      const { game, ui, hoveredTileKey, combatPreview } = get();
      if (hoveredTileKey === key) return;
      const nextPreview = computeCombatPreview(
        game,
        ui.selectedUnitId,
        ui.validAttackKeys,
        key,
      );
      if (combatPreview === null && nextPreview === null) {
        set({ hoveredTileKey: key });
      } else {
        set({ hoveredTileKey: key, combatPreview: nextPreview });
      }
    },

    clearSelection: () => {
      commit(get().game, CLEAR_SELECTION);
    },
  };
});
