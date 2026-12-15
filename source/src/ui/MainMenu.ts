import { SKINS } from '../data/skins';
import type { SaveData } from '../types';
import { getLocale, t } from '../i18n';
import type { UIActions } from './UIActions';
import { releaseFocus } from './a11y';
import { formatCoins, formatScore } from './format';
import { icon } from './icons';

export class MainMenu {
  readonly root: HTMLElement;
  private actions: UIActions;

  constructor(actions: UIActions) {
    this.actions = actions;
    this.root = document.createElement('section');
    this.root.id = 'screen-menu';
    this.root.className = 'screen menu-screen';

    this.root.addEventListener('click', (event) => {
      const target = (event.target as HTMLElement).closest<HTMLElement>('[data-action]');
      if (!target) return;
      switch (target.dataset.action) {
        case 'play':
          this.actions.onPlay();
          break;
        case 'settings':
          this.actions.onSettingsOpen();
          break;
        case 'shop':
          this.actions.onShopOpen();
          break;
      }
    });
  }

  /** Renders the whole menu in the current language and refreshes scores/coins. */
  update(save: SaveData): void {
    const isRu = getLocale() === 'ru';
    const canBuySomething = SKINS.some((skin) => !save.ownedSkins.includes(skin.id) && save.coins >= skin.price);

    const logoMarkup = isRu
      ? `<span class="logo-row logo-row-top"><span class="logo-eat">СЪЕШЬ</span></span>
         <span class="logo-row logo-row-bottom"><span class="logo-room">КОМНАТУ</span></span>`
      : `<span class="logo-row logo-row-top"><span class="logo-eat">EAT</span><span class="logo-the">THE</span></span>
         <span class="logo-row logo-row-bottom"><span class="logo-room">ROOM</span></span>`;

    this.root.setAttribute('aria-label', t('menu.aria'));
    this.root.innerHTML = `
      <div class="menu-aurora menu-aurora-a" aria-hidden="true"></div>
      <div class="menu-aurora menu-aurora-b" aria-hidden="true"></div>
      <div class="menu-aurora menu-aurora-c" aria-hidden="true"></div>
      <div class="menu-sparkles" aria-hidden="true"></div>

      <div class="menu-topbar">
        <div class="coin-chip" title="${t('menu.coinsTitle')}">
          <span class="coin-glyph">${icon('coin', 20)}</span>
          <span class="coin-value" data-coins>${formatCoins(save.coins)}</span>
        </div>
      </div>

      <div class="menu-content">
        <div class="logo-wrap">
          <div class="logo-orb" aria-hidden="true">
            <span class="orb-glow"></span>
            <span class="orb-ring"></span>
            <span class="orb-swirl"></span>
            <span class="orb-core"></span>
          </div>
          <h1 class="logo" aria-label="${t('brand.title')}">
            ${logoMarkup}
          </h1>
          <p class="menu-tagline">${t('menu.taglineHtml')}</p>
        </div>

        <div class="menu-actions">
          <button class="btn btn-play" type="button" data-action="play" aria-label="${t('menu.playAria')}">
            <span class="btn-play-icon">${icon('play', 30)}</span>
            <span class="btn-play-copy">
              <strong>${t('menu.play')}</strong>
              <small class="play-sub-full">${t('menu.playSub')}</small>
              <small class="play-sub-short">${t('menu.playSubShort')}</small>
            </span>
            <span class="btn-play-arrow">${icon('arrowRight', 24)}</span>
          </button>

          <div class="best-pill" aria-label="${t('menu.bestAria')}">
            <span class="best-label">${icon('trophy', 19)}<span>${t('menu.best')}</span></span>
            <strong class="best-value" data-best>${formatScore(save.bestScore)}</strong>
          </div>

          <div class="menu-secondary">
            <button class="btn btn-glass menu-secondary-btn" type="button" data-action="settings">
              ${icon('settings', 21)}<span>${t('menu.settings')}</span>
            </button>
            <button class="btn btn-glass menu-secondary-btn" type="button" data-action="shop">
              ${icon('shop', 21)}<span>${t('menu.shop')}</span>${canBuySomething ? '<i class="shop-dot"></i>' : ''}
            </button>
          </div>
        </div>

        <p class="menu-footnote"><span class="footnote-dot"></span> ${t('menu.footnote')}</p>
      </div>
    `;
  }

  setActive(active: boolean): void {
    if (!active) releaseFocus(this.root);
    this.root.classList.toggle('active', active);
    this.root.inert = !active;
    this.root.setAttribute('aria-hidden', String(!active));
  }
}
