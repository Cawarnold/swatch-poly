import type {
  CityRewardType,
  ImprovementType,
  ResourceType,
  TechId,
  TerrainType,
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
    visibleWithTech: 'sailing',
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
  monument: 'Monument',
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

