import { create } from 'zustand';
import {
  MAP_SIZE,
  TECH_IDS,
  UNIT_TYPES,
  UPGRADEABLE_SHIP_TYPES,
} from '../config/constants';
import {
  applyAiAction,
  chooseNextAiAction,
  isAiActionVisibleToPlayer,
} from '../logic/ai';
import {
  canCaptureAtUnit,
  canHarvestResource,
  captureAtUnit,
  claimCityReward as applyCityReward,
  getPopulationForNextLevel,
  getRewardOptionsForLevel,
  harvestResource,
  type CaptureCheckResult,
  type HarvestCheckResult,
} from '../logic/cities';
import {
  attackUnit,
  canDisbandUnit,
  canMindBendHeal,
  canPromoteUnit,
  canRecoverUnit,
  disbandUnit,
  getDefenseBonus,
  getValidAttackTargets,
  mindBendHealAllies,
  previewCombat,
  promoteUnit,
  recoverUnit,
  type CombatPreview,
  type DisbandCheckResult,
  type RecoverCheckResult,
} from '../logic/combat';
import { parseTileKey, tileKey } from '../logic/coords';
import {
  canTrainUnit,
  endTurn as resolveEndTurn,
  trainUnit,
  type TrainCheckResult,
} from '../logic/economy';
import {
  applyTileAction,
  getAvailableTileActions,
  type TileActionOption,
} from '../logic/improvements';
import { createInitialGame } from '../logic/mapGen';
import { getValidMoveTiles, moveUnit } from '../logic/movement';
import {
  canUpgradeShip,
  getEffectiveUnitStats,
  upgradeShip,
  type EffectiveUnitStats,
  type ShipUpgradeCheckResult,
} from '../logic/naval';
import {
  getCityAt,
  getCityIncome,
  getCityUnitCapacity,
  getCityUnitCount,
  getPlayerIncome,
  getTile,
  getUnitAt,
  isResourceVisibleToPlayer,
  isTileExplored,
} from '../logic/queries';
import { deserializeGameState, serializeGameState } from '../logic/saveLoad';
import {
  canResearchTech,
  researchTech as applyResearchTech,
  type TechCheckResult,
} from '../logic/tech';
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

export interface PendingCityReward {
  cityId: string;
  cityName: string;
  reachedLevel: number;
  options: [CityRewardType, CityRewardType];
}

export interface UIState {
  selectedUnitId: string | null;
  selectedCityId: string | null;
  selectedTileKey: TileKey | null;
  hoveredTileKey: TileKey | null;
  validMoveKeys: TileKey[];
  validAttackKeys: TileKey[];
  viewingPlayerId: string;
  viewingPlayerIncome: number;
  selectedCityIncome: number;
  selectedCityNextLevelPop: number;
  selectedCityUnitCount: number;
  selectedCityUnitCapacity: number;
  trainChecks: Record<TrainableUnitType, TrainCheckResult>;
  techChecks: Record<TechId, TechCheckResult>;
  canCapture: CaptureCheckResult;
  canHarvest: HarvestCheckResult;
  tileActions: TileActionOption[];
  canRecover: RecoverCheckResult;
  canPromote: boolean;
  canDisband: DisbandCheckResult;
  canMindBendHeal: boolean;
  selectedUnitDefenseBonus: number;
  selectedUnitEffectiveStats: EffectiveUnitStats | null;
  shipUpgradeChecks: Record<UpgradeableShipType, ShipUpgradeCheckResult>;
  pendingReward: PendingCityReward | null;
  combatPreview: CombatPreview | null;
  isAiThinking: boolean;
  isNewGameModalOpen: boolean;
  isTechTreeOpen: boolean;
  hasQuickSave: boolean;
}

