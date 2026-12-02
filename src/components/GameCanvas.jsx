import { useEffect, useRef, useState } from 'react';
import { invoke, isDesktopApp } from '../services/tauriBridge';
import { createRustyBrosGame } from '../game/Game';

const DEFAULT_STATE = {
  score: 0,
  level: 1,
  lives: 3,
  coins: 0,
  elapsedSeconds: 0,
  completedLevels: [],
  powerups: 0
};

export default function GameCanvas({ onProgress, onAchievement, onGameReady }) {
  const hostRef = useRef(null);
  const gameRef = useRef(null);
  const [desktopReady, setDesktopReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    let game;
    let onState;
    let onAchievementEvent;

    async function start() {
      let initialState = DEFAULT_STATE;
      if (isDesktopApp()) {
        try {
          initialState = await invoke('get_game_state');
          setDesktopReady(true);
        } catch {
          setDesktopReady(false);
        }
      } else {
        try {
          initialState = { ...DEFAULT_STATE, ...JSON.parse(localStorage.getItem('rustybros-game-state') || '{}') };
        } catch {
          initialState = DEFAULT_STATE;
        }
      }

      if (!mounted || !hostRef.current) return;
      game = createRustyBrosGame(hostRef.current, initialState);
      gameRef.current = game;
      onGameReady?.(game);

      onState = async (state) => {
        onProgress?.(state);
        if (isDesktopApp()) {
          try {
            await invoke('update_game_state', { newState: state });
          } catch (error) {
            console.error(error);
          }
        } else {
          localStorage.setItem('rustybros-game-state', JSON.stringify(state));
        }
      };
      onAchievementEvent = (achievement) => onAchievement?.(achievement);
      game.events.on('game-state', onState);
      game.events.on('achievement', onAchievementEvent);
      onProgress?.(initialState);
    }

    start();

    return () => {
      mounted = false;
      if (game) {
        if (onState) game.events.off('game-state', onState);
        if (onAchievementEvent) game.events.off('achievement', onAchievementEvent);
        game.destroy(true);
      }
      gameRef.current = null;
    };
  }, []);

  const control = (name, pressed) => {
    gameRef.current?.events.emit('game-control', { name, pressed });
  };

  return (
    <section className="panel game-panel">
      <div className="section-heading game-heading">
        <div><span className="eyebrow">PLAY WHILE YOU RENDER</span><h2>RustyBros Arcade</h2></div>
        <span className="live-pill"><i /> LIVE GAME</span>
      </div>
      <div className="game-screen">
        <div ref={hostRef} className="game-host" />
        <div className="game-controls" aria-label="Controles del juego">
          <button onPointerDown={() => control('left', true)} onPointerUp={() => control('left', false)} onPointerLeave={() => control('left', false)} aria-label="Mover a la izquierda">←</button>
          <button onPointerDown={() => control('right', true)} onPointerUp={() => control('right', false)} onPointerLeave={() => control('right', false)} aria-label="Mover a la derecha">→</button>
          <button className="jump-control" onPointerDown={() => control('jump', true)} onPointerUp={() => control('jump', false)} onPointerLeave={() => control('jump', false)} aria-label="Saltar">SALTO ↑</button>
        </div>
      </div>
      <div className="game-footnote"><span>← → MOVER</span><span>SPACE / ↑ SALTAR</span><span>{desktopReady ? 'ESTADO RUST ACTIVO' : 'ESTADO LOCAL'}</span></div>
    </section>
  );
}
