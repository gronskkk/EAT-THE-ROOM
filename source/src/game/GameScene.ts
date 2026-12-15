import Phaser from 'phaser';
import { MAX_LEVEL, SESSION_SECONDS, START_RADIUS } from '../data/objects';
import { WORLD } from '../data/world';
import type { Category, GameBridge, HudState, LevelDef, RunSummary } from '../types';
import { BlackHole, createBlackHoleTextures } from './BlackHole';
import { createEffectTextures } from './EffectTextures';
import { FloatingTextManager } from './FloatingTextManager';
import { createObjectTextures } from './ObjectTextures';
import { ObjectManager } from './ObjectManager';
import { ParticleManager } from './ParticleManager';
import {
  clamp,
  damp,
  getGrowthProgress,
  getLevelDef,
  levelFromRadius,
} from './Physics';
import { createRoomBackground } from './RoomBackground';
import type { RoomObject } from './RoomObject';
import { coinsForScore, ScoreManager } from '../systems/ScoreManager';

export type SceneState = 'menu' | 'playing' | 'paused' | 'gameover';

interface Keys {
  W: Phaser.Input.Keyboard.Key;
  A: Phaser.Input.Keyboard.Key;
  S: Phaser.Input.Keyboard.Key;
  D: Phaser.Input.Keyboard.Key;
  UP: Phaser.Input.Keyboard.Key;
  LEFT: Phaser.Input.Keyboard.Key;
  DOWN: Phaser.Input.Keyboard.Key;
  RIGHT: Phaser.Input.Keyboard.Key;
}

const CATEGORY_COLORS: Record<Category, string> = {
  tiny: '#fff7d6',
  small: '#c8f7dc',
  medium: '#bdf3ff',
  large: '#ffe28a',
  massive: '#f5c2ff',
};

const CATEGORY_BURST: Record<Category, { implode: number; burst: number; ring: number; shake: number; kick: number; flare: number }> = {
  tiny: { implode: 4, burst: 4, ring: 0.62, shake: 0, kick: 0.018, flare: 0.28 },
  small: { implode: 6, burst: 6, ring: 0.7, shake: 0, kick: 0.026, flare: 0.34 },
  medium: { implode: 9, burst: 9, ring: 0.82, shake: 0, kick: 0.04, flare: 0.42 },
  large: { implode: 14, burst: 14, ring: 0.98, shake: 110, kick: 0.06, flare: 0.55 },
  massive: { implode: 22, burst: 22, ring: 1.18, shake: 230, kick: 0.085, flare: 0.7 },
};

/**
 * The single Phaser scene. It owns the diorama, the black hole, object
 * simulation and the 120-second run loop; DOM overlays live in ui/.
 */
export class GameScene extends Phaser.Scene {
  private bridge!: GameBridge;
  private hole!: BlackHole;
  private objects!: ObjectManager;
  private particles!: ParticleManager;
  private floaters!: FloatingTextManager;
  private scores = new ScoreManager();

  private state: SceneState = 'menu';
  private timeLeft = SESSION_SECONDS;
  private lastWholeSecond = SESSION_SECONDS;
  private elapsed = 0;

  private keys: Keys | null = null;
  private pointerKnown = false;
  private lastPointerMoveAt = -1e9;
  private touchDown = false;
  private touchOriginX = 0;
  private touchOriginY = 0;
  private touchX = 0;
  private touchY = 0;
  private wasKeyboard = false;
  /** Player-tunable control response multiplier (0.5…1.5). */
  private sensitivity = 1;

  // Smooth follow-camera with velocity look-ahead: the world starts moving
  // as soon as the hole does, long before it could ever reach a screen edge.
  private camCenterX: number = WORLD.start.x;
  private camCenterY: number = WORLD.start.y;

  private menuTime = 0;
  private ambientTimer = 0;
  private hudTimer = 0;
  private menuAmbientTimer = 0;

  constructor() {
    super({ key: 'GameScene' });
  }

