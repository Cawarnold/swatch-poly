import type {
  CityRewardType,
  ImprovementType,
  ResourceType,
  ShipType,
  TechId,
  TerrainType,
  TrainableUnitType,
  UnitType,
  UpgradeableShipType,
} from '../types/game';

export const MAP_SIZE = 11;
export const STARTING_STARS = 5;
export const CAPITAL_BONUS_STARS = 1;
export const VISION_RADIUS = 1;
export const MOUNTAIN_VISION_RADIUS = 2;
export const SCOUT_VISION_RADIUS = 2;
export const RESOURCE_HARVEST_COST = 2;
export const STARFISH_REWARD_STARS = 10;
export const PORT_COST = 7;
export const CITY_DEFENSE_BONUS = 1.5;
export const WALL_DEFENSE_BONUS = 4.0;
export const RECOVER_FRIENDLY_HP = 4;
export const RECOVER_NEUTRAL_HP = 2;
export const MEDITATION_RECOVER_BONUS = 2;
export const MIND_BENDER_HEAL_HP = 4;
export const TECH_BASE_COST = 4;
export const VETERAN_KILLS_REQUIRED = 3;
export const VETERAN_MAX_HP_BONUS = 5;
export const RESOURCES_REWARD_STARS = 5;
export const POP_GROWTH_REWARD_AMOUNT = 3;
export const EXPLORER_STEPS = 12;

export const TERRAIN_PASSABLE: Record<TerrainType, boolean> = {
  water: false,
  ocean: false,
  plains: true,
  forest: true,
  mountain: false,
};

export const TERRAIN_DEFENSE_BONUS: Record<TerrainType, number> = {
  water: 1.5,
  ocean: 1.5,
  plains: 1.0,
  forest: 1.5,
  mountain: 1.5,
};

export interface ResourceDefinition {
  label: string;
  actionLabel: string;
  terrain: TerrainType;
  cost: number; // negative = grants stars
  popGain: number;
  requiredTech: TechId;
  visibleWithTech?: TechId;
  buildsImprovement?: ImprovementType;
}

export const RESOURCE_INFO: Record<ResourceType, ResourceDefinition> = {
  fruit: {
    label: 'Fruit',
    actionLabel: 'Harvest Fruit',
    terrain: 'plains',
    cost: 2,
    popGain: 1,
    requiredTech: 'organization',
  },
  game: {
    label: 'Wild Game',
    actionLabel: 'Hunt Game',
    terrain: 'forest',
    cost: 2,
    popGain: 1,
    requiredTech: 'hunting',
  },
  ore: {
    label: 'Metal Ore',
    actionLabel: 'Build Mine',
    terrain: 'mountain',
    cost: 5,
    popGain: 2,
    requiredTech: 'mining',
    visibleWithTech: 'climbing',
    buildsImprovement: 'mine',
  },
  crop: {
    label: 'Crops',
    actionLabel: 'Build Farm',
    terrain: 'plains',
    cost: 5,
    popGain: 2,
    requiredTech: 'farming',
    visibleWithTech: 'organization',
    buildsImprovement: 'farm',
  },
  fish: {
    label: 'Fish',
    actionLabel: 'Catch Fish',
    terrain: 'water',
    cost: 2,
    popGain: 1,
    requiredTech: 'fishing',
  },
  starfish: {
    label: 'Starfish',
    actionLabel: 'Harvest Starfish',
    terrain: 'ocean',
    cost: -STARFISH_REWARD_STARS,
    popGain: 0,
    requiredTech: 'navigation',
    visibleWithTech: 'fishing',
  },
};

