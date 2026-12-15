import Phaser from 'phaser';

interface FloatItem {
  text: Phaser.GameObjects.Text;
  active: boolean;
  life: number;
  total: number;
  startX: number;
  startY: number;
  driftX: number;
  baseScale: number;
  alpha: number;
}

const POOL_SIZE = 22;

/** Pooled "+points" popups that live in the world but keep a readable screen size. */
export class FloatingTextManager {
  private items: FloatItem[] = [];

  constructor(scene: Phaser.Scene) {
    for (let i = 0; i < POOL_SIZE; i += 1) {
      const text = scene.add
        .text(0, 0, '', {
          fontFamily: '"Fredoka", "Nunito", sans-serif',
          fontSize: '30px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#22133f',
          strokeThickness: 7,
        })
        .setOrigin(0.5)
        .setDepth(1320)
        .setVisible(false)
        .setResolution(2);
      text.setShadow(0, 5, 'rgba(10, 4, 28, 0.5)', 4);
      this.items.push({
        text,
        active: false,
        life: 0,
        total: 1,
        startX: 0,
        startY: 0,
        driftX: 0,
        baseScale: 1,
        alpha: 1,
      });
    }
  }

  spawn(
    x: number,
    y: number,
    message: string,
    color: string,
    cameraZoom: number,
    opts: { size?: number; life?: number; drift?: number; alpha?: number } = {},
  ): void {
    let slot: FloatItem | null = null;
    for (const item of this.items) {
      if (!item.active) {
        slot = item;
        break;
      }
    }
    if (!slot) {
      // Recycle the oldest-looking one (first in the pool).
      slot = this.items[0];
    }
    const total = opts.life ?? 0.85;
    slot.active = true;
    slot.life = total;
    slot.total = total;
    slot.startX = x;
    slot.startY = y;
    slot.driftX = (Math.random() - 0.5) * (opts.drift ?? 26);
    slot.baseScale = Math.max(0.75, Math.min(2.8, 1 / Math.max(0.3, cameraZoom)));
    slot.alpha = opts.alpha ?? 1;
    slot.text
      .setText(message)
      .setColor(color)
      .setFontSize(Math.round(opts.size ?? 30))
      .setPosition(x, y)
      .setAlpha(1)
      .setScale(slot.baseScale * 0.5)
      .setVisible(true);
  }

  update(dt: number): void {
    for (const item of this.items) {
      if (!item.active) continue;
      item.life -= dt;
      if (item.life <= 0) {
        item.active = false;
        item.text.setVisible(false);
        continue;
      }
      const t = 1 - item.life / item.total;
      const easeOut = 1 - Math.pow(1 - t, 2.2);
      const pop = t < 0.18 ? 0.55 + (t / 0.18) * 0.55 : 1.1 - Math.min(0.1, (t - 0.18) * 0.2);
      item.text.setPosition(item.startX + item.driftX * easeOut, item.startY - 78 * easeOut);
      item.text.setAlpha(item.alpha * (1 - Math.pow(t, 2.4)));
      item.text.setScale(item.baseScale * pop);
    }
  }

  clear(): void {
    for (const item of this.items) {
      item.active = false;
      item.text.setVisible(false);
    }
  }
}
