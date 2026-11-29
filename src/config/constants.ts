import type { ResourceType, TerrainType, UnitType } from '../types/game';

export const MAP_SIZE = 11;
export const STARTING_STARS = 5;
export const CAPITAL_BONUS_STARS = 1;
export const VISION_RADIUS = 1;
export const RESOURCE_HARVEST_COST = 2;
export const CITY_DEFENSE_BONUS = 1.5;

export const TERRAIN_PASSABLE: Record<TerrainType, boolean> = {
  water: false,
  plains: true,
  forest: true,
  mountain: false,
};

export const TERRAIN_DEFENSE_BONUS: Record<TerrainType, number> = {
  water: 1.0,
  plains: 1.0,
  forest: 1.5,
  mountain: 1.5,
};

export const RESOURCE_INFO: Record<
  ResourceType,
  { label: string; actionLabel: string; terrain: TerrainType }
> = {
  fruit: { label: 'Fruit', actionLabel: 'Harvest Fruit', terrain: 'plains' },
  game: { label: 'Wild Game', actionLabel: 'Hunt Game', terrain: 'forest' },
};

export interface UnitStats {
  label: string;
  cost: number;
  maxHp: number;
  attack: number;
  defense: number;
  movement: number;
}

export const UNIT_STATS: Record<UnitType, UnitStats> = {
  warrior: {
    label: 'Warrior',
    cost: 2,
    maxHp: 10,
    attack: 2,
    defense: 2,
    movement: 1,
  },
};

export const TERRAIN_COLORS: Record<
  TerrainType,
  { top: string; side: string; accent: string }
> = {
  water: { top: '#2b8cbe', side: '#1c638c', accent: '#67b7dc' },
  plains: { top: '#7bc950', side: '#6b4f35', accent: '#9be06c' },
  forest: { top: '#5da63f', side: '#5a432d', accent: '#2f6d31' },
  mountain: { top: '#8c969e', side: '#586068', accent: '#f1f5f9' },
};

export const PLAYER_COLORS = ['#2563eb', '#dc2626', '#d97706', '#9333ea'] as const;

export const CITY_NAMES = [
  'Imperia',
  'Solis',
  'Valen',
  'Oakhaven',
  'Nordia',
  'Aurelia',
  'Brinwood',
  'Kaldor',
  'Vesper',
  'Linden',
] as const;
