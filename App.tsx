import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GameRenderer } from './components/GameRenderer';
import { generateLevel } from './services/levelGenerator';
import { audioManager } from './services/audioManager';
import { Entity, EntityType, GameState, Keys, Rect } from './types';
import { TILE_SIZE, GRAVITY, JUMP_FORCE, MOVE_SPEED, ENEMY_SPEED, MAP_CHARS, PREBUILT_LEVELS, TERMINAL_VELOCITY } from './constants';
import { ArrowLeft, ArrowRight, ArrowDown, Circle, RefreshCw, Trophy, Skull, Lock, Play } from 'lucide-react';

// --- Physics Utilities ---

const checkCollision = (r1: Rect, r2: Rect) => {
  return (
    r1.x < r2.x + r2.w &&
    r1.x + r1.w > r2.x &&
    r1.y < r2.y + r2.h &&
    r1.y + r1.h > r2.y
  );
};

const parseLevel = (rows: string[]): { player: Entity, entities: Entity[], width: number } => {
  const entities: Entity[] = [];
  let player: Entity = { id: 'p1', type: EntityType.PLAYER, x: 100, y: 100, w: TILE_SIZE * 0.8, h: TILE_SIZE * 0.8, vx: 0, vy: 0 };
  let width = 0;

  rows.forEach((row, rowIndex) => {
    width = Math.max(width, row.length);
    row.split('').forEach((char, colIndex) => {
      const x = colIndex * TILE_SIZE;
      const y = rowIndex * TILE_SIZE;
      const id = `${rowIndex}-${colIndex}`;

      if (char === MAP_CHARS.GROUND) {
        entities.push({ id, type: EntityType.GROUND, x, y, w: TILE_SIZE, h: TILE_SIZE, vx: 0, vy: 0 });
      } else if (char === MAP_CHARS.BLOCK) {
        entities.push({ id, type: EntityType.BLOCK, x, y, w: TILE_SIZE, h: TILE_SIZE, vx: 0, vy: 0 });
      } else if (char === MAP_CHARS.COIN) {
        entities.push({ id, type: EntityType.COIN, x: x + 10, y: y + 10, w: TILE_SIZE - 20, h: TILE_SIZE - 20, vx: 0, vy: 0 });
      } else if (char === MAP_CHARS.ENEMY) {
        entities.push({ id, type: EntityType.ENEMY, x, y, w: TILE_SIZE, h: TILE_SIZE, vx: -ENEMY_SPEED, vy: 0 });
      } else if (char === MAP_CHARS.GOAL) {
        entities.push({ id, type: EntityType.GOAL, x, y, w: TILE_SIZE, h: TILE_SIZE, vx: 0, vy: 0 });
      } else if (char === MAP_CHARS.PLAYER) {
        player.x = x;
        player.y = y;
      }
    });
  });

  return { player, entities, width };
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>({
    player: { id: 'p', type: EntityType.PLAYER, x: 0, y: 0, w: 0, h: 0, vx: 0, vy: 0 },
    entities: [],
    score: 0,
    status: 'MENU', 
    cameraX: 0,
    levelWidth: 0,
    levelIndex: 0
  });

  // Track max level reached for unlocking AI
  const [maxLevelReached, setMaxLevelReached] = useState<number>(0);

  // Mutable refs for physics engine to avoid react state lag
  const stateRef = useRef<GameState>(gameState);
  const keysRef = useRef<Keys>({ left: false, right: false, jump: false, down: false });
  const requestRef = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // --- Input Handling ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keysRef.current.right = true;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') keysRef.current.jump = true;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') keysRef.current.down = true;
      
      // Initialize Audio Context on first user interaction
      audioManager.resume();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keysRef.current.right = false;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') keysRef.current.jump = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') keysRef.current.down = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // --- Game Loop ---
  const update = useCallback(() => {
    if (stateRef.current.status !== 'PLAYING') return;

    const state = stateRef.current;
    const player = state.player;

    // 1. Horizontal Movement
    if (keysRef.current.left) player.vx = -MOVE_SPEED;
    else if (keysRef.current.right) player.vx = MOVE_SPEED;
    else player.vx = 0;

    player.x += player.vx;

    // Horizontal Collisions
    let playerRect = { x: player.x, y: player.y, w: player.w, h: player.h };
    for (const ent of state.entities) {
      if ((ent.type === EntityType.GROUND || ent.type === EntityType.BLOCK) && checkCollision(playerRect, ent)) {
        if (player.vx > 0) player.x = ent.x - player.w;
        else if (player.vx < 0) player.x = ent.x + ent.w;
        player.vx = 0;
      }
    }

    // 2. Vertical Movement
    let currentGravity = GRAVITY;
    if (keysRef.current.down) {
        currentGravity = GRAVITY * 2.5; 
    }

    player.vy += currentGravity;
    
    const maxFallSpeed = keysRef.current.down ? TERMINAL_VELOCITY * 1.5 : TERMINAL_VELOCITY;
    if (player.vy > maxFallSpeed) player.vy = maxFallSpeed;
    
    player.y += player.vy;

    // Vertical Collisions & Ground Detection
    let grounded = false;
    playerRect = { x: player.x, y: player.y, w: player.w, h: player.h };
    
    for (const ent of state.entities) {
      if (ent.type === EntityType.GROUND || ent.type === EntityType.BLOCK) {
        if (checkCollision(playerRect, ent)) {
          if (player.vy > 0) {
            player.y = ent.y - player.h;
            player.vy = 0;
            grounded = true;
          } else if (player.vy < 0) {
            player.y = ent.y + ent.h;
            player.vy = 0;
          }
        }
      }
    }

    // Jumping
    if (keysRef.current.jump && grounded) {
      player.vy = JUMP_FORCE;
      audioManager.playJump();
    }

    // 3. Interactions
    const activeEntities: Entity[] = [];
    
    for (const ent of state.entities) {
      let keepEntity = true;

      // Enemy Logic
      if (ent.type === EntityType.ENEMY && !ent.dead) {
        ent.vy += GRAVITY;
        ent.y += ent.vy;
        
        let enemyGrounded = false;
        const enemyRect = { x: ent.x, y: ent.y, w: ent.w, h: ent.h };
        for (const other of state.entities) {
            if (ent === other) continue;
            if ((other.type === EntityType.GROUND || other.type === EntityType.BLOCK) && checkCollision(enemyRect, other)) {
                 if (ent.vy > 0) {
                     ent.y = other.y - ent.h;
                     ent.vy = 0;
                     enemyGrounded = true;
                 }
            }
        }

        ent.x += ent.vx;
        
        const enemyRectMoved = { x: ent.x, y: ent.y, w: ent.w, h: ent.h };
        for (const other of state.entities) {
            if (ent === other) continue;
             if ((other.type === EntityType.GROUND || other.type === EntityType.BLOCK) && checkCollision(enemyRectMoved, other)) {
                 ent.vx *= -1;
                 ent.x += ent.vx * 2;
             }
        }

        if (ent.y > 1000) keepEntity = false;

        // Player vs Enemy
        if (checkCollision(player, ent)) {
            const hitTop = (player.y + player.h) - (ent.y + ent.h * 0.5) < 10 && player.vy > 0;
            
            if (hitTop) {
                keepEntity = false;
                player.vy = JUMP_FORCE * 0.6;
                state.score += 20;
                audioManager.playKill();
            } else {
                state.status = 'GAME_OVER';
                audioManager.stopBGM();
                audioManager.playDie();
            }
        }
      }

      // Player vs Coin
      if (ent.type === EntityType.COIN) {
        if (checkCollision(player, ent)) {
          state.score += 10;
          keepEntity = false;
          audioManager.playCoin();
        }
      }

      // Player vs Goal
      if (ent.type === EntityType.GOAL) {
        if (checkCollision(player, ent)) {
            state.status = 'WIN';
            audioManager.stopBGM();
            audioManager.playWin();
        }
      }

      if (keepEntity) activeEntities.push(ent);
    }
    state.entities = activeEntities;

    // 4. World Bounds
    if (player.y > 1200) {
        state.status = 'GAME_OVER';
        audioManager.stopBGM();
        audioManager.playDie();
    }

    // 5. Camera Follow
    const screenWidth = containerRef.current?.clientWidth || window.innerWidth;
    const targetCamX = player.x - screenWidth / 3;
    state.cameraX = Math.max(0, targetCamX); 
    
    setGameState({ ...state });
    
    requestRef.current = requestAnimationFrame(update);
  }, []);

  const startGame = (levelData: string[], levelIndex: number, currentScore: number = 0) => {
    audioManager.resume();
    audioManager.startBGM();

    const { player, entities, width } = parseLevel(levelData);
    const newState: GameState = {
        player,
        entities,
        score: currentScore,
        status: 'PLAYING',
        cameraX: 0,
        levelWidth: width,
        levelIndex
    };
    stateRef.current = newState;
    setGameState(newState);

    if (requestRef.current) cancelAnimationFrame(requestRef.current);
    requestRef.current = requestAnimationFrame(update);
  };

  const handleNextLevel = () => {
    const nextIdx = gameState.levelIndex + 1;
    if (nextIdx < PREBUILT_LEVELS.length) {
        startGame(PREBUILT_LEVELS[nextIdx], nextIdx, gameState.score);
    } else {
        // Just started endless mode or AI mode
        handleLevelGen();
    }
    // Update max level if we progressed
    if (nextIdx > maxLevelReached) {
        setMaxLevelReached(nextIdx);
    }
  };

  const restartCurrentLevel = () => {
    // Keep the score from when the level started? For simplicity, we might lose current level score or just keep global.
    // Let's reset score to what it was at start of level? Too complex without tracking start score.
    // Just keep current score but don't reset it? No, that allows farming.
    // Simplest: Reset score to 0 if Game Over? Or just -50? 
    // User didn't specify, so we will just restart the level with current score (maybe a small penalty would be good but let's be nice).
    // Actually standard mario: reset level, timer reset, coins reset.
    // We will just reload the map.
    
    let levelToLoad: string[];
    if (gameState.levelIndex < PREBUILT_LEVELS.length) {
        levelToLoad = PREBUILT_LEVELS[gameState.levelIndex];
    } else {
        // If we died in an AI level, we can't easily re-generate the exact same one unless we saved the string.
        // For now, let's just generate a new one or if we had a seed.
        // As a fallback, reload level 1 if something goes wrong, or regenerate.
        handleLevelGen();
        return;
    }
    // Simple penalty: Lose 50 points but floor at 0
    const newScore = Math.max(0, gameState.score - 50);
    startGame(levelToLoad, gameState.levelIndex, newScore);
  };

  const handleLevelGen = async () => {
      audioManager.resume();
      setGameState(prev => ({ ...prev, status: 'GENERATING' }));
      const level = await generateLevel();
      // Level index 10 represents "AI Mode"
      startGame(level, 10, gameState.score);
  };

  const aiUnlocked = maxLevelReached >= 10;
  const isLastPrebuiltLevel = gameState.levelIndex === PREBUILT_LEVELS.length - 1;

  // Start loop on playing status change
  useEffect(() => {
    if (gameState.status === 'PLAYING') {
       requestRef.current = requestAnimationFrame(update);
    }
    return () => {
        if (requestRef.current) cancelAnimationFrame(requestRef.current);
    }
  }, [gameState.status, update]);

  // UI Handlers for Mobile
  const setKey = (key: keyof Keys, val: boolean) => {
      keysRef.current[key] = val;
  };

  return (
    <div className="w-full h-screen bg-black overflow-hidden relative font-sans">
      
      {/* Main Game Container */}
      <div 
        ref={containerRef}
        className="relative w-full h-full bg-sky-300"
      >
        {gameState.status === 'PLAYING' && (
            <GameRenderer 
                gameState={gameState} 
                height={window.innerHeight} 
                width={window.innerWidth} 
            />
        )}
        
        {gameState.status === 'PLAYING' && (
             <div className="absolute top-4 right-4 text-white font-mono font-bold bg-black/30 px-3 py-1 rounded-lg border-2 border-white/20">
                LEVEL {gameState.levelIndex < 10 ? gameState.levelIndex + 1 : "AI"}
             </div>
        )}

        {/* --- Menus --- */}
        
        {/* Main Menu */}
        {gameState.status === 'MENU' && (
            <div className="absolute inset-0 bg-sky-400 flex flex-col items-center justify-center text-white z-50">
                <h1 className="text-6xl font-extrabold text-yellow-300 drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)] mb-8 tracking-wider">
                    SUPER AI MARIO
                </h1>
                
                <div className="flex flex-col gap-4 w-72">
                    <button 
                        onClick={() => startGame(PREBUILT_LEVELS[0], 0, 0)}
                        className="px-8 py-4 bg-green-500 hover:bg-green-600 rounded-xl font-bold text-2xl shadow-[0_4px_0_rgb(21,128,61)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2"
                    >
                        <Play className="w-6 h-6 fill-current" /> PLAY
                    </button>
                    
                    <div className="relative group">
                         <button 
                            onClick={handleLevelGen}
                            disabled={!aiUnlocked}
                            className={`w-full px-8 py-4 rounded-xl font-bold text-2xl shadow-[0_4px_0_rgba(0,0,0,0.2)] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2
                                ${aiUnlocked 
                                    ? "bg-purple-500 hover:bg-purple-600 shadow-[0_4px_0_rgb(126,34,206)]" 
                                    : "bg-gray-500 cursor-not-allowed opacity-80"
                                }`}
                        >
                            {aiUnlocked ? <RefreshCw className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
                            AI MAKER
                        </button>
                        {!aiUnlocked && (
                            <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-black/80 text-white text-sm px-3 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                                Clear 10 levels to unlock!
                            </div>
                        )}
                    </div>
                </div>

                <p className="mt-8 text-white/80 font-mono text-center max-w-md">
                    Arrow Keys / WASD to Move • Space to Jump<br/>
                    <span className="text-sm opacity-75">Beat 10 levels to unlock infinite AI levels!</span>
                </p>
            </div>
        )}

        {/* Loading / Generating */}
        {gameState.status === 'GENERATING' && (
            <div className="absolute inset-0 bg-purple-900/90 flex flex-col items-center justify-center text-white z-50">
                <RefreshCw className="w-16 h-16 animate-spin text-purple-300 mb-4" />
                <h2 className="text-3xl font-bold">Dreaming up a new world...</h2>
                <p className="mt-2 text-purple-200">Asking Gemini for a layout</p>
            </div>
        )}

        {/* Game Over */}
        {gameState.status === 'GAME_OVER' && (
            <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center text-white z-50 animate-in fade-in duration-300">
                <Skull className="w-20 h-20 text-red-500 mb-4" />
                <h2 className="text-5xl font-bold text-red-500 mb-2">GAME OVER</h2>
                <p className="text-xl mb-6">Score: {gameState.score}</p>
                <div className="flex gap-4">
                    <button 
                        onClick={() => setGameState(p => ({ ...p, status: 'MENU' }))}
                        className="px-6 py-3 bg-gray-600 hover:bg-gray-700 rounded-lg font-bold shadow-lg"
                    >
                        Main Menu
                    </button>
                    <button 
                        onClick={restartCurrentLevel}
                        className="px-6 py-3 bg-white text-black hover:bg-gray-200 rounded-lg font-bold shadow-lg"
                    >
                        Try Again
                    </button>
                </div>
            </div>
        )}

        {/* Win Screen */}
        {gameState.status === 'WIN' && (
            <div className="absolute inset-0 bg-yellow-400/90 flex flex-col items-center justify-center text-white z-50 animate-in zoom-in duration-300">
                <Trophy className="w-24 h-24 text-yellow-700 mb-4 drop-shadow-lg" />
                <h2 className="text-6xl font-extrabold text-white drop-shadow-md mb-2">
                    {isLastPrebuiltLevel ? "STORY COMPLETE!" : "LEVEL CLEAR!"}
                </h2>
                <p className="text-2xl mb-8 font-bold text-yellow-800">Total Score: {gameState.score}</p>
                 <div className="flex gap-4">
                    <button 
                        onClick={() => setGameState(p => ({ ...p, status: 'MENU' }))}
                        className="px-6 py-3 bg-yellow-700 hover:bg-yellow-800 text-white rounded-lg font-bold shadow-lg"
                    >
                        Main Menu
                    </button>
                    
                    {/* Progression Logic */}
                    {gameState.levelIndex < PREBUILT_LEVELS.length - 1 && (
                        <button 
                            onClick={handleNextLevel}
                            className="px-6 py-3 bg-white text-yellow-700 hover:bg-gray-100 rounded-lg font-bold shadow-lg animate-pulse"
                        >
                            Next Level
                        </button>
                    )}

                    {isLastPrebuiltLevel && (
                        <button 
                            onClick={() => {
                                setMaxLevelReached(10);
                                handleLevelGen();
                            }}
                             className="px-6 py-3 bg-purple-600 text-white hover:bg-purple-700 rounded-lg font-bold shadow-lg flex items-center gap-2"
                        >
                            <RefreshCw className="w-5 h-5" /> Unlock AI Mode
                        </button>
                    )}

                    {gameState.levelIndex >= PREBUILT_LEVELS.length && (
                         <button 
                            onClick={handleLevelGen}
                            className="px-6 py-3 bg-purple-600 text-white hover:bg-purple-700 rounded-lg font-bold shadow-lg flex items-center gap-2"
                        >
                            <RefreshCw className="w-5 h-5" /> Next AI Level
                        </button>
                    )}
                </div>
            </div>
        )}
      </div>

      {/* Mobile Controls Overlay */}
      <div className="fixed bottom-6 left-0 right-0 flex justify-between px-8 pointer-events-none md:hidden z-50">
          <div className="flex gap-4 pointer-events-auto">
              <button 
                className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center active:bg-white/40 border-2 border-white/30"
                onTouchStart={(e) => { e.preventDefault(); setKey('left', true); }}
                onTouchEnd={(e) => { e.preventDefault(); setKey('left', false); }}
              >
                  <ArrowLeft className="text-white w-8 h-8" />
              </button>
              <button 
                className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center active:bg-white/40 border-2 border-white/30"
                onTouchStart={(e) => { e.preventDefault(); setKey('down', true); }}
                onTouchEnd={(e) => { e.preventDefault(); setKey('down', false); }}
              >
                  <ArrowDown className="text-white w-8 h-8" />
              </button>
              <button 
                className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center active:bg-white/40 border-2 border-white/30"
                onTouchStart={(e) => { e.preventDefault(); setKey('right', true); }}
                onTouchEnd={(e) => { e.preventDefault(); setKey('right', false); }}
              >
                  <ArrowRight className="text-white w-8 h-8" />
              </button>
          </div>
          <button 
            className="w-20 h-20 bg-red-500/80 backdrop-blur-sm rounded-full flex items-center justify-center active:bg-red-600/80 border-4 border-red-400/50 pointer-events-auto"
            onTouchStart={(e) => { e.preventDefault(); setKey('jump', true); }}
            onTouchEnd={(e) => { e.preventDefault(); setKey('jump', false); }}
          >
              <Circle className="text-white w-8 h-8 fill-current" />
          </button>
      </div>

    </div>
  );
}