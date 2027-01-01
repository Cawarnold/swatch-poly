import {
  IMPROVEMENT_LABELS,
  MONUMENT_DEFS,
  RESOURCE_INFO,
  SHIP_STATS,
  TECH_TREE,
  TERRAIN_PASSABLE,
  UNIT_STATS,
} from '../config/constants';
import type { GameState, Player, PlayerStats } from '../types/game';

export const CURRENT_SAVE_SCHEMA_VERSION = 2;

export type DeserializeResult =
  | { ok: true; state: GameState }
  | { ok: false; error: string };

const VALID_TERRAINS = new Set(Object.keys(TERRAIN_PASSABLE));
const VALID_RESOURCES = new Set(Object.keys(RESOURCE_INFO));
const VALID_IMPROVEMENTS = new Set(Object.keys(IMPROVEMENT_LABELS));
const VALID_MONUMENTS = new Set(Object.keys(MONUMENT_DEFS));
const VALID_UNITS = new Set(Object.keys(UNIT_STATS));
const VALID_SHIPS = new Set(Object.keys(SHIP_STATS));
const VALID_TECHS = new Set(Object.keys(TECH_TREE));

const DEFAULT_PLAYER_STATS: PlayerStats = {
  kills: 0,
  peacefulTurns: 0,
  attackedThisTurn: false,
  roadsBuilt: 0,
};

export function serializeGameState(state: GameState): string {
  return JSON.stringify(
    {
      schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      ...state,
    },
    null,
    2,
  );
}