export const IMPROVEMENT_LABELS: Record<ImprovementType, string> = {
  mine: 'Mine',
  farm: 'Farm',
  lumber_hut: 'Lumber Hut',
  sawmill: 'Sawmill',
  windmill: 'Windmill',
  forge: 'Forge',
  market: 'Market',
  port: 'Port',
  temple: 'Temple',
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

export interface TechDefinition {
  id: TechId;
  name: string;
  tier: 1 | 2 | 3;
  branch: 'climbing' | 'riding' | 'hunting' | 'organization' | 'fishing';
  prereq?: TechId;
  description: string;
  unlocksUnit?: TrainableUnitType;
}

export const TECH_IDS: readonly TechId[] = [
  'climbing',
  'mining',
  'smithery',
  'meditation',
  'philosophy',
  'riding',
  'roads',
  'trade',
  'free_spirit',
  'chivalry',
  'hunting',
  'archery',
  'spiritualism',
  'forestry',
  'mathematics',
  'organization',
  'farming',
  'construction',
  'strategy',
  'diplomacy',
  'fishing',
  'sailing',
  'navigation',
  'ramming',
  'aquatism',
] as const;

export const TECH_TREE: Record<TechId, TechDefinition> = {
  climbing: {
    id: 'climbing',
    name: 'Climbing',
    tier: 1,
    branch: 'climbing',
    description: 'Walk on Mountains (1.5× defense), 5×5 peak vision, and reveals Metal Ore.',
  },
  mining: {
    id: 'mining',
    name: 'Mining',
    tier: 2,
    branch: 'climbing',
    prereq: 'climbing',
    description: 'Build Mines on Mountain Metal Ore (5 ★ → +2 Pop).',
  },
  smithery: {
    id: 'smithery',
    name: 'Smithery',
    tier: 3,
    branch: 'climbing',
    prereq: 'mining',
    description: 'Train Swordsmen (5 ★, 15 HP, ATK 3, DEF 3) & build Forges (+2 Pop/Mine).',
    unlocksUnit: 'swordsman',
  },
  meditation: {
    id: 'meditation',
    name: 'Meditation',
    tier: 2,
    branch: 'climbing',
    prereq: 'climbing',
    description: 'Units heal +2 extra HP on Recover & build Mountain Temples.',
  },
  philosophy: {
    id: 'philosophy',
    name: 'Philosophy',
    tier: 3,
    branch: 'climbing',
    prereq: 'meditation',
    description: 'Literacy (-33% tech costs, rounded up) & train Mind Benders (heal/convert).',
    unlocksUnit: 'mind_bender',
  },
  riding: {
    id: 'riding',
    name: 'Riding',
    tier: 1,
    branch: 'riding',
    description: 'Train fast Riders (3 ★, MOV 2).',
    unlocksUnit: 'rider',
  },
  roads: {
    id: 'roads',
    name: 'Roads',
    tier: 2,
    branch: 'riding',
    prereq: 'riding',
    description: 'Build Roads (2 ★) that halve land movement cost between road tiles.',
  },
  trade: {
    id: 'trade',
    name: 'Trade',
    tier: 3,
    branch: 'riding',
    prereq: 'roads',
    description: 'Build Markets (5 ★, +1 ★/turn per adjacent Forge, Sawmill, Windmill, or Port).',
  },
  free_spirit: {
    id: 'free_spirit',
    name: 'Free Spirit',
    tier: 2,
    branch: 'riding',
    prereq: 'riding',
    description: 'Disband units (50% ★ refund) & build Temples (20 ★ → +1 Pop).',
  },
  chivalry: {
    id: 'chivalry',
    name: 'Chivalry',
    tier: 3,
    branch: 'riding',
    prereq: 'free_spirit',
    description: 'Train Knights (8 ★, MOV 3, Persist chain-kills) & Destroy improvements.',
    unlocksUnit: 'knight',
  },
  hunting: {
    id: 'hunting',
    name: 'Hunting',
    tier: 1,
    branch: 'hunting',
    description: 'Hunt Wild Game in Forests (2 ★ → +1 Pop).',
  },
  archery: {
    id: 'archery',
    name: 'Archery',
    tier: 2,
    branch: 'hunting',
    prereq: 'hunting',
    description: 'Train Archers (3 ★, RNG 2) & unlocks 1.5× Forest defense bonus.',
    unlocksUnit: 'archer',
  },
  spiritualism: {
    id: 'spiritualism',
    name: 'Spiritualism',
    tier: 3,
    branch: 'hunting',
    prereq: 'archery',
    description: 'Grow Forests on plains (5 ★) & build Forest Temples.',
  },
  forestry: {
    id: 'forestry',
    name: 'Forestry',
    tier: 2,
    branch: 'hunting',
    prereq: 'hunting',
    description: 'Build Lumber Huts in forests (2 ★ → +1 Pop) & Clear Forests (+1 ★).',
  },
  mathematics: {
    id: 'mathematics',
    name: 'Mathematics',
    tier: 3,
    branch: 'hunting',
    prereq: 'forestry',
    description: 'Train Catapults (8 ★, ATK 4, RNG 3) & build Sawmills (+1 Pop/Lumber Hut).',
    unlocksUnit: 'catapult',
  },
  organization: {
    id: 'organization',
    name: 'Organization',
    tier: 1,
    branch: 'organization',
    description: 'Harvest Fruit (2 ★ → +1 Pop) & reveals Crops on plains.',
  },
  farming: {
    id: 'farming',
    name: 'Farming',
    tier: 2,
    branch: 'organization',
    prereq: 'organization',
    description: 'Build Farms on Crops (5 ★ → +2 Pop).',
  },
  construction: {
    id: 'construction',
    name: 'Construction',
    tier: 3,
    branch: 'organization',
    prereq: 'farming',
    description: 'Build Windmills (+1 Pop/Farm) & Burn Forests into Crops (5 ★).',
  },
  strategy: {
    id: 'strategy',
    name: 'Strategy',
    tier: 2,
    branch: 'organization',
    prereq: 'organization',
    description: 'Train armored Defenders (3 ★, 15 HP, DEF 3).',
    unlocksUnit: 'defender',
  },
  diplomacy: {
    id: 'diplomacy',
    name: 'Diplomacy',
    tier: 3,
    branch: 'organization',
    prereq: 'strategy',
    description: 'Unlocks Embassies, Peace Treaties & Cloaks (planned in Phase C).',
  },
  fishing: {
    id: 'fishing',
    name: 'Fishing',
    tier: 1,
    branch: 'fishing',
    description: 'Catch Fish (2 ★), build Ports (7 ★ → Raft/Juggernaut), cross shallow Water & reveals Starfish.',
  },
  sailing: {
    id: 'sailing',
    name: 'Sailing',
    tier: 2,
    branch: 'fishing',
    prereq: 'fishing',
    description: 'Upgrade Rafts to Scouts (5 ★, RNG 2, 5×5 vision) & navigate Deep Ocean.',
  },
  navigation: {
    id: 'navigation',
    name: 'Navigation',
    tier: 3,
    branch: 'fishing',
    prereq: 'sailing',
    description: 'Upgrade Rafts to Bombers (15 ★, RNG 3, Splash) & harvest Starfish (+10 ★).',
  },
  ramming: {
    id: 'ramming',
    name: 'Ramming',
    tier: 2,
    branch: 'fishing',
    prereq: 'fishing',
    description: 'Upgrade Rafts to Rammers (5 ★, ATK 3, DEF 3, MOV 3 melee warship).',
  },
  aquatism: {
    id: 'aquatism',
    name: 'Aquatism',
    tier: 3,
    branch: 'fishing',
    prereq: 'ramming',
    description: 'Unlocks 1.5× defense bonus on Water & Ocean + Water Temples.',
  },
};

export const CITY_REWARD_INFO: Record<
  CityRewardType,
  { title: string; badge: string; description: string }
> = {
  workshop: {
    title: 'Workshop',
    badge: '+1 ★/turn',
    description: 'Permanently boosts this city’s Star income by +1 per turn.',
  },
  explorer: {
    title: 'Explorer',
    badge: 'Scout Fog',
    description: 'Sends a scout across nearby clouds to reveal hidden territory immediately.',
  },
  wall: {
    title: 'City Wall',
    badge: '4× Defense',
    description: 'Builds stone battlements granting 4× defense to units inside this city.',
  },
  resources: {
    title: 'Resources',
    badge: '+5 ★ Now',
    description: 'Immediately adds 5 Stars to your treasury.',
  },
  border_growth: {
    title: 'Border Growth',
    badge: '5×5 Territory',
    description: 'Expands this city’s borders to a 5×5 area to claim more resources.',
  },
  pop_growth: {
    title: 'Population Growth',
    badge: '+3 Pop',
    description: 'Adds 3 population directly to this city toward its next level.',
  },
  giant: {
    title: 'Super Unit: Giant',
    badge: '40 HP Colossus',
    description: 'Spawns a 40 HP Giant (ATK 5, DEF 4) that does not use city unit capacity.',
  },
  park: {
    title: 'Grand Park',
    badge: '+1 ★/turn',
    description: 'Adds a scenic park providing +1 Star per turn permanently.',
  },
};

export const TERRAIN_COLORS: Record<
  TerrainType,
  { top: string; side: string; accent: string }
> = {
  water: { top: '#38a3d1', side: '#237aa3', accent: '#7dd3fc' },
  ocean: { top: '#164e75', side: '#0f3654', accent: '#38bdf8' },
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