export interface GameStore {
  game: GameState;
  ui: UIState;
  newGame: (seed?: number, mode?: GameMode) => void;
  rematch: () => void;
  setNewGameModalOpen: (open: boolean) => void;
  setTechTreeOpen: (open: boolean) => void;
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
const QUICK_SAVE_KEY = 'swatch-poly-quicksave-v1';
let aiSessionToken = 0;

function checkHasQuickSave(): boolean {
  try {
    return typeof window !== 'undefined' && Boolean(window.localStorage.getItem(QUICK_SAVE_KEY));
  } catch {
    return false;
  }
}

function getViewingPlayerId(game: GameState): string {
  return game.mode === 'vs-ai' ? 'p1' : game.activePlayerId;
}

function computeCombatPreview(
  game: GameState,
  selectedUnitId: string | null,
  validAttackKeys: TileKey[],
  hoveredTileKey: TileKey | null,
): CombatPreview | null {
  if (!selectedUnitId || !hoveredTileKey) return null;
  if (!validAttackKeys.includes(hoveredTileKey)) return null;
  const { x, z } = parseTileKey(hoveredTileKey);
  const defender = getUnitAt(game, x, z);
  if (!defender) return null;
  return previewCombat(game, selectedUnitId, defender.id);
}

function findPendingHumanReward(game: GameState): PendingCityReward | null {
  if (game.winnerId) return null;
  const activePlayer = game.players[game.activePlayerId];
  if (!activePlayer || activePlayer.isAI) return null;

  for (const city of Object.values(game.cities)) {
    if (city.ownerId === game.activePlayerId && city.pendingRewards.length > 0) {
      const reachedLevel = city.pendingRewards[0];
      return {
        cityId: city.id,
        cityName: city.name,
        reachedLevel,
        options: getRewardOptionsForLevel(reachedLevel),
      };
    }
  }
  return null;
}

function computeUIState(
  game: GameState,
  selectedUnitId: string | null,
  selectedCityId: string | null,
  selectedTileKey: TileKey | null,
  hoveredTileKey: TileKey | null,
  isAiThinking: boolean,
  isNewGameModalOpen: boolean,
  isTechTreeOpen: boolean,
): UIState {
  const viewingPlayerId = getViewingPlayerId(game);
  const validMoveKeys = selectedUnitId ? getValidMoveTiles(game, selectedUnitId) : [];
  const validAttackKeys = selectedUnitId ? getValidAttackTargets(game, selectedUnitId) : [];
  const viewingPlayerIncome = getPlayerIncome(game, viewingPlayerId);
  const selectedCity = selectedCityId ? game.cities[selectedCityId] : undefined;
  const selectedCityIncome = selectedCity ? getCityIncome(selectedCity, game) : 0;
  const selectedCityNextLevelPop = selectedCity
    ? getPopulationForNextLevel(selectedCity.level)
    : 0;
  const selectedCityUnitCount = selectedCity
    ? getCityUnitCount(game, selectedCity.id)
    : 0;
  const selectedCityUnitCapacity = selectedCity
    ? getCityUnitCapacity(selectedCity)
    : 0;

  const trainChecks = {} as Record<TrainableUnitType, TrainCheckResult>;
  for (const unitType of UNIT_TYPES) {
    trainChecks[unitType] = selectedCityId
      ? canTrainUnit(game, selectedCityId, unitType)
      : { ok: false, reason: 'No city selected' };
  }

  const techChecks = {} as Record<TechId, TechCheckResult>;
  for (const techId of TECH_IDS) {
    techChecks[techId] = canResearchTech(game, viewingPlayerId, techId);
  }

  const canCapture: CaptureCheckResult = selectedUnitId
    ? canCaptureAtUnit(game, selectedUnitId)
    : { ok: false };

  const canRecover: RecoverCheckResult = selectedUnitId
    ? canRecoverUnit(game, selectedUnitId)
    : { ok: false, healAmount: 0 };

  const canPromote = selectedUnitId ? canPromoteUnit(game, selectedUnitId) : false;
  const canDisband: DisbandCheckResult = selectedUnitId
    ? canDisbandUnit(game, selectedUnitId)
    : { ok: false, refundStars: 0 };
  const mindBendHeal = selectedUnitId ? canMindBendHeal(game, selectedUnitId) : false;

  const selectedUnit = selectedUnitId ? game.units[selectedUnitId] : undefined;
  const selectedUnitDefenseBonus = selectedUnit
    ? getDefenseBonus(game, selectedUnit)
    : 1.0;
  const selectedUnitEffectiveStats = selectedUnit
    ? getEffectiveUnitStats(selectedUnit)
    : null;

  const shipUpgradeChecks = {} as Record<UpgradeableShipType, ShipUpgradeCheckResult>;
  for (const shipType of UPGRADEABLE_SHIP_TYPES) {
    shipUpgradeChecks[shipType] = selectedUnitId
      ? canUpgradeShip(game, selectedUnitId, shipType)
      : { ok: false, cost: 0, reason: 'No unit selected' };
  }

  let canHarvest: HarvestCheckResult = { ok: false };
  let tileActions: TileActionOption[] = [];
  if (selectedTileKey) {
    const { x, z } = parseTileKey(selectedTileKey);
    canHarvest = canHarvestResource(game, x, z);
    tileActions = getAvailableTileActions(game, x, z);
  }

  const pendingReward = findPendingHumanReward(game);

  const combatPreview = computeCombatPreview(
    game,
    selectedUnitId,
    validAttackKeys,
    hoveredTileKey,
  );

  return {
    selectedUnitId,
    selectedCityId,
    selectedTileKey,
    hoveredTileKey,
    validMoveKeys,
    validAttackKeys,
    viewingPlayerId,
    viewingPlayerIncome,
    selectedCityIncome,
    selectedCityNextLevelPop,
    selectedCityUnitCount,
    selectedCityUnitCapacity,
    trainChecks,
    techChecks,
    canCapture,
    canHarvest,
    tileActions,
    canRecover,
    canPromote,
    canDisband,
    canMindBendHeal: mindBendHeal,
    selectedUnitDefenseBonus,
    selectedUnitEffectiveStats,
    shipUpgradeChecks,
    pendingReward,
    combatPreview,
    isAiThinking,
    isNewGameModalOpen,
    isTechTreeOpen,
    hasQuickSave: checkHasQuickSave(),
  };
}

const initialGame = createInitialGame(DEFAULT_SEED, MAP_SIZE, 'vs-ai');

export const useGameStore = create<GameStore>((set, get) => {
  const scheduleAiStep = (token: number, stepsRemaining: number) => {
    if (token !== aiSessionToken) return;
    const { game, ui } = get();
    const activePlayer = game.players[game.activePlayerId];

    if (game.winnerId || !activePlayer?.isAI || stepsRemaining <= 0) {
      const finalized =
        !game.winnerId && activePlayer?.isAI ? resolveEndTurn(game) : game;
      set({
        game: finalized,
        ui: computeUIState(
          finalized,
          null,
          null,
          null,
          ui.hoveredTileKey,
          false,
          ui.isNewGameModalOpen,
          ui.isTechTreeOpen,
        ),
      });
      return;
    }

    const action = chooseNextAiAction(game);
    const visible = isAiActionVisibleToPlayer(game, action, getViewingPlayerId(game));
    const nextGame = applyAiAction(game, action);
    const resolvedGame = nextGame === game ? resolveEndTurn(game) : nextGame;
    const nextActiveIsAi = Boolean(
      !resolvedGame.winnerId && resolvedGame.players[resolvedGame.activePlayerId]?.isAI,
    );

    set({
      game: resolvedGame,
      ui: computeUIState(
        resolvedGame,
        null,
        null,
        null,
        ui.hoveredTileKey,
        nextActiveIsAi,
        ui.isNewGameModalOpen,
        ui.isTechTreeOpen,
      ),
    });

    if (nextActiveIsAi) {
      const delayMs = visible ? 260 : 35;
      window.setTimeout(() => scheduleAiStep(token, stepsRemaining - 1), delayMs);
    }
  };

  return {
    game: initialGame,
    ui: computeUIState(initialGame, null, null, null, null, false, false, false),

    newGame: (seed, mode) => {
      aiSessionToken += 1;
      const currentMode = mode ?? get().game.mode;
      const nextSeed =
        seed ?? ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0);
      const nextGame = createInitialGame(nextSeed, MAP_SIZE, currentMode);
      set({
        game: nextGame,
        ui: computeUIState(nextGame, null, null, null, null, false, false, false),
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
          hasQuickSave: checkHasQuickSave(),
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
        },
      });
    },

    clickTile: (x, z) => {
      const { game, ui } = get();
      if (ui.isAiThinking || game.winnerId || ui.pendingReward) return;
      const key = tileKey(x, z);

      if (ui.selectedUnitId && ui.validAttackKeys.includes(key)) {
        const nextGame = attackUnit(game, ui.selectedUnitId, x, z);
        const persistTargets = getValidAttackTargets(nextGame, ui.selectedUnitId);
        const keepSelected =
          persistTargets.length > 0 || canPromoteUnit(nextGame, ui.selectedUnitId)
            ? ui.selectedUnitId
            : null;
        set({
          game: nextGame,
          ui: computeUIState(
            nextGame,
            keepSelected,
            null,
            null,
            ui.hoveredTileKey,
            false,
            ui.isNewGameModalOpen,
            ui.isTechTreeOpen,
          ),
        });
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
        set({
          game: nextGame,
          ui: computeUIState(
            nextGame,
            keepSelected,
            null,
            null,
            ui.hoveredTileKey,
            false,
            ui.isNewGameModalOpen,
            ui.isTechTreeOpen,
          ),
        });
        return;
      }

      if (!isTileExplored(game, ui.viewingPlayerId, x, z)) {
        set({
          ui: computeUIState(
            game,
            null,
            null,
            null,
            ui.hoveredTileKey,
            false,
            ui.isNewGameModalOpen,
            ui.isTechTreeOpen,
          ),
        });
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
          set({
            ui: computeUIState(
              game,
              ownedUnit.id,
              null,
              null,
              ui.hoveredTileKey,
              false,
              ui.isNewGameModalOpen,
              ui.isTechTreeOpen,
            ),
          });
        } else if (ui.selectedCityId !== ownedCity.id) {
          set({
            ui: computeUIState(
              game,
              null,
              ownedCity.id,
              null,
              ui.hoveredTileKey,
              false,
              ui.isNewGameModalOpen,
              ui.isTechTreeOpen,
            ),
          });
        } else {
          set({
            ui: computeUIState(
              game,
              ownedUnit.id,
              null,
              null,
              ui.hoveredTileKey,
              false,
              ui.isNewGameModalOpen,
              ui.isTechTreeOpen,
            ),
          });
        }
        return;
      }

      if (ownedUnit) {
        set({
          ui: computeUIState(
            game,
            ownedUnit.id,
            null,
            null,
            ui.hoveredTileKey,
            false,
            ui.isNewGameModalOpen,
            ui.isTechTreeOpen,
          ),
        });
        return;
      }

      if (ownedCity) {
        set({
          ui: computeUIState(
            game,
            null,
            ownedCity.id,
            null,
            ui.hoveredTileKey,
            false,
            ui.isNewGameModalOpen,
            ui.isTechTreeOpen,
          ),
        });
        return;
      }

      const hasVisibleResource = Boolean(
        tile?.resource &&
          isResourceVisibleToPlayer(game, ui.viewingPlayerId, tile.resource),
      );
      const availableActions = getAvailableTileActions(game, x, z);
      if (hasVisibleResource || availableActions.length > 0) {
        set({
          ui: computeUIState(
            game,
            null,
            null,
            key,
            ui.hoveredTileKey,
            false,
            ui.isNewGameModalOpen,
            ui.isTechTreeOpen,
          ),
        });
        return;
      }

      set({
        ui: computeUIState(
          game,
          null,
          null,
          null,
          ui.hoveredTileKey,
          false,
          ui.isNewGameModalOpen,
          ui.isTechTreeOpen,
        ),
      });
    },