export function deserializeGameState(json: string): DeserializeResult {
  try {
    const raw: unknown = JSON.parse(json);
    if (!raw || typeof raw !== 'object') {
      return { ok: false, error: 'Save file is not a valid JSON object.' };
    }
    const obj = raw as Record<string, unknown>;

    // Validate schemaVersion when present (absent = legacy v1 save)
    const schemaVersion = obj.schemaVersion === undefined ? 1 : obj.schemaVersion;
    if (
      typeof schemaVersion !== 'number' ||
      !Number.isInteger(schemaVersion) ||
      schemaVersion < 1
    ) {
      return { ok: false, error: 'Invalid save schemaVersion.' };
    }
    if (schemaVersion > CURRENT_SAVE_SCHEMA_VERSION) {
      return {
        ok: false,
        error: `Save file requires a newer SwatchPoly version (schema v${schemaVersion}).`,
      };
    }

    if (
      typeof obj.seed !== 'number' ||
      typeof obj.mapSize !== 'number' ||
      obj.mapSize < 5 ||
      obj.mapSize > 40 ||
      typeof obj.turn !== 'number' ||
      typeof obj.activePlayerId !== 'string' ||
      !Array.isArray(obj.playerOrder) ||
      !obj.players ||
      typeof obj.players !== 'object' ||
      !obj.tiles ||
      typeof obj.tiles !== 'object' ||
      !obj.units ||
      typeof obj.units !== 'object' ||
      !obj.cities ||
      typeof obj.cities !== 'object'
    ) {
      return { ok: false, error: 'Save file is missing required SwatchPoly fields.' };
    }

    const { schemaVersion: _discarded, ...restState } = obj;
    const candidate = restState as unknown as GameState;
    if (!candidate.players[candidate.activePlayerId]) {
      return { ok: false, error: 'Active player missing from save file.' };
    }

    // Migrate & validate players (v1 -> v2)
    const normalizedPlayers = { ...candidate.players };
    for (const [id, player] of Object.entries(normalizedPlayers)) {
      const rawTechs = { ...(player.unlockedTechs ?? {}) } as Record<string, true>;
      if (rawTechs.shields) {
        rawTechs.strategy = true;
        delete rawTechs.shields;
      }
      const cleanTechs: Partial<Record<keyof typeof TECH_TREE, true>> = {};
      for (const techKey of Object.keys(rawTechs)) {
        if (VALID_TECHS.has(techKey)) {
          cleanTechs[techKey as keyof typeof TECH_TREE] = true;
        }
      }

      const rawStats = player.stats;
      const nextPlayer: Player = {
        ...player,
        unlockedTechs: cleanTechs,
      };
      if (rawStats) {
        nextPlayer.stats = {
          kills: typeof rawStats.kills === 'number' ? rawStats.kills : DEFAULT_PLAYER_STATS.kills,
          peacefulTurns:
            typeof rawStats.peacefulTurns === 'number'
              ? rawStats.peacefulTurns
              : DEFAULT_PLAYER_STATS.peacefulTurns,
          attackedThisTurn: Boolean(rawStats.attackedThisTurn),
          roadsBuilt:
            typeof rawStats.roadsBuilt === 'number'
              ? rawStats.roadsBuilt
              : DEFAULT_PLAYER_STATS.roadsBuilt,
        };
      }
      if (player.unlockedMonuments) {
        const unlockedMonuments: Player['unlockedMonuments'] = {};
        for (const key of Object.keys(player.unlockedMonuments)) {
          if (VALID_MONUMENTS.has(key)) {
            unlockedMonuments[key as keyof typeof MONUMENT_DEFS] = true;
          }
        }
        nextPlayer.unlockedMonuments = unlockedMonuments;
      }
      if (player.placedMonuments) {
        const placedMonuments: Player['placedMonuments'] = {};
        for (const key of Object.keys(player.placedMonuments)) {
          if (VALID_MONUMENTS.has(key)) {
            placedMonuments[key as keyof typeof MONUMENT_DEFS] = true;
          }
        }
        nextPlayer.placedMonuments = placedMonuments;
      }

      normalizedPlayers[id] = nextPlayer;
    }

    // Validate & migrate tiles
    const normalizedTiles = { ...candidate.tiles };
    for (const [key, tile] of Object.entries(normalizedTiles)) {
      if (!tile || !VALID_TERRAINS.has(tile.terrain)) {
        return { ok: false, error: `Save file contains invalid terrain at tile ${key}.` };
      }
      if (tile.resource && !VALID_RESOURCES.has(tile.resource)) {
        return { ok: false, error: `Save file contains invalid resource "${tile.resource}" at tile ${key}.` };
      }
      if (tile.improvement && !VALID_IMPROVEMENTS.has(tile.improvement)) {
        return { ok: false, error: `Save file contains invalid improvement "${tile.improvement}" at tile ${key}.` };
      }
      if (tile.monument && !VALID_MONUMENTS.has(tile.monument)) {
        return { ok: false, error: `Save file contains invalid monument "${tile.monument}" at tile ${key}.` };
      }

      const legacyTile = tile as typeof tile & { hasMine?: boolean };
      if (legacyTile.hasMine && !tile.improvement) {
        const { hasMine: _unused, ...rest } = legacyTile;
        normalizedTiles[key] = { ...rest, improvement: 'mine' };
      }
    }

    // Validate & migrate cities
    const normalizedCities = { ...candidate.cities };
    for (const [id, city] of Object.entries(normalizedCities)) {
      normalizedCities[id] = {
        ...city,
        hasWorkshop: city.hasWorkshop ?? false,
        hasWall: city.hasWall ?? false,
        borderRadius: city.borderRadius === 2 ? 2 : 1,
        parks: city.parks ?? 0,
        ...(city.originalOwnerId !== undefined
          ? { originalOwnerId: city.originalOwnerId }
          : {}),
        ...(typeof city.networkPop === 'number' && city.networkPop > 0
          ? { networkPop: city.networkPop }
          : {}),
        ...(city.isRioting !== undefined ? { isRioting: Boolean(city.isRioting) } : {}),
        pendingRewards: Array.isArray(city.pendingRewards) ? city.pendingRewards : [],
      };
    }

    // Validate & migrate units
    const normalizedUnits = { ...candidate.units };
    for (const [id, unit] of Object.entries(normalizedUnits)) {
      if (!unit || !VALID_UNITS.has(unit.type)) {
        return { ok: false, error: `Save file contains invalid unit type "${unit?.type}".` };
      }
      if (unit.shipType && !VALID_SHIPS.has(unit.shipType)) {
        return { ok: false, error: `Save file contains invalid ship type "${unit.shipType}".` };
      }

      const fallbackCity = Object.values(normalizedCities).find(
        (c) => c.ownerId === unit.ownerId,
      );
      normalizedUnits[id] = {
        ...unit,
        homeCityId: unit.homeCityId ?? fallbackCity?.id ?? 'city-1',
        range: unit.range ?? UNIT_STATS[unit.type]?.range ?? 1,
        kills: unit.kills ?? 0,
        isVeteran: unit.isVeteran ?? false,
        ...(unit.isHidden ? { isHidden: true } : {}),
        ...(unit.hasEscaped !== undefined ? { hasEscaped: Boolean(unit.hasEscaped) } : {}),
      };
    }

    const normalized: GameState = {
      ...candidate,
      mode: candidate.mode === 'hotseat' ? 'hotseat' : 'vs-ai',
      winnerId: candidate.winnerId ?? null,
      players: normalizedPlayers,
      tiles: normalizedTiles,
      cities: normalizedCities,
      units: normalizedUnits,
    };

    return { ok: true, state: normalized };
  } catch {
    return { ok: false, error: 'Could not parse JSON save data.' };
  }
}
