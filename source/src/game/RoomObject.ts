import Phaser from 'phaser';
import type { ObjectDef } from '../types';
import { OBJECT_TEXTURE_PADDING, OBJECT_TEXTURE_SIZE, objectTextureKey } from './ObjectTextures';

export type RoomObjectState = 'spawning' | 'idle' | 'pulled' | 'consuming';

/**
 * One snack in the room. Position, velocity and state are simulated by
 * ObjectManager; this class only owns the sprite and its metadata.
 */
export class RoomObject extends Phaser.GameObjects.Image {
  readonly def: ObjectDef;
  readonly radius: number;
  readonly baseScale: number;
  readonly baseRotation: number;
  readonly seed: number;

  state: RoomObjectState = 'spawning';
  vx = 0;
  vy = 0;
  wobble = 0;
  deniedCooldown = 0;

  // Swallow animation state.
  consumeT = 0;
  consumeTotal = 0.3;
  captureDist = 0;
  captureAngle = 0;
  spinDir = 1;

  spawnTween: Phaser.Tweens.Tween | null = null;

  constructor(scene: Phaser.Scene, def: ObjectDef, x: number, y: number, rotation: number) {
    super(scene, x, y, objectTextureKey(def.id));
    this.def = def;
    this.radius = def.radius;
    this.baseScale = (def.radius * 2 * OBJECT_TEXTURE_PADDING) / OBJECT_TEXTURE_SIZE;
    this.baseRotation = rotation;
    this.seed = Math.floor(Math.random() * 10000);
    scene.add.existing(this);
    this.setOrigin(0.5, 0.5);
    this.setDepth(20 + y * 0.01);
    this.setRotation(rotation);
    this.setScale(this.baseScale);
    this.setAlpha(1);
  }

  get isCaptured(): boolean {
    return this.state === 'consuming';
  }
}
