export type TerrainType = 'water' | 'plains' | 'forest' | 'mountain';
export type ResourceType = 'fruit' | 'game';
export type UnitType = 'warrior' | 'rider' | 'archer' | 'defender' | 'swordsman';
export type TechId = 'climbing' | 'riding' | 'archery' | 'shields' | 'sailing' | 'smithery';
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
  hasVillage?: boolean;
  territoryCityId?: string;
}

export interface Player {
  id: string;
  name: string;
  color: string;
  stars: number;
  isAI: boolean;
  exploredTiles: Record<TileKey, true>;
  unlockedTechs: Partial<Record<TechId, true>>;
}

export interface Unit {
  id: string;
  ownerId: string;
  homeCityId: string;
  type: UnitType;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  movement: number;
  range: number;
  hasMoved: boolean;
  hasAttacked: boolean;
  x: number;
  z: number;
}

export interface City {
  id: string;
  ownerId: string;
  name: string;
  level: number;
  population: number;
  isCapital: boolean;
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
