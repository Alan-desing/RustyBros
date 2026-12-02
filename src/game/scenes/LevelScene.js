import Phaser from 'phaser';
import { createPlayer } from '../entities/Player';
import { createEnemy } from '../entities/Enemy';
import { createCollectibleTextures } from '../entities/Coin';

const LEVELS = {
  1: {
    worldWidth: 2100,
    start: { x: 90, y: 390 },
    platforms: [
      [0, 510, 520], [620, 510, 360], [1070, 510, 420], [1580, 510, 520],
      [260, 410, 150], [540, 345, 150], [820, 405, 170], [1120, 370, 150],
      [1370, 315, 170], [1650, 390, 180]
    ],
    coins: [[300, 365], [375, 365], [580, 298], [865, 360], [1165, 322], [1420, 267], [1710, 340], [1860, 455]],
    powerups: [[990, 455]],
    enemies: [[730, 470, 650, 920], [1280, 470, 1120, 1450], [1800, 470, 1660, 1980]],
    finishX: 2000
  },
  2: {
    worldWidth: 2350,
    start: { x: 90, y: 390 },
    platforms: [
      [0, 510, 360], [450, 510, 280], [850, 510, 300], [1260, 510, 310], [1690, 510, 660],
      [230, 410, 130], [500, 350, 140], [760, 420, 140], [1020, 340, 160],
      [1320, 390, 150], [1580, 325, 150], [1870, 390, 170], [2110, 315, 130]
    ],
    coins: [[260, 365], [540, 305], [800, 375], [1080, 295], [1380, 345], [1635, 280], [1930, 345], [2165, 270]],
    powerups: [[1190, 465], [1780, 465]],
    enemies: [[570, 470, 465, 700], [990, 470, 875, 1120], [1450, 470, 1280, 1540], [1930, 470, 1720, 2220]],
    finishX: 2240
  },
  3: {
    worldWidth: 2600,
    start: { x: 90, y: 390 },
    platforms: [
      [0, 510, 340], [430, 510, 250], [770, 510, 280], [1160, 510, 300], [1570, 510, 310], [1990, 510, 610],
      [190, 415, 130], [475, 350, 130], [810, 405, 130], [1060, 325, 150],
      [1350, 390, 145], [1640, 315, 155], [1900, 385, 140], [2200, 315, 150], [2410, 390, 120]
    ],
    coins: [[230, 370], [515, 305], [850, 360], [1110, 280], [1400, 345], [1690, 270], [1945, 340], [2250, 270], [2465, 345]],
    powerups: [[710, 465], [1510, 465], [2320, 465]],
    enemies: [[530, 470, 440, 660], [900, 470, 790, 1030], [1390, 470, 1180, 1450], [1780, 470, 1600, 1910], [2220, 470, 2020, 2490]],
    finishX: 2515
  }
};

function createWorldTextures(scene) {
  const make = (key, width, height, draw) => {
    if (scene.textures.exists(key)) return;
    const graphics = scene.make.graphics({ x: 0, y: 0, add: false });
    draw(graphics);
    graphics.generateTexture(key, width, height);
    graphics.destroy();
  };

  make('rusty-platform', 80, 28, (g) => {
    g.fillStyle(0x344b5e, 1);
    g.fillRoundedRect(0, 5, 80, 23, 5);
    g.fillStyle(0x75a68a, 1);
    g.fillRoundedRect(0, 0, 80, 9, 4);
    g.fillStyle(0xb4d29a, 0.8);
    g.fillRect(7, 2, 14, 3);
    g.fillRect(47, 2, 12, 3);
  });
  make('rusty-flag', 40, 90, (g) => {
    g.fillStyle(0xd5e1f2, 1);
    g.fillRect(8, 0, 5, 88);
    g.fillStyle(0x7dd7a4, 1);
    g.fillTriangle(13, 5, 38, 15, 13, 28);
    g.fillStyle(0x23364a, 1);
    g.fillCircle(10, 4, 5);
  });
}

export class LevelScene extends Phaser.Scene {
  constructor(key, levelNumber, initialState = null) {
    super({ key });
    this.levelNumber = levelNumber;
    this.initialState = initialState;
  }

  init(data) {
    const saved = data?.state || this.initialState || {};
    this.stateData = {
      score: saved.score || 0,
      level: this.levelNumber,
      lives: saved.lives ?? 3,
      coins: saved.coins || 0,
      elapsedSeconds: saved.elapsedSeconds || 0,
      completedLevels: Array.isArray(saved.completedLevels) ? [...saved.completedLevels] : [],
      powerups: saved.powerups || 0
    };
    this.levelStartedAt = 0;
    this.levelElapsed = 0;
    this.baseElapsed = saved.elapsedSeconds || 0;
    this.lastEmittedSecond = -1;
    this.invulnerableUntil = 0;
    this.finished = false;
    this.controlState = { left: false, right: false, jump: false };
  }

