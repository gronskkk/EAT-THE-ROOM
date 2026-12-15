import type { HudState, LevelDef, RunResult, SaveData, TouchStickState } from '../types';
import { t, type Locale } from '../i18n';
import { GameHUD } from './GameHUD';
import { GameOver } from './GameOver';
import { MainMenu } from './MainMenu';
import { SettingsPanel } from './Settings';
import { Shop } from './Shop';
import type { UIActions } from './UIActions';
import { releaseFocus } from './a11y';
import { icon } from './icons';

type BaseScreen = 'loading' | 'none' | 'menu' | 'hud' | 'gameover' | 'pause';
type ModalName = 'shop' | 'settings' | null;

function setElActive(el: HTMLElement, active: boolean): void {
  if (!active) releaseFocus(el);
  el.classList.toggle('active', active);
  el.inert = !active;
  el.setAttribute('aria-hidden', String(!active));
}

/**
 * Owns every DOM overlay: loading, menu, HUD, pause, results, shop, settings,
 * touch joystick, toasts. Keeps the Phaser scene decoupled from interface markup.
 */
export class UIController {
  readonly root: HTMLElement;
  private actions: UIActions;
  private loadingEl: HTMLElement;
  private pauseEl: HTMLElement;
  private toastLayer: HTMLElement;
  private touchStickEl: HTMLElement;
  private touchStickBase: HTMLElement;
  private touchStickKnob: HTMLElement;

  readonly menu: MainMenu;
  readonly hud: GameHUD;
  readonly gameover: GameOver;
  readonly shop: Shop;
  readonly settings: SettingsPanel;

  private base: BaseScreen = 'loading';
  private modal: ModalName = null;
  private toastTimer: number | null = null;

  constructor(root: HTMLElement, actions: UIActions) {
    this.root = root;
    this.actions = actions;

    // Loading splash (uses the current locale; Russian by default).
    this.loadingEl = document.createElement('div');
    this.loadingEl.id = 'screen-loading';
    this.loadingEl.className = 'screen loading-screen active';
    this.loadingEl.setAttribute('role', 'status');
    this.loadingEl.setAttribute('aria-label', t('loading.aria'));
    this.loadingEl.innerHTML = `
      <div class="loading-inner">
        <div class="loading-orb" aria-hidden="true">
          <span class="loading-glow"></span>
          <span class="loading-swirl"></span>
          <span class="loading-core"></span>
        </div>
        <div class="loading-title" data-loading-title></div>
        <div class="loading-sub">${t('loading.sub')}</div>
      </div>
    `;

    this.menu = new MainMenu(actions);
    this.hud = new GameHUD(actions);
    this.gameover = new GameOver(actions);
    this.shop = new Shop(actions);
    this.settings = new SettingsPanel(actions);

    // Pause overlay.
    this.pauseEl = document.createElement('section');
    this.pauseEl.id = 'screen-pause';
    this.pauseEl.className = 'screen overlay-screen pause-screen';
    this.pauseEl.innerHTML = this.pauseMarkup();
    this.pauseEl.addEventListener('click', (event) => {
      const target = (event.target as HTMLElement).closest<HTMLElement>('[data-action]');
      if (!target) return;
      switch (target.dataset.action) {
        case 'resume':
          this.actions.onResume();
          break;
        case 'pause-settings':
          this.actions.onSettingsOpen();
          break;
        case 'quit':
          this.actions.onQuit();
          break;
      }
    });

    // On-screen floating joystick (touch only, pointer-events: none).
    this.touchStickEl = document.createElement('div');
    this.touchStickEl.className = 'touch-stick';
    this.touchStickEl.setAttribute('aria-hidden', 'true');
    this.touchStickEl.innerHTML = '<span class="touch-stick-base"></span><span class="touch-stick-knob"></span>';
    this.touchStickBase = this.touchStickEl.querySelector('.touch-stick-base') as HTMLElement;
    this.touchStickKnob = this.touchStickEl.querySelector('.touch-stick-knob') as HTMLElement;

    this.toastLayer = document.createElement('div');
    this.toastLayer.id = 'toast-layer';
    this.toastLayer.className = 'toast-layer';
    this.toastLayer.setAttribute('aria-live', 'polite');

    // One click sound for every enabled button (capture phase, before actions).
    this.root.addEventListener(
      'click',
      (event) => {
        const button = (event.target as Element | null)?.closest?.('button');
        if (button && !button.disabled) this.actions.onUiSound();
      },
      true,
    );

    root.replaceChildren(
      this.loadingEl,
      this.menu.root,
      this.hud.root,
      this.touchStickEl,
      this.gameover.root,
      this.pauseEl,
      this.shop.root,
      this.settings.root,
      this.toastLayer,
    );
    this.apply();
  }

  private pauseMarkup(): string {
    this.pauseEl.setAttribute('aria-label', t('pause.aria'));
    return `
      <div class="overlay-backdrop"></div>
      <div class="panel pause-panel" role="dialog" aria-modal="true" aria-labelledby="pause-title">
        <div class="pause-badge" aria-hidden="true">${icon('pause', 28)}</div>
        <p class="eyebrow">${t('pause.eyebrow')}</p>
        <h2 class="panel-title pause-title" id="pause-title">${t('pause.title')}</h2>
        <p class="pause-sub">${t('pause.sub')}</p>
        <div class="pause-actions">
          <button class="btn btn-primary pause-btn" type="button" data-action="resume">
            ${icon('play', 22)}<span>${t('pause.resume')}</span>
          </button>
          <button class="btn btn-glass pause-btn" type="button" data-action="pause-settings">
            ${icon('settings', 21)}<span>${t('pause.settings')}</span>
          </button>
          <button class="btn btn-ghost pause-btn" type="button" data-action="quit">
            ${icon('home', 21)}<span>${t('pause.quit')}</span>
          </button>
        </div>
        <p class="pause-note">${t('pause.note')}</p>
      </div>
    `;
  }

