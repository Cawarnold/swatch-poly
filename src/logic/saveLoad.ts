import { UNIT_STATS } from '../config/constants';
import type { GameState } from '../types/game';

export type DeserializeResult =
  | { ok: true; state: GameState }
  | { ok: false; error: string };

export function serializeGameState(state: GameState): string {
  return JSON.stringify(state, null, 2);
}

export function deserializeGameState(json: string): DeserializeResult {
  try {
    const raw: unknown = JSON.parse(json);
    if (!raw || typeof raw !== 'object') {
      return { ok: false, error: 'Save file is not a valid JSON object.' };
    }
    const obj = raw as Record<string, unknown>;
    if (
      typeof obj.seed !== 'number' ||
      typeof obj.mapSize !== 'number' ||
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

    const candidate = obj as unknown as GameState;
    if (!candidate.players[candidate.activePlayerId]) {
      return { ok: false, error: 'Active player missing from save file.' };
    }

    // Backfill optional M4 fields gracefully for older saves
    const normalizedPlayers = { ...candidate.players };
    for (const [id, player] of Object.entries(normalizedPlayers)) {
      normalizedPlayers[id] = {
        ...player,
        unlockedTechs: player.unlockedTechs ?? {},
      };
    }

    const normalizedUnits = { ...candidate.units };
    for (const [id, unit] of Object.entries(normalizedUnits)) {
      const fallbackCity = Object.values(candidate.cities).find(
        (c) => c.ownerId === unit.ownerId,
      );
      normalizedUnits[id] = {
        ...unit,
        homeCityId: unit.homeCityId ?? fallbackCity?.id ?? 'city-1',
        range: unit.range ?? UNIT_STATS[unit.type]?.range ?? 1,
      };
    }

    const normalized: GameState = {
      ...candidate,
      mode: candidate.mode ?? 'vs-ai',
      winnerId: candidate.winnerId ?? null,
      players: normalizedPlayers,
      units: normalizedUnits,
    };

    return { ok: true, state: normalized };
  } catch {
    return { ok: false, error: 'Could not parse JSON save data.' };
  }
}
