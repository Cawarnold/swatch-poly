import type {
  ShipType,
  TechId,
  TrainableUnitType,
  UnitType,
  UpgradeableShipType,
} from '../types/game';

export interface UnitStats {
  label: string;
  cost: number;
  maxHp: number;
  attack: number;
  defense: number;
  movement: number;
  range: number;
  requiredTech?: TechId;
  trainable: boolean;
  persist?: boolean;
  noMoveAndAttack?: boolean;
  isMindBender?: boolean;
}

export interface ShipStats {
  label: string;
  upgradeCost: number;
  attack: number;
  defense: number;
  movement: number;
  range: number;
  requiredTech: TechId;
  stiff?: boolean;
  splash?: boolean;
  scout?: boolean;
  noMoveAndAttack?: boolean;
  isStatic?: boolean;
}

export const UPGRADEABLE_SHIP_TYPES: readonly UpgradeableShipType[] = [
  'rammer',
  'scout',
  'bomber',
] as const;

export const SHIP_STATS: Record<ShipType, ShipStats> = {
  raft: {
    label: 'Raft',
    upgradeCost: 0,
    attack: 0,
    defense: 1,
    movement: 2,
    range: 1,
    requiredTech: 'fishing',
    isStatic: true,
  },
  rammer: {
    label: 'Rammer',
    upgradeCost: 5,
    attack: 3,
    defense: 3,
    movement: 3,
    range: 1,
    requiredTech: 'ramming',
  },
  scout: {
    label: 'Scout',
    upgradeCost: 5,
    attack: 2,
    defense: 1,
    movement: 3,
    range: 2,
    requiredTech: 'sailing',
    scout: true,
  },
  bomber: {
    label: 'Bomber',
    upgradeCost: 15,
    attack: 3,
    defense: 2,
    movement: 2,
    range: 3,
    requiredTech: 'navigation',
    stiff: true,
    splash: true,
    noMoveAndAttack: true,
  },
  juggernaut: {
    label: 'Juggernaut',
    upgradeCost: 0,
    attack: 4,
    defense: 4,
    movement: 2,
    range: 1,
    requiredTech: 'fishing',
    stiff: true,
    splash: true,
    isStatic: true,
  },
};

export const UNIT_TYPES: readonly TrainableUnitType[] = [
  'warrior',
  'rider',
  'archer',
  'defender',
  'swordsman',
  'knight',
  'catapult',
  'mind_bender',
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
    trainable: true,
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
    trainable: true,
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
    trainable: true,
  },
  defender: {
    label: 'Defender',
    cost: 3,
    maxHp: 15,
    attack: 1,
    defense: 3,
    movement: 1,
    range: 1,
    requiredTech: 'strategy',
    trainable: true,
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
    trainable: true,
  },
  knight: {
    label: 'Knight',
    cost: 8,
    maxHp: 10,
    attack: 3.5,
    defense: 1,
    movement: 3,
    range: 1,
    requiredTech: 'chivalry',
    trainable: true,
    persist: true,
  },
  catapult: {
    label: 'Catapult',
    cost: 8,
    maxHp: 10,
    attack: 4,
    defense: 0,
    movement: 1,
    range: 3,
    requiredTech: 'mathematics',
    trainable: true,
    noMoveAndAttack: true,
  },
  mind_bender: {
    label: 'Mind Bender',
    cost: 5,
    maxHp: 10,
    attack: 0,
    defense: 1,
    movement: 1,
    range: 1,
    requiredTech: 'philosophy',
    trainable: true,
    noMoveAndAttack: true,
    isMindBender: true,
  },
  giant: {
    label: 'Giant',
    cost: 0,
    maxHp: 40,
    attack: 5,
    defense: 4,
    movement: 1,
    range: 1,
    trainable: false,
  },
};