  private apply(): void {
    const modalOpen = this.modal !== null;
    setElActive(this.loadingEl, this.base === 'loading');

    this.menu.setActive(this.base === 'menu');
    this.menu.root.inert = modalOpen || this.base !== 'menu';

    this.hud.setActive(this.base === 'hud');
    this.hud.root.inert = modalOpen || this.base !== 'hud';

    this.gameover.setActive(this.base === 'gameover');
    this.gameover.root.inert = modalOpen || this.base !== 'gameover';

    setElActive(this.pauseEl, this.base === 'pause');
    this.pauseEl.inert = modalOpen || this.base !== 'pause';

    this.shop.setActive(this.modal === 'shop');
    this.settings.setActive(this.modal === 'settings');
  }

  get hasModal(): boolean {
    return this.modal !== null;
  }

  get modalName(): ModalName {
    return this.modal;
  }

  get baseScreen(): BaseScreen {
    return this.base;
  }

  // ── Base screens ────────────────────────────────────────────────────────
  private updateLoadingTitle(): void {
    const titleEl = this.loadingEl.querySelector('[data-loading-title]');
    if (titleEl) titleEl.textContent = t('meta.title');
  }

  showMenu(save: SaveData): void {
    this.updateLoadingTitle();
    this.base = 'menu';
    this.modal = null;
    this.menu.update(save);
    this.updateTouchStick(null);
    this.apply();
  }

  showHud(): void {
    this.base = 'hud';
    this.modal = null;
    this.hud.reset();
    this.apply();
  }

  showPause(): void {
    this.base = 'pause';
    this.modal = null;
    this.updateTouchStick(null);
    this.apply();
  }

  resumeHud(): void {
    this.base = 'hud';
    this.modal = null;
    this.apply();
  }

  showGameOver(result: RunResult): void {
    this.base = 'gameover';
    this.modal = null;
    this.updateTouchStick(null);
    this.gameover.show(result);
    this.apply();
  }

  // ── Modals ──────────────────────────────────────────────────────────────
  openShop(save: SaveData): void {
    this.modal = 'shop';
    this.shop.refreshLanguage();
    this.shop.update(save);
    this.apply();
  }

  refreshShop(save: SaveData): void {
    this.shop.update(save);
  }

  openSettings(save: SaveData): void {
    this.modal = 'settings';
    this.settings.refresh(save);
    this.apply();
  }

  refreshSettings(save: SaveData): void {
    this.settings.refresh(save);
  }

  closeModal(): void {
    if (this.modal === null) return;
    this.modal = null;
    this.apply();
  }

  refreshMenu(save: SaveData): void {
    this.menu.update(save);
  }

  shakeSkin(skinId: string): void {
    this.shop.shakeSkin(skinId);
  }

  /**
   * Applies a new interface language to every overlay immediately, keeping
   * the currently open modal (settings) open and focused.
   */
  applyLanguage(save: SaveData, focusLang?: Locale): void {
    this.updateLoadingTitle();
    this.menu.update(save);
    this.hud.refreshLanguage();
    this.gameover.refreshLanguage();
    this.shop.refreshLanguage();
    if (this.modal === 'shop') this.shop.update(save);
    this.settings.rebuild(save);
    this.pauseEl.innerHTML = this.pauseMarkup();
    this.apply();
    if (focusLang) this.settings.focusLanguageOption(focusLang);
  }

  // ── In-game widgets ─────────────────────────────────────────────────────
  updateHud(state: HudState): void {
    this.hud.update(state);
  }

  showLevelUp(level: LevelDef): void {
    this.hud.showLevelUp(level);
  }

  updateTouchStick(stick: TouchStickState | null): void {
    if (!stick) {
      this.touchStickEl.classList.remove('active');
      return;
    }
    const baseRadius = stick.maxRadius + 22;
    this.touchStickBase.style.width = `${baseRadius * 2}px`;
    this.touchStickBase.style.height = `${baseRadius * 2}px`;
    this.touchStickBase.style.marginLeft = `${-baseRadius}px`;
    this.touchStickBase.style.marginTop = `${-baseRadius}px`;
    this.touchStickBase.style.transform = `translate3d(${stick.originX}px, ${stick.originY}px, 0)`;
    this.touchStickKnob.style.transform = `translate3d(${stick.knobX}px, ${stick.knobY}px, 0)`;
    this.touchStickEl.classList.add('active');
  }

  showToast(message: string, kind: 'info' | 'success' | 'warn' | 'error' = 'info', iconName = 'sparkle'): void {
    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    const toast = document.createElement('div');
    toast.className = `toast toast-${kind}`;
    toast.innerHTML = `${icon(iconName, 20)}<span></span>`;
    const span = toast.querySelector('span');
    if (span) span.textContent = message;
    this.toastLayer.replaceChildren(toast);
    window.requestAnimationFrame(() => toast.classList.add('show'));
    this.toastTimer = window.setTimeout(() => {
      toast.classList.remove('show');
      toast.classList.add('hide');
      this.toastTimer = window.setTimeout(() => {
        toast.remove();
        this.toastTimer = null;
      }, 280);
    }, 2100);
  }
}
