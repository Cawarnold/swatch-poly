import { TECH_IDS, UNIT_TYPES, UPGRADEABLE_SHIP_TYPES } from '../config/constants';
import {
  canCaptureAtUnit,
  canHarvestResource,
  getPopulationForNextLevel,
  getRewardOptionsForLevel,
  type CaptureCheckResult,
  type HarvestCheckResult,
} from '../logic/cities';
import {
  canDisbandUnit,
  canMindBendHeal,
  canPromoteUnit,
  canRecoverUnit,
  getDefenseBonus,
  getValidAttackTargets,
  previewCombat,
  type CombatPreview,
  type DisbandCheckResult,
  type RecoverCheckResult,
} from '../logic/combat';
import { parseTileKey, tileKey } from '../logic/coords';
import { canTrainUnit, type TrainCheckResult } from '../logic/economy';
import { getAvailableTileActions, type TileActionOption } from '../logic/improvements';
import { getValidMoveTiles } from '../logic/movement';
import {
  canUpgradeShip,
  getEffectiveUnitStats,
  type EffectiveUnitStats,
  type ShipUpgradeCheckResult,
} from '../logic/naval';
import {
  getCityIncome,
  getCityUnitCapacity,
  getCityUnitCount,
  getPlayerIncome,
  getUnitAt,
  isResourceVisibleToPlayer,
} from '../logic/queries';
import { canResearchTech, type TechCheckResult } from '../logic/tech';
import type {
  CityRewardType,
  GameState,
  ResourceType,
  TechId,
  TerrainType,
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
  viewingPlayerId: string;
  viewingPlayerIncome: number;
  validMoveKeys: TileKey[];
  validAttackKeys: TileKey[];
  selectedCityIncome: number;
  selectedCityNextLevelPop: number;
  selectedCityUnitCount: number;
  selectedCityUnitCapacity: number;
  trainChecks: Record<TrainableUnitType, TrainCheckResult>;
  canCapture: CaptureCheckResult;
  canHarvest: HarvestCheckResult;
  selectedTileVisibleResource?: ResourceType;
  tileActions: TileActionOption[];
  canRecover: RecoverCheckResult;
  canPromote: boolean;
  canDisband: DisbandCheckResult;
  canMindBendHeal: boolean;
  selectedUnitDefenseBonus: number;
  selectedUnitEffectiveStats: EffectiveUnitStats | null;
  shipUpgradeChecks: Record<UpgradeableShipType, ShipUpgradeCheckResult>;
  pendingReward: PendingCityReward | null;
  isAiThinking: boolean;
  isNewGameModalOpen: boolean;
  isTechTreeOpen: boolean;
  hasQuickSave: boolean;
}

export interface UIBuildOptions {
  selectedUnitId?: string | null;
  selectedCityId?: string | null;
  selectedTileKey?: TileKey | null;
  isAiThinking?: boolean;
  isNewGameModalOpen?: boolean;
  isTechTreeOpen?: boolean;
  hasQuickSave?: boolean;
}

export interface BorderEdges {
  n: boolean;
  s: boolean;
  e: boolean;
  w: boolean;
}

export interface CityRenderMeta {
  tileKeyStr: TileKey;
  nextLevelPop: number;
  unitCount: number;
  unitCapacity: number;
}

export interface UnitRenderMeta {
  tileKeyStr: TileKey;
  isOnCity: boolean;
  terrain: TerrainType | undefined;
  hasDefenseBonus: boolean;
}

export interface BoardProjection {
  cityCoordSet: Set<TileKey>;
  territoryColorByKey: Map<TileKey, string>;
  borderEdgesByKey: Map<TileKey, BorderEdges>;
  visibleResourceByKey: Map<TileKey, ResourceType>;
  cityMetaById: Map<string, CityRenderMeta>;
  unitMetaById: Map<string, UnitRenderMeta>;
}

const EMPTY_TRAIN_CHECKS = Object.fromEntries(
  UNIT_TYPES.map((type) => [type, { ok: false, reason: 'No city selected' }]),
) as Record<TrainableUnitType, TrainCheckResult>;

const EMPTY_SHIP_UPGRADE_CHECKS = Object.fromEntries(
  UPGRADEABLE_SHIP_TYPES.map((type) => [
    type,
    { ok: false, cost: 0, reason: 'No unit selected' },
  ]),
) as Record<UpgradeableShipType, ShipUpgradeCheckResult>;

export function getViewingPlayerId(game: GameState): string {
  return game.mode === 'vs-ai' ? 'p1' : game.activePlayerId;
}