    trainUnitInSelectedCity: (unitType) => {
      const { game, ui } = get();
      if (ui.isAiThinking || game.winnerId || ui.pendingReward || !ui.selectedCityId) return;
      const nextGame = trainUnit(game, ui.selectedCityId, unitType);
      if (nextGame === game) return;
      set({
        game: nextGame,
        ui: computeUIState(
          nextGame,
          null,
          ui.selectedCityId,
          null,
          ui.hoveredTileKey,
          false,
          ui.isNewGameModalOpen,
          ui.isTechTreeOpen,
        ),
      });
    },

    researchTech: (techId) => {
      const { game, ui } = get();
      if (ui.isAiThinking || game.winnerId || ui.pendingReward) return;
      const nextGame = applyResearchTech(game, game.activePlayerId, techId);
      if (nextGame === game) return;
      set({
        game: nextGame,
        ui: computeUIState(
          nextGame,
          ui.selectedUnitId,
          ui.selectedCityId,
          ui.selectedTileKey,
          ui.hoveredTileKey,
          false,
          ui.isNewGameModalOpen,
          ui.isTechTreeOpen,
        ),
      });
    },

    claimCityReward: (cityId, reward) => {
      const { game, ui } = get();
      if (ui.isAiThinking || game.winnerId) return;
      const nextGame = applyCityReward(game, cityId, reward);
      if (nextGame === game) return;
      set({
        game: nextGame,
        ui: computeUIState(
          nextGame,
          null,
          cityId,
          null,
          ui.hoveredTileKey,
          false,
          ui.isNewGameModalOpen,
          ui.isTechTreeOpen,
        ),
      });
    },

