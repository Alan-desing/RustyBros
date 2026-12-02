export function createEnemyTexture(scene) {
  if (scene.textures.exists('rusty-enemy')) return;
  const graphics = scene.make.graphics({ x: 0, y: 0, add: false });
  graphics.fillStyle(0xd66b73, 1);
  graphics.fillRoundedRect(2, 6, 34, 26, 9);
  graphics.fillStyle(0xffe8dc, 1);
  graphics.fillCircle(13, 16, 4);
  graphics.fillCircle(25, 16, 4);
  graphics.fillStyle(0x1a1d2c, 1);
  graphics.fillCircle(14, 16, 2);
  graphics.fillCircle(24, 16, 2);
  graphics.fillRect(8, 30, 8, 4);
  graphics.fillRect(23, 30, 8, 4);
  graphics.generateTexture('rusty-enemy', 38, 36);
  graphics.destroy();
}

export function createEnemy(scene, x, y, minX, maxX) {
  createEnemyTexture(scene);
  const enemy = scene.physics.add.sprite(x, y, 'rusty-enemy');
  enemy.setCollideWorldBounds(true);
  enemy.setBounce(1, 0);
  enemy.setVelocityX(-75);
  enemy.setDepth(4);
  enemy.patrol = { minX, maxX };
  return enemy;
}
