import React from 'react';
import { Entity, EntityType, GameState } from '../types';
import { TILE_SIZE } from '../constants';

interface GameRendererProps {
  gameState: GameState;
  height: number;
  width: number;
}

const EntityView: React.FC<{ entity: Entity }> = ({ entity }) => {
  let colorClass = 'bg-pink-500';
  let content = null;

  switch (entity.type) {
    case EntityType.PLAYER:
      colorClass = 'z-20'; // Removed bg color to handle with custom styling
      // Beautiful Girl Style
      content = (
        <div className="w-full h-full relative">
            {/* Hair (Back) */}
            <div className="absolute -top-1 -left-1 w-[110%] h-[110%] bg-pink-400 rounded-full z-0"></div>
            
            {/* Body/Dress */}
            <div className="absolute bottom-0 left-1 right-1 h-3/5 bg-sky-500 rounded-t-lg z-10">
                <div className="absolute top-1 left-1/2 -translate-x-1/2 w-2 h-full bg-white opacity-30"></div>
            </div>
            
            {/* Head */}
            <div className="absolute top-0 left-1 right-1 h-1/2 bg-orange-100 rounded-full z-20 border-b-2 border-orange-200">
                {/* Eyes */}
                <div className="absolute top-3 left-1.5 w-2 h-2.5 bg-blue-800 rounded-full">
                   <div className="absolute top-0.5 right-0.5 w-1 h-1 bg-white rounded-full"></div>
                </div>
                <div className="absolute top-3 right-1.5 w-2 h-2.5 bg-blue-800 rounded-full">
                   <div className="absolute top-0.5 right-0.5 w-1 h-1 bg-white rounded-full"></div>
                </div>
                {/* Blush */}
                <div className="absolute top-5 left-1 w-1.5 h-1 bg-red-300 rounded-full opacity-50"></div>
                <div className="absolute top-5 right-1 w-1.5 h-1 bg-red-300 rounded-full opacity-50"></div>
            </div>

            {/* Hair (Bangs/Front) */}
            <div className="absolute top-0 left-0 w-full h-1/3 z-30 overflow-hidden rounded-t-full">
                 <div className="w-4 h-6 bg-pink-400 absolute -top-1 left-0 rounded-full"></div>
                 <div className="w-4 h-6 bg-pink-400 absolute -top-1 right-0 rounded-full"></div>
                 <div className="w-4 h-5 bg-pink-400 absolute -top-2 left-3 rounded-full"></div>
            </div>
             {/* Ribbon */}
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-2 bg-red-500 rounded-full z-40"></div>
        </div>
      );
      break;
    case EntityType.BLOCK:
      colorClass = 'bg-orange-700 border-4 border-orange-900 shadow-inner z-10';
      content = (
        <div className="w-full h-full flex items-center justify-center">
             <div className="w-2 h-2 bg-orange-900 opacity-20 rounded-full m-1"></div>
             <div className="w-2 h-2 bg-orange-900 opacity-20 rounded-full m-1"></div>
        </div>
      )
      break;
    case EntityType.GROUND:
      colorClass = 'bg-amber-800 border-t-4 border-amber-900 z-10';
      break;
    case EntityType.COIN:
      colorClass = 'bg-yellow-400 rounded-full border-4 border-yellow-600 animate-pulse z-10';
      content = <div className="w-full h-full flex items-center justify-center text-yellow-700 font-bold text-xs">$</div>;
      break;
    case EntityType.ENEMY:
      // Cactus Style
      colorClass = 'z-10';
       content = (
        <div className="w-full h-full relative">
            {/* Main Body */}
            <div className="absolute bottom-0 left-1 right-1 top-2 bg-green-600 rounded-t-full border-2 border-green-800">
                 {/* Spines */}
                 <div className="absolute top-2 left-1 w-0.5 h-0.5 bg-black/40"></div>
                 <div className="absolute top-4 right-2 w-0.5 h-0.5 bg-black/40"></div>
                 <div className="absolute bottom-3 left-2 w-0.5 h-0.5 bg-black/40"></div>
                 
                 {/* Eyes (to make it look like a character) */}
                 <div className="absolute top-3 left-1.5 w-1.5 h-1.5 bg-black rounded-full"></div>
                 <div className="absolute top-3 right-1.5 w-1.5 h-1.5 bg-black rounded-full"></div>
            </div>
            {/* Arm left */}
            <div className="absolute bottom-3 left-0 w-2 h-3 bg-green-600 rounded-l-full border-l-2 border-t-2 border-b-2 border-green-800"></div>
            {/* Arm right */}
            <div className="absolute bottom-5 right-0 w-2 h-3 bg-green-600 rounded-r-full border-r-2 border-t-2 border-b-2 border-green-800"></div>
            {/* Flower on top */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-4 h-4 bg-pink-500 rounded-full border-2 border-pink-700 animate-pulse">
                <div className="absolute inset-1 bg-yellow-300 rounded-full"></div>
            </div>
        </div>
      );
      break;
    case EntityType.GOAL:
      return (
        <div
          style={{
            position: 'absolute',
            left: entity.x,
            top: entity.y - TILE_SIZE, // Make pole taller
            width: entity.w,
            height: entity.h + TILE_SIZE,
          }}
          className="z-10"
        >
            <div className="h-full w-1 bg-green-800 mx-auto relative">
                <div className="absolute top-2 right-0 w-8 h-6 bg-red-600 animate-bounce origin-left"></div>
                <div className="absolute bottom-0 w-4 h-4 bg-green-900 -left-1.5 rounded-t-lg"></div>
            </div>
        </div>
      );
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: entity.x,
        top: entity.y,
        width: entity.w,
        height: entity.h,
      }}
      className={`${colorClass} transition-transform`}
    >
      {content}
    </div>
  );
};

export const GameRenderer: React.FC<GameRendererProps> = ({ gameState, height, width }) => {
  // Translate everything by cameraX
  const style = {
    transform: `translateX(${-gameState.cameraX}px)`,
    width: `${gameState.levelWidth * TILE_SIZE}px`,
    height: '100%'
  };

  return (
    <div className="relative overflow-hidden bg-sky-300 w-full h-full">
      {/* Background Clouds (Parallax effect simulated by being static relative to camera container) */}
      <div className="absolute top-10 left-10 w-20 h-10 bg-white opacity-60 rounded-full blur-md"></div>
      <div className="absolute top-24 left-60 w-32 h-12 bg-white opacity-50 rounded-full blur-md"></div>
      <div className="absolute top-5 left-[500px] w-24 h-8 bg-white opacity-70 rounded-full blur-md"></div>

      {/* Game World Container */}
      <div className="absolute top-0 left-0 transition-transform duration-75 ease-linear will-change-transform" style={style}>
        {/* Render Static Entities first */}
        {gameState.entities.map(e => (
          <EntityView key={e.id} entity={e} />
        ))}
        {/* Render Player */}
        <EntityView entity={gameState.player} />
      </div>

      {/* UI Overlay */}
      <div className="absolute top-4 left-4 flex gap-4 text-white font-mono text-xl drop-shadow-md select-none">
        <div className="bg-black/30 px-3 py-1 rounded-lg border-2 border-white/20">
            SCORE: <span className="text-yellow-300">{gameState.score}</span>
        </div>
      </div>
    </div>
  );
};