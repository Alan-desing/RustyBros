export function createCollectibleTextures(scene) {
  if (!scene.textures.exists('rusty-coin')) {
    const coin = scene.make.graphics({ x: 0, y: 0, add: false });
    coin.fillStyle(0xf5c45d, 1);
    coin.fillCircle(12, 12, 10);
    coin.lineStyle(2, 0xffedb4, 1);
    coin.strokeCircle(12, 12, 7);
    coin.generateTexture('rusty-coin', 24, 24);
    coin.destroy();
  }

  if (!scene.textures.exists('rusty-powerup')) {
    const power = scene.make.graphics({ x: 0, y: 0, add: false });
    power.fillStyle(0x7c78ed, 1);
    power.fillCircle(14, 14, 12);
    power.fillStyle(0xc8f7dc, 1);
    power.fillCircle(14, 14, 5);
    power.generateTexture('rusty-powerup', 28, 28);
    power.destroy();
  }
}