    captureWithSelectedUnit: () => {
      const { game, ui } = get();
      if (ui.isAiThinking || game.winnerId || ui.pendingReward || !ui.selectedUnitId) return;
      const nextGame = captureAtUnit(game, ui.selectedUnitId);
      if (nextGame === game) return;
      set({
        game: nextGame,
        ui: computeUIState(
          nextGame,
          null,
          null,
          null,
          ui.hoveredTileKey,
          false,
          ui.isNewGameModalOpen,
          ui.isTechTreeOpen,
        ),
      });
    },

    recoverSelectedUnit: () => {
      const { game, ui } = get();
      if (ui.isAiThinking || game.winnerId || ui.pendingReward || !ui.selectedUnitId) return;
      const nextGame = recoverUnit(game, ui.selectedUnitId);
      if (nextGame === game) return;
      set({
        game: nextGame,
        ui: computeUIState(
          nextGame,
          null,
          null,
          null,
          ui.hoveredTileKey,
          false,
          ui.isNewGameModalOpen,
          ui.isTechTreeOpen,
        ),
      });
    },

    promoteSelectedUnit: () => {
      const { game, ui } = get();
      if (ui.isAiThinking || game.winnerId || ui.pendingReward || !ui.selectedUnitId) return;
      const nextGame = promoteUnit(game, ui.selectedUnitId);
      if (nextGame === game) return;
      set({
        game: nextGame,
        ui: computeUIState(
          nextGame,
          ui.selectedUnitId,
          null,
          null,
          ui.hoveredTileKey,
          false,
          ui.isNewGameModalOpen,
          ui.isTechTreeOpen,
        ),
      });
    },