  create(): void {
    this.bridge = this.registry.get('bridge') as GameBridge;
    if (!this.bridge) throw new Error('GameScene requires a bridge in the registry');

    // Generate every texture once, procedurally.
    createEffectTextures(this);
    createBlackHoleTextures(this);
    createObjectTextures(this);
    createRoomBackground(this);

    const skinId = (this.registry.get('skinId') as string) ?? 'classic';
    this.hole = new BlackHole(this, WORLD.start.x, WORLD.start.y, skinId);
    this.particles = new ParticleManager(this);
    this.floaters = new FloatingTextManager(this);
    this.objects = new ObjectManager(this, this.hole, {
      onCaptured: (obj) => this.handleCaptured(obj),
      onSwallowed: (obj) => this.handleSwallowed(obj),
      onDenied: (obj) => this.handleDenied(obj),
    });

    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD.width, WORLD.height);
    cam.setBackgroundColor('#7fb27a');

    this.keys = (this.input.keyboard?.addKeys('W,A,S,D,UP,LEFT,DOWN,RIGHT') as Keys | undefined) ?? null;
    this.input.keyboard?.addCapture(['UP', 'DOWN', 'LEFT', 'RIGHT']);

    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.on('pointermove', this.onPointerMove, this);
    this.input.on('pointerup', this.onPointerUp, this);
    this.input.on('pointerupoutside', this.onPointerUp, this);
    this.scale.on('resize', this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);

