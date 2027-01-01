import {
  MONUMENT_DEFS,
  MONUMENT_POP_GAIN,
  PORT_COST,
  TECH_TREE,
} from '../config/constants';
import type {
  GameState,
  ImprovementType,
  MonumentId,
  TechId,
  TerrainType,
  TileActionId,
} from '../types/game';
import { applyPopulationGain } from './cities';
import { getNeighbors8, tileKey } from './coords';
import { getCityAt, getTile, isTileExplored } from './queries';
import {
  evaluateTasksForPlayer,
  getPlayerStats,
  getReadyMonuments,
  syncTradeNetworkPopulations,
} from './tasks';
import { hasTech } from './tech';

export interface TileActionOption {
  id: TileActionId;
  label: string;
  cost: number; // negative cost means Star gain (e.g., Clear Forest = +1 ★)
  effectLabel: string;
  ok: boolean;
  reason?: string;
}

function countAdjacentImprovements(
  state: GameState,
  x: number,
  z: number,
  types: ImprovementType[],
): number {
  let count = 0;
  for (const n of getNeighbors8(x, z, state.mapSize)) {
    const nt = getTile(state, n.x, n.z);
    if (nt?.improvement && types.includes(nt.improvement)) {
      count++;
    }
  }
  return count;
}

function getTempleTechForTerrain(terrain: TerrainType): TechId {
  if (terrain === 'mountain') return 'meditation';
  if (terrain === 'forest') return 'spiritualism';
  if (terrain === 'water' || terrain === 'ocean') return 'aquatism';
  return 'free_spirit';
}

export function getAvailableTileActions(
  state: GameState,
  x: number,
  z: number,
): TileActionOption[] {
  if (state.winnerId) return [];
  const playerId = state.activePlayerId;
  const player = state.players[playerId];
  const tile = getTile(state, x, z);
  if (!player || !tile) return [];
  if (!isTileExplored(state, playerId, x, z)) return [];

  const cityOnTile = getCityAt(state, x, z);
  const territoryCity = tile.territoryCityId
    ? state.cities[tile.territoryCityId]
    : undefined;
  const inOwnedTerritory = Boolean(
    territoryCity && territoryCity.ownerId === playerId,
  );
  const isNeutral = !territoryCity;
  const hasStructure = Boolean(cityOnTile || tile.hasVillage || tile.improvement);
  const actions: TileActionOption[] = [];

  const pushIfUnlocked = (
    id: TileActionId,
    techId: TechId,
    label: string,
    cost: number,
    effectLabel: string,
    extraBlockReason?: string,
  ) => {
    if (!hasTech(state, playerId, techId)) return;
    if (extraBlockReason) {
      actions.push({
        id,
        label,
        cost,
        effectLabel,
        ok: false,
        reason: extraBlockReason,
      });
      return;
    }
    if (cost > 0 && player.stars < cost) {
      actions.push({
        id,
        label,
        cost,
        effectLabel,
        ok: false,
        reason: `Need ${cost} ★`,
      });
      return;
    }
    actions.push({ id, label, cost, effectLabel, ok: true });
  };

  // Roads can be built on owned or neutral land (plains/forest) without a road
  if (
    (inOwnedTerritory || isNeutral) &&
    (tile.terrain === 'plains' || tile.terrain === 'forest') &&
    !tile.hasRoad &&
    !cityOnTile &&
    !tile.hasVillage
  ) {
    pushIfUnlocked('road', 'roads', 'Build Road', 2, 'Half move cost');
  }

  if (!inOwnedTerritory || !territoryCity) {
    return actions;
  }

  // Destroy existing improvement (Chivalry)
  if (tile.improvement && !cityOnTile) {
    pushIfUnlocked('destroy', 'chivalry', 'Destroy', 0, 'Remove improvement');
  }

  // Port on shallow water inside owned territory (Fishing, 7 ★ -> +1 Pop)
  if (tile.terrain === 'water' && !hasStructure) {
    pushIfUnlocked('port', 'fishing', 'Build Port', PORT_COST, '+1 Pop · Embark Rafts');
  }

  // Forest actions
  if (tile.terrain === 'forest' && !hasStructure) {
    pushIfUnlocked('lumber_hut', 'forestry', 'Lumber Hut', 2, '+1 Pop');
    pushIfUnlocked('clear_forest', 'forestry', 'Clear Forest', -1, '+1 ★');
    pushIfUnlocked('burn_forest', 'construction', 'Burn Forest', 5, 'Creates Crops');
  }

  // Empty Plains improvements & actions
  if (tile.terrain === 'plains' && !hasStructure && !tile.resource) {
    const adjHuts = countAdjacentImprovements(state, x, z, ['lumber_hut']);
    pushIfUnlocked(
      'sawmill',
      'mathematics',
      'Sawmill',
      5,
      adjHuts > 0 ? `+${adjHuts} Pop` : '+1 Pop/Lumber Hut',
      adjHuts === 0 ? 'Needs adjacent Lumber Hut' : undefined,
    );

    const adjFarms = countAdjacentImprovements(state, x, z, ['farm']);
    pushIfUnlocked(
      'windmill',
      'construction',
      'Windmill',
      5,
      adjFarms > 0 ? `+${adjFarms} Pop` : '+1 Pop/Farm',
      adjFarms === 0 ? 'Needs adjacent Farm' : undefined,
    );

    const adjMines = countAdjacentImprovements(state, x, z, ['mine']);
    pushIfUnlocked(
      'forge',
      'smithery',
      'Forge',
      5,
      adjMines > 0 ? `+${adjMines * 2} Pop` : '+2 Pop/Mine',
      adjMines === 0 ? 'Needs adjacent Mine' : undefined,
    );

    const adjProd = countAdjacentImprovements(state, x, z, [
      'forge',
      'sawmill',
      'windmill',
      'port',
    ]);
    pushIfUnlocked(
      'market',
      'trade',
      'Market',
      5,
      adjProd > 0 ? `+${adjProd} ★/turn` : '+1 ★/turn per producer',
      adjProd === 0 ? 'Needs adjacent Forge/Sawmill/Windmill/Port' : undefined,
    );

    pushIfUnlocked('grow_forest', 'spiritualism', 'Grow Forest', 5, 'Plant forest');
  }

  // Earned unique Monuments (free, +3 Pop on any empty owned tile except deep ocean)
  if (
    !hasStructure &&
    tile.terrain !== 'ocean' &&
    (tile.terrain !== 'mountain' || hasTech(state, playerId, 'climbing'))
  ) {
    for (const monumentId of getReadyMonuments(state, playerId)) {
      const def = MONUMENT_DEFS[monumentId];
      actions.push({
        id: `monument:${monumentId}`,
        label: `Build ${def.name}`,
        cost: 0,
        effectLabel: `+${MONUMENT_POP_GAIN} Pop (Unique Monument)`,
        ok: true,
      });
    }
  }

  // Temples (on empty owned tiles when matching temple tech is unlocked)
  if (!hasStructure && !tile.resource) {
    const templeTech = getTempleTechForTerrain(tile.terrain);
    if (hasTech(state, playerId, templeTech)) {
      const label =
        tile.terrain === 'mountain'
          ? 'Mountain Temple'
          : tile.terrain === 'forest'
            ? 'Forest Temple'
            : tile.terrain === 'water'
              ? 'Water Temple'
              : 'Temple';
      pushIfUnlocked('temple', templeTech, label, 20, '+1 Pop');
    }
  }

  return actions;
}

