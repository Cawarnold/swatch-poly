export type TerrainType = 'water' | 'ocean' | 'plains' | 'forest' | 'mountain';
export type ResourceType = 'fruit' | 'game' | 'ore' | 'crop' | 'fish' | 'starfish';
export type ImprovementType =
  | 'mine'
  | 'farm'
  | 'lumber_hut'
  | 'sawmill'
  | 'windmill'
  | 'forge'
  | 'market'
  | 'port'
  | 'temple'
  | 'monument';

export type MonumentId =
  | 'gate_of_power'
  | 'eye_of_god'
  | 'altar_of_peace'
  | 'grand_bazaar'
  | 'emperors_tomb'
  | 'tower_of_wisdom';

export type TileActionId =
  | 'lumber_hut'
  | 'clear_forest'
  | 'burn_forest'
  | 'grow_forest'
  | 'road'
  | 'port'
  | 'sawmill'
  | 'windmill'
  | 'forge'
  | 'market'
  | 'temple'
  | 'destroy'
  | `monument:${MonumentId}`;

export type ShipType =
  | 'raft'
  | 'rammer'
  | 'scout'
  | 'bomber'
  | 'juggernaut'
  | 'dinghy';
export type UpgradeableShipType = 'rammer' | 'scout' | 'bomber';

export type UnitType =
  | 'warrior'
  | 'rider'
  | 'archer'
  | 'defender'
  | 'swordsman'
  | 'knight'
  | 'catapult'
  | 'mind_bender'
  | 'cloak'
  | 'dagger'
  | 'pirate'
  | 'giant';
export type TrainableUnitType = Exclude<UnitType, 'giant' | 'dagger' | 'pirate'>;

export type TechId =
  // Branch 1: Climbing
  | 'climbing'
  | 'mining'
  | 'smithery'
  | 'meditation'
  | 'philosophy'
  // Branch 2: Riding
  | 'riding'
  | 'roads'
  | 'trade'
  | 'free_spirit'
  | 'chivalry'
  // Branch 3: Hunting
  | 'hunting'
  | 'archery'
  | 'spiritualism'
  | 'forestry'
  | 'mathematics'
  // Branch 4: Organization
  | 'organization'
  | 'farming'
  | 'construction'
  | 'strategy'
  | 'diplomacy'
  // Branch 5: Fishing
  | 'fishing'
  | 'sailing'
  | 'navigation'
  | 'ramming'
  | 'aquatism';

export type CityRewardType =
  | 'workshop'
  | 'explorer'
  | 'wall'
  | 'resources'
  | 'border_growth'
  | 'pop_growth'
  | 'giant'
  | 'park';
export type GameMode = 'vs-ai' | 'hotseat';
export type TileKey = string; // Always produced by tileKey(x, z) -> `${x},${z}`

export interface Coord {
  x: number;
  z: number;
}

export interface Tile {
  x: number;
  z: number;
  terrain: TerrainType;
  resource?: ResourceType;
  improvement?: ImprovementType;
  monument?: MonumentId;
  hasRoad?: boolean;
  hasVillage?: boolean;
  territoryCityId?: string;
}

export interface PlayerStats {
  kills: number;
  peacefulTurns: number;
  attackedThisTurn: boolean;
  roadsBuilt: number;
}

export interface Player {
  id: string;
  name: string;
  color: string;
  stars: number;
  isAI: boolean;
  exploredTiles: Record<TileKey, true>;
  unlockedTechs: Partial<Record<TechId, true>>;
  stats?: PlayerStats;
  unlockedMonuments?: Partial<Record<MonumentId, true>>;
  placedMonuments?: Partial<Record<MonumentId, true>>;
}

export interface Unit {
  id: string;
  ownerId: string;
  homeCityId: string;
  type: UnitType;
  shipType?: ShipType;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  movement: number;
  range: number;
  kills: number;
  isVeteran: boolean;
  isHidden?: boolean;
  hasEscaped?: boolean;
  hasMoved: boolean;
  hasAttacked: boolean;
  x: number;
  z: number;
}

export interface City {
  id: string;
  ownerId: string;
  originalOwnerId?: string;
  name: string;
  level: number;
  population: number;
  networkPop?: number;
  isCapital: boolean;
  hasWorkshop: boolean;
  hasWall: boolean;
  borderRadius: 1 | 2;
  parks: number;
  isRioting?: boolean;
  pendingRewards: number[];
  x: number;
  z: number;
}

export interface GameState {
  seed: number;
  mapSize: number;
  mode: GameMode;
  turn: number;
  activePlayerId: string;
  playerOrder: string[];
  nextEntityId: number;
  winnerId: string | null;
  players: Record<string, Player>;
  tiles: Record<TileKey, Tile>;
  units: Record<string, Unit>;
  cities: Record<string, City>;
}
