export interface Vector {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export enum EntityType {
  PLAYER = 'PLAYER',
  BLOCK = 'BLOCK', // Breakable/Solid
  GROUND = 'GROUND', // Solid
  COIN = 'COIN',
  ENEMY = 'ENEMY', // Goomba style
  GOAL = 'GOAL'
}

export interface Entity extends Rect {
  id: string;
  type: EntityType;
  vx: number;
  vy: number;
  dead?: boolean;
}

export interface GameState {
  player: Entity;
  entities: Entity[];
  score: number;
  status: 'MENU' | 'PLAYING' | 'GAME_OVER' | 'WIN' | 'GENERATING';
  cameraX: number;
  levelWidth: number;
  levelIndex: number; // 0-9 for built-in, 10+ for AI/Custom
}

export interface Keys {
  left: boolean;
  right: boolean;
  jump: boolean;
  down: boolean;
}