    disbandSelectedUnit: () => {
      const { game, ui } = get();
      if (ui.isAiThinking || game.winnerId || ui.pendingReward || !ui.selectedUnitId) return;
      const nextGame = disbandUnit(game, ui.selectedUnitId);
      if (nextGame === game) return;
      set({
        game: nextGame,
        ui: computeUIState(
          nextGame,
          null,
          null,
          null,
          ui.hoveredTileKey,
          false,
          ui.isNewGameModalOpen,
          ui.isTechTreeOpen,
        ),
      });
    },

    mindBendHealSelectedUnit: () => {
      const { game, ui } = get();
      if (ui.isAiThinking || game.winnerId || ui.pendingReward || !ui.selectedUnitId) return;
      const nextGame = mindBendHealAllies(game, ui.selectedUnitId);
      if (nextGame === game) return;
      set({
        game: nextGame,
        ui: computeUIState(
          nextGame,
          null,
          null,
          null,
          ui.hoveredTileKey,
          false,
          ui.isNewGameModalOpen,
          ui.isTechTreeOpen,
        ),
      });
    },

    upgradeSelectedShip: (targetShip) => {
      const { game, ui } = get();
      if (ui.isAiThinking || game.winnerId || ui.pendingReward || !ui.selectedUnitId) return;
      const nextGame = upgradeShip(game, ui.selectedUnitId, targetShip);
      if (nextGame === game) return;
      set({
        game: nextGame,
        ui: computeUIState(
          nextGame,
          ui.selectedUnitId,
          null,
          null,
          ui.hoveredTileKey,
          false,
          ui.isNewGameModalOpen,
          ui.isTechTreeOpen,
        ),
      });
    },

