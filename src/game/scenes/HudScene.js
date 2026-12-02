import Phaser from 'phaser';

export class HudScene extends Phaser.Scene {
  constructor() {
    super({ key: 'HudScene' });
  }

  create(data) {
    const width = this.scale.width;
    const panel = this.add.rectangle(width / 2, 28, width - 28, 42, 0x101827, 0.88);
    panel.setStrokeStyle(1, 0x43516e, 0.8);
    panel.setScrollFactor(0);
    panel.setDepth(100);

    this.scoreText = this.add.text(28, 17, 'PUNTOS 0000', {
      fontFamily: 'Arial', fontSize: '13px', color: '#f6d68d', fontStyle: 'bold'
    }).setScrollFactor(0).setDepth(101);
    this.livesText = this.add.text(240, 17, 'VIDAS 3', {
      fontFamily: 'Arial', fontSize: '13px', color: '#ffc4cb', fontStyle: 'bold'
    }).setScrollFactor(0).setDepth(101);
    this.coinsText = this.add.text(370, 17, 'MONEDAS 0', {
      fontFamily: 'Arial', fontSize: '13px', color: '#f6d68d', fontStyle: 'bold'
    }).setScrollFactor(0).setDepth(101);
    this.levelText = this.add.text(width - 170, 17, 'NIVEL 1 / 3', {
      fontFamily: 'Arial', fontSize: '13px', color: '#b8c8ff', fontStyle: 'bold'
    }).setScrollFactor(0).setDepth(101);
    this.timeText = this.add.text(width - 70, 17, '00:00', {
      fontFamily: 'Arial', fontSize: '13px', color: '#d7e1f3', fontStyle: 'bold'
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(101);

    this.updateState(data.state || {});
    this.stateHandler = (state) => this.updateState(state);
    this.game.events.on('game-state', this.stateHandler);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off('game-state', this.stateHandler);
    });
  }

  updateState(state) {
    const minutes = Math.floor((state.elapsedSeconds || 0) / 60).toString().padStart(2, '0');
    const seconds = ((state.elapsedSeconds || 0) % 60).toString().padStart(2, '0');
    this.scoreText?.setText(`PUNTOS ${String(state.score || 0).padStart(4, '0')}`);
    this.livesText?.setText(`VIDAS ${state.lives ?? 3}`);
    this.coinsText?.setText(`MONEDAS ${state.coins || 0}`);
    this.levelText?.setText(`NIVEL ${state.level || 1} / 3`);
    this.timeText?.setText(`${minutes}:${seconds}`);
  }
}