export function applyTileAction(
  state: GameState,
  x: number,
  z: number,
  actionId: TileActionId,
): GameState {
  const options = getAvailableTileActions(state, x, z);
  const chosen = options.find((o) => o.id === actionId);
  if (!chosen || !chosen.ok) return state;

  const key = tileKey(x, z);
  const tile = state.tiles[key];
  const playerId = state.activePlayerId;
  const player = state.players[playerId];
  const territoryCity = tile.territoryCityId
    ? state.cities[tile.territoryCityId]
    : undefined;

  let nextTile = { ...tile };
  let popGain = 0;
  let nextStats = getPlayerStats(player);
  let nextPlacedMonuments = player.placedMonuments;

  if (actionId.startsWith('monument:')) {
    const monumentId = actionId.slice('monument:'.length) as MonumentId;
    nextTile.improvement = 'monument';
    nextTile.monument = monumentId;
    nextTile.resource = undefined;
    popGain = MONUMENT_POP_GAIN;
    nextPlacedMonuments = {
      ...(player.placedMonuments ?? {}),
      [monumentId]: true,
    };
  } else {
    switch (actionId) {
      case 'road':
        nextTile.hasRoad = true;
        nextStats = { ...nextStats, roadsBuilt: nextStats.roadsBuilt + 1 };
        break;
      case 'port':
        nextTile.improvement = 'port';
        nextTile.resource = undefined;
        popGain = 1;
        break;
      case 'lumber_hut':
        nextTile.improvement = 'lumber_hut';
        nextTile.resource = undefined;
        popGain = 1;
        break;
      case 'clear_forest':
        nextTile.terrain = 'plains';
        nextTile.resource = undefined;
        break;
      case 'burn_forest':
        nextTile.terrain = 'plains';
        nextTile.resource = 'crop';
        break;
      case 'grow_forest':
        nextTile.terrain = 'forest';
        break;
      case 'sawmill':
        nextTile.improvement = 'sawmill';
        popGain = countAdjacentImprovements(state, x, z, ['lumber_hut']);
        break;
      case 'windmill':
        nextTile.improvement = 'windmill';
        popGain = countAdjacentImprovements(state, x, z, ['farm']);
        break;
      case 'forge':
        nextTile.improvement = 'forge';
        popGain = countAdjacentImprovements(state, x, z, ['mine']) * 2;
        break;
      case 'market':
        nextTile.improvement = 'market';
        break;
      case 'temple':
        nextTile.improvement = 'temple';
        popGain = 1;
        break;
      case 'destroy':
        nextTile.improvement = undefined;
        nextTile.monument = undefined;
        break;
    }
  }

  const nextCities =
    popGain > 0 && territoryCity
      ? {
          ...state.cities,
          [territoryCity.id]: applyPopulationGain(territoryCity, popGain),
        }
      : state.cities;

  const updated: GameState = {
    ...state,
    players: {
      ...state.players,
      [playerId]: {
        ...player,
        stars: player.stars - chosen.cost,
        stats: nextStats,
        placedMonuments: nextPlacedMonuments,
      },
    },
    tiles: {
      ...state.tiles,
      [key]: nextTile,
    },
    cities: nextCities,
  };

  const synced = syncTradeNetworkPopulations(updated);
  return evaluateTasksForPlayer(synced, playerId);
}

export function getTechNameForAction(techId: TechId): string {
  return TECH_TREE[techId].name;
}