export function computeCombatPreview(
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

export function findPendingHumanReward(game: GameState): PendingCityReward | null {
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

export function selectTechChecks(
  game: GameState,
  viewingPlayerId: string,
): Record<TechId, TechCheckResult> {
  const techChecks = {} as Record<TechId, TechCheckResult>;
  for (const techId of TECH_IDS) {
    techChecks[techId] = canResearchTech(game, viewingPlayerId, techId);
  }
  return techChecks;
}

export function selectBoardProjection(
  game: GameState,
  viewingPlayerId: string,
): BoardProjection {
  const cityCoordSet = new Set<TileKey>();
  const cityMetaById = new Map<string, CityRenderMeta>();
  for (const city of Object.values(game.cities)) {
    const key = tileKey(city.x, city.z);
    cityCoordSet.add(key);
    cityMetaById.set(city.id, {
      tileKeyStr: key,
      nextLevelPop: getPopulationForNextLevel(city.level),
      unitCount: getCityUnitCount(game, city.id),
      unitCapacity: getCityUnitCapacity(city),
    });
  }

  const territoryOwnerByKey = new Map<TileKey, string>();
  const territoryColorByKey = new Map<TileKey, string>();
  const visibleResourceByKey = new Map<TileKey, ResourceType>();

  for (const [key, tile] of Object.entries(game.tiles)) {
    if (tile.territoryCityId) {
      const city = game.cities[tile.territoryCityId];
      if (city) {
        territoryOwnerByKey.set(key, city.ownerId);
        const ownerColor = game.players[city.ownerId]?.color;
        if (ownerColor) territoryColorByKey.set(key, ownerColor);
      }
    }
    if (tile.resource && isResourceVisibleToPlayer(game, viewingPlayerId, tile.resource)) {
      visibleResourceByKey.set(key, tile.resource);
    }
  }

  const borderEdgesByKey = new Map<TileKey, BorderEdges>();
  for (const [key, ownerId] of territoryOwnerByKey.entries()) {
    const tile = game.tiles[key];
    if (!tile) continue;
    borderEdgesByKey.set(key, {
      n: territoryOwnerByKey.get(tileKey(tile.x, tile.z - 1)) !== ownerId,
      s: territoryOwnerByKey.get(tileKey(tile.x, tile.z + 1)) !== ownerId,
      w: territoryOwnerByKey.get(tileKey(tile.x - 1, tile.z)) !== ownerId,
      e: territoryOwnerByKey.get(tileKey(tile.x + 1, tile.z)) !== ownerId,
    });
  }

  const unitMetaById = new Map<string, UnitRenderMeta>();
  for (const unit of Object.values(game.units)) {
    const key = tileKey(unit.x, unit.z);
    const tile = game.tiles[key];
    unitMetaById.set(unit.id, {
      tileKeyStr: key,
      isOnCity: cityCoordSet.has(key),
      terrain: tile?.terrain,
      hasDefenseBonus: getDefenseBonus(game, unit) > 1,
    });
  }

  return {
    cityCoordSet,
    territoryColorByKey,
    borderEdgesByKey,
    visibleResourceByKey,
    cityMetaById,
    unitMetaById,
  };
}

export function buildUIState(
  game: GameState,
  prev: UIState | null,
  overrides: UIBuildOptions = {},
): UIState {
  const selectedUnitId =
    overrides.selectedUnitId !== undefined
      ? overrides.selectedUnitId
      : (prev?.selectedUnitId ?? null);
  const selectedCityId =
    overrides.selectedCityId !== undefined
      ? overrides.selectedCityId
      : (prev?.selectedCityId ?? null);
  const selectedTileKey =
    overrides.selectedTileKey !== undefined
      ? overrides.selectedTileKey
      : (prev?.selectedTileKey ?? null);
  const isAiThinking = overrides.isAiThinking ?? prev?.isAiThinking ?? false;
  const isNewGameModalOpen =
    overrides.isNewGameModalOpen ?? prev?.isNewGameModalOpen ?? false;
  const isTechTreeOpen = overrides.isTechTreeOpen ?? prev?.isTechTreeOpen ?? false;
  const hasQuickSave = overrides.hasQuickSave ?? prev?.hasQuickSave ?? false;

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

  let trainChecks = EMPTY_TRAIN_CHECKS;
  if (selectedCityId) {
    trainChecks = {} as Record<TrainableUnitType, TrainCheckResult>;
    for (const unitType of UNIT_TYPES) {
      trainChecks[unitType] = canTrainUnit(game, selectedCityId, unitType);
    }
  }

  const selectedUnit = selectedUnitId ? game.units[selectedUnitId] : undefined;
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
  const selectedUnitDefenseBonus = selectedUnit
    ? getDefenseBonus(game, selectedUnit)
    : 1.0;
  const selectedUnitEffectiveStats = selectedUnit
    ? getEffectiveUnitStats(selectedUnit)
    : null;

  let shipUpgradeChecks = EMPTY_SHIP_UPGRADE_CHECKS;
  if (selectedUnitId && selectedUnit?.shipType === 'raft') {
    shipUpgradeChecks = {} as Record<UpgradeableShipType, ShipUpgradeCheckResult>;
    for (const shipType of UPGRADEABLE_SHIP_TYPES) {
      shipUpgradeChecks[shipType] = canUpgradeShip(game, selectedUnitId, shipType);
    }
  }

  let canHarvest: HarvestCheckResult = { ok: false };
  let tileActions: TileActionOption[] = [];
  let selectedTileVisibleResource: ResourceType | undefined;
  if (selectedTileKey) {
    const { x, z } = parseTileKey(selectedTileKey);
    const tile = game.tiles[selectedTileKey];
    if (tile?.resource && isResourceVisibleToPlayer(game, viewingPlayerId, tile.resource)) {
      selectedTileVisibleResource = tile.resource;
    }
    canHarvest = canHarvestResource(game, x, z);
    tileActions = getAvailableTileActions(game, x, z);
  }

  return {
    selectedUnitId,
    selectedCityId,
    selectedTileKey,
    viewingPlayerId,
    viewingPlayerIncome,
    validMoveKeys,
    validAttackKeys,
    selectedCityIncome,
    selectedCityNextLevelPop,
    selectedCityUnitCount,
    selectedCityUnitCapacity,
    trainChecks,
    canCapture,
    canHarvest,
    selectedTileVisibleResource,
    tileActions,
    canRecover,
    canPromote,
    canDisband,
    canMindBendHeal: mindBendHeal,
    selectedUnitDefenseBonus,
    selectedUnitEffectiveStats,
    shipUpgradeChecks,
    pendingReward: findPendingHumanReward(game),
    isAiThinking,
    isNewGameModalOpen,
    isTechTreeOpen,
    hasQuickSave,
  };
}