  create() {
    const level = LEVELS[this.levelNumber];
    this.worldWidth = level.worldWidth;
    createWorldTextures(this);
    createCollectibleTextures(this);

    this.cameras.main.setBackgroundColor('#17253d');
    this.physics.world.setBounds(0, 0, level.worldWidth, 720);
    this.cameras.main.setBounds(0, 0, level.worldWidth, 540);

    for (let index = 0; index < 85; index += 1) {
      const x = (index * 173 + 41) % level.worldWidth;
      const y = 72 + ((index * 67) % 240);
      this.add.circle(x, y, (index % 3) + 1, 0xdde8ff, 0.28).setScrollFactor(0.35);
    }

    this.add.rectangle(level.worldWidth / 2, 525, level.worldWidth, 30, 0x101b2a).setDepth(0);
    this.platforms = this.physics.add.staticGroup();
    level.platforms.forEach(([x, y, width]) => {
      const platform = this.platforms.create(x + width / 2, y, 'rusty-platform');
      platform.setDisplaySize(width, 28);
      platform.refreshBody();
    });

    this.player = createPlayer(this, level.start.x, level.start.y);
    this.physics.add.collider(this.player, this.platforms);
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);

    this.enemies = this.physics.add.group();
    level.enemies.forEach(([x, y, minX, maxX]) => {
      const enemy = createEnemy(this, x, y, minX, maxX);
      enemy.patrol = { minX, maxX };
      this.enemies.add(enemy);
    });
    this.physics.add.collider(this.enemies, this.platforms);
    this.physics.add.overlap(this.player, this.enemies, this.handleEnemyCollision, undefined, this);

    this.coins = this.physics.add.staticGroup();
    level.coins.forEach(([x, y]) => {
      const coin = this.coins.create(x, y, 'rusty-coin');
      this.tweens.add({ targets: coin, scaleX: 0.35, duration: 450, yoyo: true, repeat: -1 });
    });
    this.physics.add.overlap(this.player, this.coins, this.collectCoin, undefined, this);

    this.powerupsGroup = this.physics.add.staticGroup();
    level.powerups.forEach(([x, y]) => {
      const powerup = this.powerupsGroup.create(x, y, 'rusty-powerup');
      this.tweens.add({ targets: powerup, y: y - 9, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    });
    this.physics.add.overlap(this.player, this.powerupsGroup, this.collectPowerup, undefined, this);

    this.finish = this.physics.add.staticImage(level.finishX, 445, 'rusty-flag');
    this.physics.add.overlap(this.player, this.finish, this.completeLevel, undefined, this);

    this.keys = this.input.keyboard.addKeys('A,D,W,SPACE,LEFT,RIGHT,UP');
    this.levelStartedAt = this.time.now;
    this.scene.launch('HudScene', { state: this.stateData });
    this.emitState();

    this.editorRewardHandler = (reward) => {
      this.stateData.score += Number(reward.points || 0);
      this.stateData.coins += Number(reward.coins || 0);
      if (reward.powerup) {
        this.stateData.powerups += 1;
        this.stateData.lives = Math.min(5, this.stateData.lives + 1);
      }
      this.showFloatingText(this.player.x, this.player.y - 55, `+${reward.points} PTS`);
      this.emitState();
    };
    this.controlHandler = (control) => {
      this.controlState[control.name] = control.pressed;
    };
    this.game.events.on('editor-reward', this.editorRewardHandler);
    this.game.events.on('game-control', this.controlHandler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off('editor-reward', this.editorRewardHandler);
      this.game.events.off('game-control', this.controlHandler);
    });
  }

  update() {
    if (this.finished || !this.player?.active) return;

    const left = this.keys.LEFT.isDown || this.keys.A.isDown || this.controlState.left;
    const right = this.keys.RIGHT.isDown || this.keys.D.isDown || this.controlState.right;
    const jump = this.keys.UP.isDown || this.keys.W.isDown || this.keys.SPACE.isDown || this.controlState.jump;

    if (left && !right) {
      this.player.setVelocityX(-235);
      if (this.player.body.blocked.down || this.player.body.touching.down) this.player.anims.play('hero-run', true);
      this.player.setFlipX(true);
    } else if (right && !left) {
      this.player.setVelocityX(235);
      if (this.player.body.blocked.down || this.player.body.touching.down) this.player.anims.play('hero-run', true);
      this.player.setFlipX(false);
    } else {
      this.player.setVelocityX(0);
      if (this.player.body.blocked.down || this.player.body.touching.down) this.player.anims.stop();
    }

    if (jump && (this.player.body.blocked.down || this.player.body.touching.down) && !this.jumpHeld) {
      this.player.setVelocityY(-510);
      this.player.anims.stop();
    }
    this.jumpHeld = jump;

    this.enemies.children.iterate((enemy) => {
      if (!enemy?.active) return;
      if (enemy.x <= enemy.patrol.minX) enemy.setVelocityX(85);
      if (enemy.x >= enemy.patrol.maxX) enemy.setVelocityX(-85);
    });

    this.levelElapsed = Math.floor((this.time.now - this.levelStartedAt) / 1000);
    this.stateData.elapsedSeconds = this.baseElapsed + this.levelElapsed;
    this.stateData.level = this.levelNumber;
    if (this.levelElapsed !== this.lastEmittedSecond) {
      this.lastEmittedSecond = this.levelElapsed;
      this.emitState();
    }
    if (this.player.y > 560) this.loseLife();
  }


