import Phaser from 'phaser';
import { Level1 } from './scenes/Level1';
import { Level2 } from './scenes/Level2';
import { Level3 } from './scenes/Level3';
import { HudScene } from './scenes/HudScene';

export function createRustyBrosGame(parent, initialState = null) {
  const state = initialState || {
    score: 0,
    level: 1,
    lives: 3,
    coins: 0,
    elapsedSeconds: 0,
    completedLevels: [],
    powerups: 0
  };

  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: 960,
    height: 540,
    backgroundColor: '#17253d',
    pixelArt: true,
    roundPixels: true,
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { y: 1050 },
        debug: false
      }
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: 960,
      height: 540
    },
    scene: [new Level1(state), new Level2(), new Level3(), HudScene]
  });
}
