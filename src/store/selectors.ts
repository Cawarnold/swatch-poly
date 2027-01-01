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
  previewInfiltrate,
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
  getCityAt,
  getCityIncome,
  getCityUnitCapacity,
  getCityUnitCount,
  getPlayerIncome,
  getUnitAt,
  isResourceVisibleToPlayer,
  isUnitVisibleToPlayer,
} from '../logic/queries';
import { canResearchTech, type TechCheckResult } from '../logic/tech';
import {
  getConnectedCityIds,
  getConnectedPortRoutes,
  getPlayerCapital,
  getReadyMonuments,
  getTaskProgress,
  type PortSeaRoute,
  type TaskProgressItem,
} from '../logic/tasks';

export type { PortSeaRoute };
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

export type UnitReadiness = 'idle' | 'ready' | 'action-ready' | 'done';

export interface SelectedTileInfo {
  territoryCityName?: string;
  territoryOwnerName?: string;
  isOwnTerritory: boolean;
  occupyingEnemyUnit?: {
    label: string;
    ownerName: string;
    ownerColor: string;
    hp: number;
    maxHp: number;
    attack: number;
    defense: number;
  };
  occupyingEnemyCity?: {
    name: string;
    ownerName: string;
    ownerColor: string;
    level: number;
    hasWall: boolean;
    isRioting: boolean;
  };
}

export interface UIState {
  selectedUnitId: string | null;
  selectedCityId: string | null;
  selectedTileKey: TileKey | null;
  viewingPlayerId: string;
  viewingPlayerIncome: number;
  hasAffordableTech: boolean;
  readyMonumentCount: number;
  readyUnitCount: number;
  validMoveKeys: TileKey[];
  validAttackKeys: TileKey[];
  selectedCityIncome: number;
  selectedCityNextLevelPop: number;
  selectedCityUnitCount: number;
  selectedCityUnitCapacity: number;
  selectedCityConnected: boolean;
  trainChecks: Record<TrainableUnitType, TrainCheckResult>;
  canCapture: CaptureCheckResult;
  canHarvest: HarvestCheckResult;
  selectedTileVisibleResource?: ResourceType;
  selectedTileInfo: SelectedTileInfo | null;
  tileActions: TileActionOption[];
  canRecover: RecoverCheckResult;
  canPromote: boolean;
  canDisband: DisbandCheckResult;
  canMindBendHeal: boolean;
  selectedUnitDefenseBonus: number;
  selectedUnitEffectiveStats: EffectiveUnitStats | null;
  selectedUnitTileHarvest: HarvestCheckResult;
  selectedUnitTileActionCount: number;
  shipUpgradeChecks: Record<UpgradeableShipType, ShipUpgradeCheckResult>;
  pendingReward: PendingCityReward | null;
  isAiThinking: boolean;
  isNewGameModalOpen: boolean;
  isTechTreeOpen: boolean;
  isTasksModalOpen: boolean;
  hasQuickSave: boolean;
}

export interface UIBuildOptions {
  selectedUnitId?: string | null;
  selectedCityId?: string | null;
  selectedTileKey?: TileKey | null;
  isAiThinking?: boolean;
  isNewGameModalOpen?: boolean;
  isTechTreeOpen?: boolean;
  isTasksModalOpen?: boolean;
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
  isConnected: boolean;
}

export interface UnitRenderMeta {
  tileKeyStr: TileKey;
  isOnCity: boolean;
  terrain: TerrainType | undefined;
  hasDefenseBonus: boolean;
  canCapture: boolean;
  readiness: UnitReadiness;
}

export interface BoardProjection {
  cityCoordSet: Set<TileKey>;
  territoryColorByKey: Map<TileKey, string>;
  borderEdgesByKey: Map<TileKey, BorderEdges>;
  visibleResourceByKey: Map<TileKey, ResourceType>;
  actionableTileKeys: Set<TileKey>;
  cityMetaById: Map<string, CityRenderMeta>;
  unitMetaById: Map<string, UnitRenderMeta>;
  connectedPortRoutes: PortSeaRoute[];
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
  const attacker = game.units[selectedUnitId];
  if (attacker && getEffectiveUnitStats(attacker).infiltrate) {
    return previewInfiltrate(game, selectedUnitId, x, z);
  }
  const defender = getUnitAt(game, x, z);
  if (!defender) return null;
  return previewCombat(game, selectedUnitId, defender.id);
}

