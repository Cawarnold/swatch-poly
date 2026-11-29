import type { ResourceType, TechId, TerrainType, UnitType } from '../types/game';

export const MAP_SIZE = 11;
export const STARTING_STARS = 5;
export const CAPITAL_BONUS_STARS = 1;
export const VISION_RADIUS = 1;
export const MOUNTAIN_VISION_RADIUS = 2;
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
  range: number;
  requiredTech?: TechId;
}

export const UNIT_TYPES: readonly UnitType[] = [
  'warrior',
  'rider',
  'archer',
  'defender',
  'swordsman',
] as const;

export const UNIT_STATS: Record<UnitType, UnitStats> = {
  warrior: {
    label: 'Warrior',
    cost: 2,
    maxHp: 10,
    attack: 2,
    defense: 2,
    movement: 1,
    range: 1,
  },
  rider: {
    label: 'Rider',
    cost: 3,
    maxHp: 10,
    attack: 2,
    defense: 1,
    movement: 2,
    range: 1,
    requiredTech: 'riding',
  },
  archer: {
    label: 'Archer',
    cost: 3,
    maxHp: 10,
    attack: 2,
    defense: 1,
    movement: 1,
    range: 2,
    requiredTech: 'archery',
  },
  defender: {
    label: 'Defender',
    cost: 3,
    maxHp: 15,
    attack: 1,
    defense: 3,
    movement: 1,
    range: 1,
    requiredTech: 'shields',
  },
  swordsman: {
    label: 'Swordsman',
    cost: 5,
    maxHp: 15,
    attack: 3,
    defense: 3,
    movement: 1,
    range: 1,
    requiredTech: 'smithery',
  },
};

export interface TechDefinition {
  id: TechId;
  name: string;
  tier: 1 | 2;
  baseCost: number;
  prereq?: TechId;
  description: string;
  unlocksUnit?: UnitType;
}

export const TECH_IDS: readonly TechId[] = [
  'climbing',
  'riding',
  'archery',
  'shields',
  'sailing',
  'smithery',
] as const;

export const TECH_TREE: Record<TechId, TechDefinition> = {
  climbing: {
    id: 'climbing',
    name: 'Climbing',
    tier: 1,
    baseCost: 4,
    description: 'Walk on Mountains & reveal 5×5 vision from peaks.',
  },
  riding: {
    id: 'riding',
    name: 'Riding',
    tier: 1,
    baseCost: 4,
    description: 'Train fast Riders (MOV 2, 3 ★).',
    unlocksUnit: 'rider',
  },
  archery: {
    id: 'archery',
    name: 'Archery',
    tier: 1,
    baseCost: 4,
    description: 'Train ranged Archers (RNG 2, 3 ★).',
    unlocksUnit: 'archer',
  },
  shields: {
    id: 'shields',
    name: 'Shields',
    tier: 1,
    baseCost: 4,
    description: 'Train armored Defenders (HP 15, DEF 3, 3 ★).',
    unlocksUnit: 'defender',
  },
  sailing: {
    id: 'sailing',
    name: 'Sailing',
    tier: 1,
    baseCost: 5,
    description: 'Units can cross Water tiles by boat.',
  },
  smithery: {
    id: 'smithery',
    name: 'Smithery',
    tier: 2,
    baseCost: 5,
    prereq: 'climbing',
    description: 'Train elite Swordsmen (HP 15, ATK 3, DEF 3, 5 ★).',
    unlocksUnit: 'swordsman',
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