    this.enterMenu();
    this.bridge.onSceneReady(this);
  }

  // ── Input plumbing ──────────────────────────────────────────────────────
  private touchStickMaxRadius(): number {
    // A little more thumb travel than before gives finer speed control on phones.
    return clamp(Math.min(this.scale.width, this.scale.height) * 0.15, 52, 92);
  }

  /** Shows / moves / hides the on-screen virtual joystick for touch input. */
  private emitTouchStick(): void {
    if (!this.touchDown) {
      this.bridge?.onTouchStick(null);
      return;
    }
    const maxRadius = this.touchStickMaxRadius();
    let dx = this.touchX - this.touchOriginX;
    let dy = this.touchY - this.touchOriginY;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    this.bridge?.onTouchStick({
      originX: this.touchOriginX,
      originY: this.touchOriginY,
      knobX: this.touchOriginX + dx,
      knobY: this.touchOriginY + dy,
      maxRadius,
    });
  }

  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.state !== 'playing') return;
    if (pointer.wasTouch) {
      this.touchDown = true;
      this.pointerKnown = false;
      this.touchOriginX = pointer.x;
      this.touchOriginY = pointer.y;
      this.touchX = pointer.x;
      this.touchY = pointer.y;
      this.emitTouchStick();
    } else {
      this.pointerKnown = true;
      this.touchDown = false;
      this.lastPointerMoveAt = performance.now();
    }
  }

  private onPointerMove(pointer: Phaser.Input.Pointer): void {
    if (this.state !== 'playing') return;
    if (pointer.wasTouch) {
      if (!pointer.isDown) return;
      if (!this.touchDown) {
        this.touchDown = true;
        this.touchOriginX = pointer.x;
        this.touchOriginY = pointer.y;
      }
      this.touchX = pointer.x;
      this.touchY = pointer.y;
      this.emitTouchStick();
    } else {
      this.pointerKnown = true;
      this.lastPointerMoveAt = performance.now();
    }
  }

  private onPointerUp(pointer: Phaser.Input.Pointer): void {
    if (pointer.wasTouch) {
      this.touchDown = false;
      this.bridge?.onTouchStick(null);
    }
  }

  private handleResize(): void {
    this.objects?.refreshLayoutMode();
    if (this.state === 'menu') this.cameras.main.setZoom(this.computeBaseZoom() * 0.9);
  }

  private handleShutdown(): void {
    this.scale.off('resize', this.handleResize, this);
    this.input.off('pointerdown', this.onPointerDown, this);
    this.input.off('pointermove', this.onPointerMove, this);
    this.input.off('pointerup', this.onPointerUp, this);
    this.input.off('pointerupoutside', this.onPointerUp, this);
    this.bridge?.onTouchStick(null);
    this.particles?.destroy();
  }

  private resetInputState(): void {
    this.pointerKnown = false;
    this.touchDown = false;
    this.wasKeyboard = false;
    this.lastPointerMoveAt = -1e9;
    this.bridge?.onTouchStick(null);
    // Prevents a held WASD key from "sticking" after alt-tab / pause.
    this.input.keyboard?.resetKeys();
  }

  private readKeys(): { x: number; y: number } {
    const k = this.keys;
    if (!k) return { x: 0, y: 0 };
    const left = k.A.isDown || k.LEFT.isDown ? 1 : 0;
    const right = k.D.isDown || k.RIGHT.isDown ? 1 : 0;
    const up = k.W.isDown || k.UP.isDown ? 1 : 0;
    const down = k.S.isDown || k.DOWN.isDown ? 1 : 0;
    return { x: right - left, y: down - up };
  }

  // ── Public control surface (called by the app / UI) ─────────────────────
  get currentState(): SceneState {
    return this.state;
  }

  get selectedSkinId(): string {
    return this.hole?.skinId ?? 'classic';
  }

  setSkin(skinId: string): void {
    this.hole?.setSkin(skinId);
    this.registry.set('skinId', skinId);
    if (this.hole && (this.state === 'menu' || this.state === 'gameover')) {
      this.particles.ring(this.hole.x, this.hole.y, this.hole.skin.ringColor, this.hole.radius, this.hole.radius * 2.4, 0.55, 0.6);
    }
  }

  /** Applies the Settings → Sensitivity multiplier to mouse, keyboard and touch. */
  setSensitivity(value: number): void {
    this.sensitivity = clamp(value, 0.5, 1.5);
  }

  enterMenu(): void {
    this.tweens.resumeAll();
    this.state = 'menu';
    this.timeLeft = SESSION_SECONDS;
    this.elapsed = 0;
    this.menuTime = 0;
    this.menuAmbientTimer = 0;
    this.resetInputState();
    this.scores.reset();
    this.particles.clear();
    this.floaters.clear();
    this.hole.reset(WORLD.start.x, WORLD.start.y);
    this.hole.vx = 0;
    this.hole.vy = 0;
    this.objects.setupInitial(this.hole.x, this.hole.y, this.hole.radius);
    const cam = this.cameras.main;
    cam.setZoom(this.computeBaseZoom() * 0.9);
    this.camCenterX = WORLD.start.x;
    this.camCenterY = WORLD.start.y;
    cam.centerOn(this.camCenterX, this.camCenterY);
  }

  startSession(): void {
    this.tweens.resumeAll();
    this.state = 'playing';
    this.timeLeft = SESSION_SECONDS;
    this.lastWholeSecond = SESSION_SECONDS;
    this.elapsed = 0;
    this.hudTimer = 0;
    this.ambientTimer = 0;
    this.resetInputState();
    this.scores.reset();
    this.particles.clear();
    this.floaters.clear();
    this.hole.reset(WORLD.start.x, WORLD.start.y);
    this.objects.setupInitial(this.hole.x, this.hole.y, this.hole.radius);

    const cam = this.cameras.main;
    const baseZoom = this.computeBaseZoom();
    cam.setZoom(baseZoom);
    this.camCenterX = this.hole.x;
    this.camCenterY = this.hole.y;
    cam.centerOn(this.camCenterX, this.camCenterY);
    this.emitHud();
  }

  pauseGame(): void {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.hole.vx = 0;
    this.hole.vy = 0;
    this.resetInputState();
    this.tweens.pauseAll();
  }

  resumeGame(): void {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.resetInputState();
    this.tweens.resumeAll();
  }

  endToMenu(): void {
    this.enterMenu();
  }

  // ── Simulation update ───────────────────────────────────────────────────
  update(time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    if (dt <= 0) return;
    const rawTime = time / 1000;

    if (this.state === 'playing') {
      this.updatePlaying(dt, rawTime);
    } else if (this.state === 'menu') {
      this.updateMenu(dt, rawTime);
    } else if (this.state === 'gameover') {
      this.hole.updateVisual(dt);
      this.particles.update(dt);
      this.floaters.update(dt);
    }
    // 'paused' freezes everything.
  }

  private updateMenu(dt: number, _rawTime: number): void {
    this.menuTime += dt;
    const t = this.menuTime;
    // The hole idles in a lazy orbit while the camera drifts around the room.
    const tx = WORLD.start.x + Math.cos(t * 0.42) * 62 + Math.sin(t * 0.21) * 22;
    const ty = WORLD.start.y + Math.sin(t * 0.55) * 34;
    const odx = tx - this.hole.x;
    const ody = ty - this.hole.y;
    const odist = Math.hypot(odx, ody) || 1;
    const orbitPower = Math.min(0.4, odist / 150);
    this.hole.updateMotion(
      dt,
      { steerX: (odx / odist) * orbitPower, steerY: (ody / odist) * orbitPower, keyX: 0, keyY: 0 },
      WORLD.width,
      WORLD.height,
    );
    this.hole.updateVisual(dt);

    const cam = this.cameras.main;
    const desiredZoom = this.computeBaseZoom() * 0.9;
    cam.setZoom(damp(cam.zoom, desiredZoom, 2.2, dt));
    cam.centerOn(
      WORLD.start.x + Math.sin(t * 0.11) * 85,
      WORLD.start.y + 30 + Math.cos(t * 0.08) * 42,
    );

    this.menuAmbientTimer -= dt;
    if (this.menuAmbientTimer <= 0) {
      this.menuAmbientTimer = 0.13;
      this.particles.ambient(this.hole.x, this.hole.y, this.hole.radius, this.hole.skin.particleColors);
    }
    this.particles.update(dt);
    this.floaters.update(dt);
  }

  private updatePlaying(dt: number, rawTime: number): void {
    // Timer.
    this.elapsed += dt;
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.finishRun();
      return;
    }
    const whole = Math.ceil(this.timeLeft);
    let secondChanged = false;
    if (whole !== this.lastWholeSecond) {
      this.lastWholeSecond = whole;
      secondChanged = true;
      if (whole <= 10 && whole > 0) this.bridge.onTimerTick(whole);
    }

    // Steering input: WASD / arrows take priority, otherwise mouse / touch.
    const keyVec = this.readKeys();
    const keysDown = keyVec.x !== 0 || keyVec.y !== 0;
    if (keysDown) {
      this.wasKeyboard = true;
    } else if (this.wasKeyboard) {
      this.wasKeyboard = false;
      this.pointerKnown = false;
    }

    const cam = this.cameras.main;
    let steerX = 0;
    let steerY = 0;

    if (!keysDown) {
      if (this.touchDown) {
        // Floating virtual joystick: the drag vector from the touch-down point
        // sets direction and power. Lift the finger to coast to a stop.
        const dx = this.touchX - this.touchOriginX;
        const dy = this.touchY - this.touchOriginY;
        const dist = Math.hypot(dx, dy);
        const dead = 10;
        const maxR = this.touchStickMaxRadius();
        if (dist > dead) {
          const mag = clamp((dist - dead) / Math.max(1, maxR - dead), 0, 1);
          const power = Math.pow(mag, 0.95);
          steerX = (dx / dist) * power;
          steerY = (dy / dist) * power;
        }
      } else if (this.pointerKnown) {
        // Mouse steering: cursor offset from the hole gives direction & speed.
        // A tighter centre deadzone and shorter full-speed radius make small
        // corrections precise and big moves responsive on any screen size.
        // Input fades shortly after the mouse stops moving, so resting your
        // hand brings the hole to a smooth stop instead of endless drifting.
        const idleMs = 190;
        if (performance.now() - this.lastPointerMoveAt <= idleMs) {
          const pointer = this.input.activePointer;
          if (pointer) {
            const viewW = this.scale.width;
            const viewH = this.scale.height;
            const zoom = cam.zoom;
            const holeScreenX = viewW / 2 + (this.hole.x - this.camCenterX) * zoom;
            const holeScreenY = viewH / 2 + (this.hole.y - this.camCenterY) * zoom;
            const dx = pointer.x - holeScreenX;
            const dy = pointer.y - holeScreenY;
            const dist = Math.hypot(dx, dy);
            const minDim = Math.min(viewW, viewH);
            const dead = clamp(minDim * 0.055, 28, 58);
            const maxR = clamp(minDim * 0.255, 105, 220);
            if (dist > dead) {
              const mag = clamp((dist - dead) / Math.max(1, maxR - dead), 0, 1);
              const power = Math.pow(mag, 0.8);
              steerX = (dx / dist) * power;
              steerY = (dy / dist) * power;
            }
          }
        }
      }
    }

    this.hole.updateMotion(
      dt,
      { steerX, steerY, keyX: keyVec.x, keyY: keyVec.y, speedScale: this.sensitivity },
      WORLD.width,
      WORLD.height,
    );
    this.hole.updateVisual(dt);

    // Zoom out gently as the hole grows so bigger snacks stay in view.
    const growthZoom = clamp(Math.pow(START_RADIUS / Math.max(START_RADIUS, this.hole.radius), 0.3), 0.56, 1);
    const desiredZoom = this.computeBaseZoom() * growthZoom;
    cam.setZoom(damp(cam.zoom, desiredZoom, 2.1, dt));
    this.updateCameraRig(dt);

    this.objects.update(dt, rawTime);
    this.particles.update(dt);
    this.floaters.update(dt);

    const level = levelFromRadius(this.hole.radius);
    this.scores.update(dt, Math.max(this.hole.radius, this.hole.targetRadius * 0.9), level);

    // Ambient particles spiralling into the event horizon.
    this.ambientTimer -= dt;
    if (this.ambientTimer <= 0) {
      const compact = Math.min(this.scale.width, this.scale.height) < 540 || this.scale.width < 760;
      this.ambientTimer = compact ? 0.095 : 0.06;
      this.particles.ambient(
        this.hole.x,
        this.hole.y,
        this.hole.radius,
        this.hole.skin.particleColors,
      );
    }

    this.hudTimer -= dt;
    if (this.hudTimer <= 0 || secondChanged) {
      this.hudTimer = 0.05;
      this.emitHud();
    }
  }

  /**
   * Proactive follow camera. It starts scrolling the moment the hole moves
   * (no edge-pushing), leads slightly in the direction of travel and keeps
   * the hole comfortably near the middle of the screen.
   */
  private updateCameraRig(dt: number): void {
    const cam = this.cameras.main;
    const viewW = this.scale.width;
    const viewH = this.scale.height;
    const zoom = cam.zoom;
    const halfWorldW = viewW / (2 * zoom);
    const halfWorldH = viewH / (2 * zoom);

    // Look ahead by ~0.26 s of travel. Combined with the 5.2 smoothing rate
    // this leaves a subtle, pleasant lead on screen while moving and recentres
    // smoothly as soon as the hole slows down.
    const lookAhead = 0.26;
    const targetX = this.hole.x + this.hole.vx * lookAhead;
    const targetY = this.hole.y + this.hole.vy * lookAhead;

    const minX = Math.min(halfWorldW, WORLD.width / 2);
    const maxX = Math.max(halfWorldW, WORLD.width - halfWorldW);
    const minY = Math.min(halfWorldH, WORLD.height / 2);
    const maxY = Math.max(halfWorldH, WORLD.height - halfWorldH);

    const clampedTargetX = clamp(targetX, minX, maxX);
    const clampedTargetY = clamp(targetY, minY, maxY);
    this.camCenterX = clamp(damp(this.camCenterX, clampedTargetX, 5.2, dt), minX, maxX);
    this.camCenterY = clamp(damp(this.camCenterY, clampedTargetY, 5.2, dt), minY, maxY);
    cam.centerOn(this.camCenterX, this.camCenterY);
  }

  // ── Object callbacks ────────────────────────────────────────────────────
  private handleCaptured(obj: RoomObject): void {
    const hole = this.hole;
    hole.kick(0.014 + Math.min(0.025, obj.def.radius * 0.0002));
    this.particles.implode(
      hole.x,
      hole.y,
      hole.skin.particleColors,
      obj.def.category === 'tiny' || obj.def.category === 'small' ? 3 : 6,
      hole.radius * 1.42,
      0.38,
    );
    this.particles.ring(
      hole.x,
      hole.y,
      hole.skin.ringColor,
      hole.radius * (0.85 + Math.min(0.5, obj.def.radius / hole.radius * 0.2)),
      hole.radius * (1.35 + Math.min(0.6, obj.def.radius / hole.radius * 0.3)),
      0.3,
      0.32,
    );
  }

  private handleSwallowed(obj: RoomObject): void {
    const hole = this.hole;
    const def = obj.def;
    const category = def.category;
    const colors = hole.skin.particleColors;
    const fx = CATEGORY_BURST[category];

    const prevLevel = levelFromRadius(hole.targetRadius);
    const outcome = this.scores.registerEat(def);
    const newTarget = hole.addMass(def.mass);
    const newLevel = levelFromRadius(newTarget);
    const zoom = this.cameras.main.zoom;

    // Ring, flare, implosion and a burst of sparks around the hole.
    this.particles.ring(
      hole.x,
      hole.y,
      hole.skin.ringColor,
      hole.radius * 0.72,
      hole.radius * (1.45 + fx.ring),
      category === 'large' || category === 'massive' ? 0.55 : 0.42,
      0.52,
    );
    this.particles.flare(
      hole.x,
      hole.y,
      hole.skin.ringColor,
      hole.radius * (1.5 + fx.flare * 1.4),
      category === 'large' || category === 'massive' ? 0.36 : 0.26,
      0.22 + fx.flare * 0.25,
    );
    this.particles.implode(hole.x, hole.y, colors, fx.implode, hole.radius * 1.62, 0.56);
    this.particles.burst(hole.x, hole.y, colors, fx.burst, {
      speedMin: 60 + def.radius * 1.2,
      speedMax: 170 + def.radius * 3.2,
      lifeMin: 0.32,
      lifeMax: 0.72,
      sizeMin: Math.min(16, 4 + def.radius * 0.09),
      sizeMax: Math.min(26, 8 + def.radius * 0.16),
      sparkChance: category === 'tiny' || category === 'small' ? 0.22 : 0.42,
    });
    hole.kick(fx.kick);
    if (fx.shake > 0) this.cameras.main.shake(fx.shake, category === 'massive' ? 0.0065 : 0.0034);

    // Score popup (size is in screen pixels; the manager compensates for zoom).
    const label = `+${outcome.points}`;
    this.floaters.spawn(
      hole.x + (Math.random() - 0.5) * hole.radius * 0.7,
      hole.y - hole.radius * 0.9 - 16 / Math.max(0.35, zoom),
      label,
      CATEGORY_COLORS[category],
      zoom,
      {
        size: category === 'massive' ? 40 : category === 'large' ? 34 : category === 'medium' ? 30 : 26,
        life: category === 'massive' ? 0.95 : 0.75,
        drift: 22,
      },
    );

    this.bridge.onObjectEaten({
      x: hole.x,
      y: hole.y,
      points: outcome.points,
      combo: outcome.combo,
      category,
      radius: def.radius,
    });

    if (newLevel > prevLevel) this.triggerLevelUp(getLevelDef(newLevel));
    this.emitHud();
  }

  private handleDenied(obj: RoomObject): void {
    const hole = this.hole;
    const dx = obj.x - hole.x;
    const dy = obj.y - hole.y;
    const dist = Math.hypot(dx, dy) || 1;
    const px = hole.x + (dx / dist) * Math.min(dist, hole.radius + 10);
    const py = hole.y + (dy / dist) * Math.min(dist, hole.radius + 10);
    this.particles.ring(px, py, 0xd7e0ef, 10 + hole.radius * 0.12, 26 + hole.radius * 0.28, 0.3, 0.3);
    this.particles.burst(px, py, [0xd7e0ef, 0xffffff], 3, {
      speedMin: 25,
      speedMax: 80,
      lifeMin: 0.2,
      lifeMax: 0.4,
      sizeMin: 4,
      sizeMax: 8,
      sparkChance: 0,
    });
  }

  private triggerLevelUp(level: LevelDef): void {
    const hole = this.hole;
    this.particles.ring(hole.x, hole.y, 0xffffff, hole.radius * 0.7, hole.radius * 3.1, 0.75, 0.7);
    this.particles.ring(hole.x, hole.y, hole.skin.ringColor, hole.radius * 0.6, hole.radius * 2.3, 0.6, 0.75);
    this.particles.flare(hole.x, hole.y, 0xfff3c4, hole.radius * 3.2, 0.5, 0.42);
    this.particles.burst(hole.x, hole.y, [0xffffff, 0xfde68a, 0xf0abfc, ...hole.skin.particleColors], 26, {
      speedMin: 120,
      speedMax: 360,
      lifeMin: 0.55,
      lifeMax: 1.15,
      sizeMin: 8,
      sizeMax: 22,
      sparkChance: 0.5,
    });
    this.cameras.main.shake(160, 0.0035);
    this.bridge.onLevelUp(level);
  }

  private finishRun(): void {
    this.state = 'gameover';
    this.hole.vx = 0;
    this.hole.vy = 0;
    this.resetInputState();

    const level = levelFromRadius(this.hole.targetRadius);
    this.scores.update(0, Math.max(this.hole.radius, this.hole.targetRadius), level);
    const colors = this.hole.skin.particleColors;
    this.particles.burst(this.hole.x, this.hole.y, [...colors, 0xffffff, 0xfde68a], 38, {
      speedMin: 90,
      speedMax: 400,
      lifeMin: 0.5,
      lifeMax: 1.2,
      sizeMin: 9,
      sizeMax: 24,
      sparkChance: 0.45,
    });
    this.particles.ring(this.hole.x, this.hole.y, this.hole.skin.ringColor, this.hole.radius * 0.6, this.hole.radius * 2.6, 0.75, 0.7);
    this.particles.implode(this.hole.x, this.hole.y, colors, 10, this.hole.radius * 1.7, 0.7);
    this.cameras.main.shake(180, 0.004);

    const summary: RunSummary = {
      score: this.scores.score,
      objectsEaten: this.scores.objectsEaten,
      maxRadius: Math.round(Math.max(this.scores.maxRadius, this.hole.targetRadius)),
      maxLevel: Math.min(MAX_LEVEL, Math.max(this.scores.maxLevel, level)),
      bestCombo: this.scores.bestCombo,
      coinsEarned: coinsForScore(this.scores.score),
      duration: SESSION_SECONDS,
    };
    this.bridge.onGameOver(summary);
  }

  private emitHud(): void {
    const progress = getGrowthProgress(this.hole.radius);
    const state: HudState = {
      score: this.scores.score,
      mass: Math.floor(this.hole.mass),
      radius: this.hole.radius,
      level: progress.level,
      progress: progress.progress,
      progressCurrent: progress.current,
      progressSpan: progress.span,
      timeLeft: this.timeLeft,
      combo: this.scores.combo,
      comboTimer: this.scores.comboTimer,
      nextTitle: progress.nextTitle,
    };
    this.bridge.onHud(state);
  }

  private computeBaseZoom(): number {
    const minDim = Math.min(this.scale.width, this.scale.height);
    return clamp(minDim / 720, 0.62, 1.12);
  }
}
