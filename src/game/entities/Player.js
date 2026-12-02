export function createPlayerTextures(scene) {
  if (!scene.textures.exists('rusty-hero')) {
    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 48;
    const context = canvas.getContext('2d');

    for (let frame = 0; frame < 3; frame += 1) {
      const offset = frame * 32;
      context.fillStyle = '#f4c7a1';
      context.fillRect(offset + 9, 3, 14, 13);
      context.fillStyle = '#f0b34b';
      context.fillRect(offset + 7, 15, 18, 18);
      context.fillStyle = '#29345b';
      context.fillRect(offset + 8, 31, 7, 12 + (frame === 1 ? -3 : 0));
      context.fillRect(offset + 18, 31, 7, 12 + (frame === 2 ? -3 : 0));
      context.fillStyle = '#17213d';
      context.fillRect(offset + 17, 7, 2, 2);
      context.fillStyle = '#e8795a';
      context.fillRect(offset + 5, 18 + (frame === 1 ? -2 : 0), 4, 12);
      context.fillRect(offset + 23, 18 + (frame === 2 ? -2 : 0), 4, 12);
    }

    scene.textures.addSpriteSheet('rusty-hero', canvas, { frameWidth: 32, frameHeight: 48 });
  }

  if (!scene.anims.exists('hero-run')) {
    scene.anims.create({
      key: 'hero-run',
      frames: scene.anims.generateFrameNumbers('rusty-hero', { start: 0, end: 2 }),
      frameRate: 9,
      repeat: -1
    });
  }
}

export function createPlayer(scene, x, y) {
  createPlayerTextures(scene);
  const player = scene.physics.add.sprite(x, y, 'rusty-hero', 0);
  player.setCollideWorldBounds(true);
  player.setBounce(0.04);
  player.setDepth(5);
  player.body.setSize(18, 42).setOffset(7, 4);
  return player;
}