    harvestSelectedTile: () => {
      const { game, ui } = get();
      if (ui.isAiThinking || game.winnerId || ui.pendingReward || !ui.selectedTileKey) return;
      const { x, z } = parseTileKey(ui.selectedTileKey);
      const nextGame = harvestResource(game, x, z);
      if (nextGame === game) return;
      set({
        game: nextGame,
        ui: computeUIState(
          nextGame,
          null,
          null,
          null,
          ui.hoveredTileKey,
          false,
          ui.isNewGameModalOpen,
          ui.isTechTreeOpen,
        ),
      });
    },

    performTileAction: (actionId) => {
      const { game, ui } = get();
      if (ui.isAiThinking || game.winnerId || ui.pendingReward || !ui.selectedTileKey) return;
      const { x, z } = parseTileKey(ui.selectedTileKey);
      const nextGame = applyTileAction(game, x, z, actionId);
      if (nextGame === game) return;
      set({
        game: nextGame,
        ui: computeUIState(
          nextGame,
          null,
          null,
          null,
          ui.hoveredTileKey,
          false,
          ui.isNewGameModalOpen,
          ui.isTechTreeOpen,
        ),
      });
    },

    quickSave: () => {
      try {
        const json = serializeGameState(get().game);
        window.localStorage.setItem(QUICK_SAVE_KEY, json);
        set({ ui: { ...get().ui, hasQuickSave: true } });
        return true;
      } catch {
        return false;
      }
    },

    quickLoad: () => {
      try {
        const json = window.localStorage.getItem(QUICK_SAVE_KEY);
        if (!json) return { ok: false, error: 'No quick save found.' };
        return get().importSaveJson(json);
      } catch {
        return { ok: false, error: 'Unable to access browser storage.' };
      }
    },

    exportSaveJson: () => serializeGameState(get().game),

    importSaveJson: (json) => {
      const result = deserializeGameState(json);
      if (!result.ok) return { ok: false, error: result.error };
      aiSessionToken += 1;
      set({
        game: result.state,
        ui: computeUIState(result.state, null, null, null, null, false, false, false),
      });
      return { ok: true };
    },

    endTurn: () => {
      const { game, ui } = get();
      if (ui.isAiThinking || game.winnerId || ui.pendingReward) return;
      const nextGame = resolveEndTurn(game);
      const nextActiveIsAi = Boolean(
        !nextGame.winnerId && nextGame.players[nextGame.activePlayerId]?.isAI,
      );

      set({
        game: nextGame,
        ui: computeUIState(
          nextGame,
          null,
          null,
          null,
          ui.hoveredTileKey,
          nextActiveIsAi,
          ui.isNewGameModalOpen,
          false,
        ),
      });

      if (nextActiveIsAi) {
        aiSessionToken += 1;
        const token = aiSessionToken;
        window.setTimeout(() => scheduleAiStep(token, 50), 180);
      }
    },

    setHoveredTile: (key) => {
      const { game, ui } = get();
      if (ui.hoveredTileKey === key) return;
      const combatPreview = computeCombatPreview(
        game,
        ui.selectedUnitId,
        ui.validAttackKeys,
        key,
      );
      set({
        ui: {
          ...ui,
          hoveredTileKey: key,
          combatPreview,
        },
      });
    },

    clearSelection: () => {
      const { game, ui } = get();
      set({
        ui: computeUIState(
          game,
          null,
          null,
          null,
          ui.hoveredTileKey,
          ui.isAiThinking,
          ui.isNewGameModalOpen,
          ui.isTechTreeOpen,
        ),
      });
    },
  };
});
