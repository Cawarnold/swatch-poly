import type { MonumentId, TechId } from '../types/game';

export const MONUMENT_POP_GAIN = 3;

export interface MonumentDefinition {
  id: MonumentId;
  name: string;
  taskName: string;
  requiredTech?: TechId;
  goalLabel: string;
  target: number;
}

export const MONUMENT_IDS: readonly MonumentId[] = [
  'gate_of_power',
  'eye_of_god',
  'altar_of_peace',
  'grand_bazaar',
  'emperors_tomb',
  'tower_of_wisdom',
] as const;

export const MONUMENT_DEFS: Record<MonumentId, MonumentDefinition> = {
  gate_of_power: {
    id: 'gate_of_power',
    name: 'Gate of Power',
    taskName: 'Killer',
    goalLabel: 'Defeat 5 enemy units in combat',
    target: 5,
  },
  eye_of_god: {
    id: 'eye_of_god',
    name: 'Eye of God',
    taskName: 'Explorer',
    goalLabel: 'Explore every tile on the map',
    target: 100, // percentage
  },
  altar_of_peace: {
    id: 'altar_of_peace',
    name: 'Altar of Peace',
    taskName: 'Pacifist',
    requiredTech: 'meditation',
    goalLabel: 'Avoid attacking for 5 consecutive turns',
    target: 5,
  },
  grand_bazaar: {
    id: 'grand_bazaar',
    name: 'Grand Bazaar',
    taskName: 'Network',
    requiredTech: 'roads',
    goalLabel: 'Build 5 Roads or connect 2 cities by Road/Port',
    target: 5,
  },
  emperors_tomb: {
    id: 'emperors_tomb',
    name: "Emperor's Tomb",
    taskName: 'Wealth',
    requiredTech: 'trade',
    goalLabel: 'Accumulate 50 ★ in your treasury',
    target: 50,
  },
  tower_of_wisdom: {
    id: 'tower_of_wisdom',
    name: 'Tower of Wisdom',
    taskName: 'Genius',
    requiredTech: 'philosophy',
    goalLabel: 'Research 10 technologies',
    target: 10,
  },
};