  collectCoin(player, coin) {
    if (!coin.active) return;
    coin.disableBody(true, true);
    this.stateData.coins += 1;
    this.stateData.score += 50;
    this.showFloatingText(coin.x, coin.y - 24, '+50');
    this.emitState();
  }

  collectPowerup(player, powerup) {
    if (!powerup.active) return;
    powerup.disableBody(true, true);
    this.stateData.powerups += 1;
    this.stateData.lives = Math.min(5, this.stateData.lives + 1);
    this.stateData.score += 150;
    this.showFloatingText(powerup.x, powerup.y - 26, 'VIDA +1');
    this.emitState();
  }

  handleEnemyCollision(player, enemy) {
    if (!player.active || !enemy.active || this.finished || this.time.now < this.invulnerableUntil) return;
    if (player.body.velocity.y > 40 && player.y < enemy.y - 8) {
      enemy.disableBody(true, true);
      player.setVelocityY(-310);
      this.stateData.score += 100;
      this.showFloatingText(enemy.x, enemy.y - 24, '+100');
      this.emitState();
      return;
    }
    this.loseLife();
  }

  loseLife() {
    if (this.finished) return;
    this.stateData.lives = Math.max(0, this.stateData.lives - 1);
    if (this.stateData.lives === 0) {
      this.finished = true;
      this.player.setVelocity(0, 0);
      this.showOverlay('SIN VIDAS', 'Presioná ENTER para volver a empezar');
      this.input.keyboard.once('keydown-ENTER', () => this.restartGame());
    } else {
      const start = LEVELS[this.levelNumber].start;
      this.player.setPosition(start.x + 12, start.y);
      this.player.setVelocity(0, -220);
      this.invulnerableUntil = this.time.now + 1200;
      this.player.setAlpha(0.5);
      this.time.delayedCall(1200, () => this.player?.setAlpha(1));
      this.showFloatingText(this.player.x, this.player.y - 50, 'CUIDADO');
    }
    this.emitState();
  }

  completeLevel() {
    if (this.finished) return;
    this.finished = true;
    this.stateData.score += 250;
    if (!this.stateData.completedLevels.includes(this.levelNumber)) {
      this.stateData.completedLevels.push(this.levelNumber);
    }
    this.emitState();
    this.game.events.emit('achievement', {
      id: `level-${this.levelNumber}`,
      title: `Nivel ${this.levelNumber} completado`,
      detail: 'Llegaste a la bandera y terminaste el recorrido.'
    });

    if (this.levelNumber < 3) {
      this.showOverlay(`NIVEL ${this.levelNumber} COMPLETADO`, 'Presioná ENTER para continuar');
      this.input.keyboard.once('keydown-ENTER', () => {
        const next = this.levelNumber + 1;
        this.scene.start(`Level${next}`, { state: this.stateData });
      });
    } else {
      this.showOverlay('¡RUSTYBROS COMPLETADO!', 'Terminaste los tres niveles. Presioná ENTER para jugar otra vez.');
      this.input.keyboard.once('keydown-ENTER', () => this.restartGame());
      this.game.events.emit('game-completed', this.stateData);
    }
  }

  restartGame() {
    const state = { score: 0, level: 1, lives: 3, coins: 0, elapsedSeconds: 0, completedLevels: [], powerups: 0 };
    this.scene.start('Level1', { state });
  }

  showOverlay(title, subtitle) {
    const camera = this.cameras.main;
    const overlay = this.add.rectangle(camera.width / 2, camera.height / 2, 560, 150, 0x101827, 0.94);
    overlay.setStrokeStyle(2, 0x83c9a3, 0.9).setDepth(50).setScrollFactor(0);
    const heading = this.add.text(camera.width / 2, camera.height / 2 - 23, title, {
      fontFamily: 'Arial', fontSize: '24px', color: '#f4d28a', fontStyle: 'bold', align: 'center'
    }).setOrigin(0.5).setDepth(51).setScrollFactor(0);
    const hint = this.add.text(camera.width / 2, camera.height / 2 + 20, subtitle, {
      fontFamily: 'Arial', fontSize: '13px', color: '#dce6f4', align: 'center', wordWrap: { width: 500 }
    }).setOrigin(0.5).setDepth(51).setScrollFactor(0);
    this.overlayItems = [overlay, heading, hint];
  }

  showFloatingText(x, y, value) {
    const text = this.add.text(x, y, value, {
      fontFamily: 'Arial', fontSize: '17px', color: '#ffe29a', fontStyle: 'bold', stroke: '#18243a', strokeThickness: 4
    }).setOrigin(0.5).setDepth(30);
    this.tweens.add({ targets: text, y: y - 44, alpha: 0, duration: 850, onComplete: () => text.destroy() });
  }

  emitState() {
    this.game.events.emit('game-state', { ...this.stateData, completedLevels: [...this.stateData.completedLevels] });
  }
}