export function findPendingHumanReward(game: GameState): PendingCityReward | null {
  if (game.winnerId) return null;
  const activePlayer = game.players[game.activePlayerId];
  if (!activePlayer || activePlayer.isAI) return null;

  // Always offer the Capital's pending reward before connected villages
  const capital = getPlayerCapital(game, game.activePlayerId);
  if (capital && capital.pendingRewards.length > 0) {
    const reachedLevel = capital.pendingRewards[0];
    return {
      cityId: capital.id,
      cityName: capital.name,
      reachedLevel,
      options: getRewardOptionsForLevel(reachedLevel),
    };
  }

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

export function getUnitReadiness(game: GameState, unitId: string): UnitReadiness {
  if (game.winnerId) return 'idle';
  const unit = game.units[unitId];
  if (!unit || unit.ownerId !== game.activePlayerId) return 'idle';
  if (game.players[unit.ownerId]?.isAI) return 'idle';

  const hasAttackTargets = getValidAttackTargets(game, unitId).length > 0;
  const hasSpecial =
    canCaptureAtUnit(game, unitId).ok ||
    canPromoteUnit(game, unitId) ||
    canMindBendHeal(game, unitId);

  if (!unit.hasMoved) {
    const canMove = getValidMoveTiles(game, unitId).length > 0;
    // Rider that attacked and still has its Escape move glows action-ready
    if (unit.hasAttacked) {
      return canMove || hasSpecial ? 'action-ready' : 'done';
    }
    const canRecover = canRecoverUnit(game, unitId).ok;
    return canMove || hasAttackTargets || hasSpecial || canRecover ? 'ready' : 'done';
  }

  return hasAttackTargets || hasSpecial ? 'action-ready' : 'done';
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

export function selectTaskProgress(
  game: GameState,
  viewingPlayerId: string,
): TaskProgressItem[] {
  return getTaskProgress(game, viewingPlayerId);
}

export function selectBoardProjection(
  game: GameState,
  viewingPlayerId: string,
): BoardProjection {
  const connectedByOwner = new Map<string, Set<string>>();
  for (const pid of game.playerOrder) {
    const ids = getConnectedCityIds(game, pid);
    connectedByOwner.set(pid, ids.size >= 2 ? ids : new Set());
  }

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
      isConnected: Boolean(connectedByOwner.get(city.ownerId)?.has(city.id)),
    });
  }

  const territoryOwnerByKey = new Map<TileKey, string>();
  const territoryColorByKey = new Map<TileKey, string>();
  const visibleResourceByKey = new Map<TileKey, ResourceType>();
  const actionableTileKeys = new Set<TileKey>();

  const canHighlightActions =
    !game.winnerId &&
    game.activePlayerId === viewingPlayerId &&
    !game.players[viewingPlayerId]?.isAI;
  const explored = game.players[viewingPlayerId]?.exploredTiles ?? {};
  const HIGHLIGHTABLE_BUILD_ACTIONS = new Set([
    'lumber_hut',
    'port',
    'sawmill',
    'windmill',
    'forge',
    'market',
  ]);

  for (const [key, tile] of Object.entries(game.tiles)) {
    let ownerId: string | undefined;
    if (tile.territoryCityId) {
      const city = game.cities[tile.territoryCityId];
      if (city) {
        ownerId = city.ownerId;
        territoryOwnerByKey.set(key, city.ownerId);
        const ownerColor = game.players[city.ownerId]?.color;
        if (ownerColor) territoryColorByKey.set(key, ownerColor);
      }
    }
    if (tile.resource && isResourceVisibleToPlayer(game, viewingPlayerId, tile.resource)) {
      visibleResourceByKey.set(key, tile.resource);
    }

    if (
      canHighlightActions &&
      ownerId === viewingPlayerId &&
      explored[key] &&
      !cityCoordSet.has(key)
    ) {
      const harvestable =
        tile.resource &&
        tile.resource !== 'starfish' &&
        canHarvestResource(game, tile.x, tile.z).ok;
      if (harvestable) {
        actionableTileKeys.add(key);
      } else {
        const actions = getAvailableTileActions(game, tile.x, tile.z);
        if (actions.some((a) => a.ok && HIGHLIGHTABLE_BUILD_ACTIONS.has(a.id))) {
          actionableTileKeys.add(key);
        }
      }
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
    if (!isUnitVisibleToPlayer(unit, viewingPlayerId)) continue;
    const key = tileKey(unit.x, unit.z);
    const tile = game.tiles[key];
    const canCap =
      canHighlightActions &&
      unit.ownerId === game.activePlayerId &&
      canCaptureAtUnit(game, unit.id).ok;
    unitMetaById.set(unit.id, {
      tileKeyStr: key,
      isOnCity: cityCoordSet.has(key),
      terrain: tile?.terrain,
      hasDefenseBonus: getDefenseBonus(game, unit) > 1,
      canCapture: canCap,
      readiness: canHighlightActions ? getUnitReadiness(game, unit.id) : 'idle',
    });
  }

  return {
    cityCoordSet,
    territoryColorByKey,
    borderEdgesByKey,
    visibleResourceByKey,
    actionableTileKeys,
    cityMetaById,
    unitMetaById,
    connectedPortRoutes: getConnectedPortRoutes(game, viewingPlayerId),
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
  const isTasksModalOpen =
    overrides.isTasksModalOpen ?? prev?.isTasksModalOpen ?? false;
  const hasQuickSave = overrides.hasQuickSave ?? prev?.hasQuickSave ?? false;

  const viewingPlayerId = getViewingPlayerId(game);
  const validMoveKeys = selectedUnitId ? getValidMoveTiles(game, selectedUnitId) : [];
  const validAttackKeys = selectedUnitId ? getValidAttackTargets(game, selectedUnitId) : [];
  const viewingPlayerIncome = getPlayerIncome(game, viewingPlayerId);
  const hasAffordableTech =
    !game.winnerId &&
    !isAiThinking &&
    game.activePlayerId === viewingPlayerId &&
    TECH_IDS.some((techId) => canResearchTech(game, viewingPlayerId, techId).ok);
  const readyMonumentCount =
    !game.winnerId && !isAiThinking
      ? getReadyMonuments(game, viewingPlayerId).length
      : 0;

  let readyUnitCount = 0;
  if (!game.winnerId && !isAiThinking && game.activePlayerId === viewingPlayerId) {
    for (const unit of Object.values(game.units)) {
      if (unit.ownerId !== game.activePlayerId) continue;
      const readiness = getUnitReadiness(game, unit.id);
      if (readiness === 'ready' || readiness === 'action-ready') {
        readyUnitCount += 1;
      }
    }
  }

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
  const selectedCityConnected = selectedCity
    ? (() => {
        const connected = getConnectedCityIds(game, selectedCity.ownerId);
        return connected.size >= 2 && connected.has(selectedCity.id);
      })()
    : false;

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
  const selectedUnitTileHarvest: HarvestCheckResult = selectedUnit
    ? canHarvestResource(game, selectedUnit.x, selectedUnit.z)
    : { ok: false };
  const selectedUnitTileActionCount = selectedUnit
    ? getAvailableTileActions(game, selectedUnit.x, selectedUnit.z).filter((a) => a.ok).length
    : 0;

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
  let selectedTileInfo: SelectedTileInfo | null = null;
  if (selectedTileKey) {
    const { x, z } = parseTileKey(selectedTileKey);
    const tile = game.tiles[selectedTileKey];
    if (tile) {
      if (tile.resource && isResourceVisibleToPlayer(game, viewingPlayerId, tile.resource)) {
        selectedTileVisibleResource = tile.resource;
      }
      const territoryCity = tile.territoryCityId
        ? game.cities[tile.territoryCityId]
        : undefined;
      const territoryOwner = territoryCity
        ? game.players[territoryCity.ownerId]
        : undefined;
      const unitOnTile = getUnitAt(game, x, z);
      const enemyUnit =
        unitOnTile &&
        unitOnTile.ownerId !== viewingPlayerId &&
        isUnitVisibleToPlayer(unitOnTile, viewingPlayerId)
          ? unitOnTile
          : undefined;
      const cityOnTile = getCityAt(game, x, z);
      const enemyCity =
        cityOnTile && cityOnTile.ownerId !== viewingPlayerId ? cityOnTile : undefined;

      selectedTileInfo = {
        territoryCityName: territoryCity?.name,
        territoryOwnerName: territoryOwner?.name,
        isOwnTerritory: Boolean(territoryCity && territoryCity.ownerId === viewingPlayerId),
        occupyingEnemyUnit: enemyUnit
          ? (() => {
              const eff = getEffectiveUnitStats(enemyUnit);
              const owner = game.players[enemyUnit.ownerId];
              return {
                label: eff.label,
                ownerName: owner?.name ?? 'Enemy',
                ownerColor: owner?.color ?? '#dc2626',
                hp: enemyUnit.hp,
                maxHp: enemyUnit.maxHp,
                attack: eff.attack,
                defense: eff.defense,
              };
            })()
          : undefined,
        occupyingEnemyCity: enemyCity
          ? {
              name: enemyCity.name,
              ownerName: game.players[enemyCity.ownerId]?.name ?? 'Enemy',
              ownerColor: game.players[enemyCity.ownerId]?.color ?? '#dc2626',
              level: enemyCity.level,
              hasWall: enemyCity.hasWall,
              isRioting: Boolean(enemyCity.isRioting),
            }
          : undefined,
      };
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
    hasAffordableTech,
    readyMonumentCount,
    readyUnitCount,
    validMoveKeys,
    validAttackKeys,
    selectedCityIncome,
    selectedCityNextLevelPop,
    selectedCityUnitCount,
    selectedCityUnitCapacity,
    selectedCityConnected,
    trainChecks,
    canCapture,
    canHarvest,
    selectedTileVisibleResource,
    selectedTileInfo,
    tileActions,
    canRecover,
    canPromote,
    canDisband,
    canMindBendHeal: mindBendHeal,
    selectedUnitDefenseBonus,
    selectedUnitEffectiveStats,
    selectedUnitTileHarvest,
    selectedUnitTileActionCount,
    shipUpgradeChecks,
    pendingReward: findPendingHumanReward(game),
    isAiThinking,
    isNewGameModalOpen,
    isTechTreeOpen,
    isTasksModalOpen,
    hasQuickSave,
  };
}

