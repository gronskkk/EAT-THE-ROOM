import { SKINS } from '../data/skins';
import { coinWord, skinDescription, skinName, t } from '../i18n';
import type { SaveData, SkinDef } from '../types';
import type { UIActions } from './UIActions';
import { releaseFocus } from './a11y';
import { formatCoins } from './format';
import { icon } from './icons';

export class Shop {
  readonly root: HTMLElement;
  private actions: UIActions;
  private grid!: HTMLElement;
  private coinsEl!: HTMLElement;
  private closeBtn!: HTMLButtonElement;

  constructor(actions: UIActions) {
    this.actions = actions;
    this.root = document.createElement('div');
    this.root.id = 'modal-shop';
    this.root.className = 'modal-layer';

    this.root.addEventListener('click', (event) => {
      const target = (event.target as HTMLElement).closest<HTMLElement>('[data-action], [data-skin-id]');
      if (!target) return;
      if (target.dataset.action === 'close-shop') {
        this.actions.onShopClose();
        return;
      }
      const skinId = target.dataset.skinId;
      if (skinId && !(target as HTMLButtonElement).disabled) {
        this.actions.onBuyOrSelectSkin(skinId);
      }
    });
    this.buildChrome();
  }

  /** Rebuilds static, localized shop chrome (called on init and language change). */
  private buildChrome(): void {
    this.root.setAttribute('aria-label', t('shop.aria'));
    this.root.innerHTML = `
      <div class="modal-backdrop" data-action="close-shop"></div>
      <div class="panel shop-panel" role="dialog" aria-modal="true" aria-labelledby="shop-title">
        <header class="modal-head">
          <div class="modal-head-copy">
            <p class="eyebrow">${t('shop.eyebrow')}</p>
            <h2 class="panel-title modal-title" id="shop-title">${t('shop.title')}</h2>
          </div>
          <div class="modal-head-right">
            <div class="coin-chip" title="${t('menu.coinsTitle')}">
              <span class="coin-glyph">${icon('coin', 20)}</span>
              <strong data-shop-coins>0</strong>
            </div>
            <button class="icon-btn modal-close" type="button" data-action="close-shop" aria-label="${t('shop.close')}">
              ${icon('close', 22)}
            </button>
          </div>
        </header>
        <p class="modal-sub">${t('shop.sub')}</p>
        <div class="shop-grid" data-shop-grid></div>
        <p class="shop-note">${icon('coin', 15)}<span>${t('shop.note')}</span></p>
      </div>
    `;
    this.grid = this.root.querySelector('[data-shop-grid]') as HTMLElement;
    this.coinsEl = this.root.querySelector('[data-shop-coins]') as HTMLElement;
    this.closeBtn = this.root.querySelector('.modal-close') as HTMLButtonElement;
  }

  refreshLanguage(): void {
    this.buildChrome();
  }

  update(save: SaveData): void {
    this.coinsEl.textContent = formatCoins(save.coins);
    this.grid.innerHTML = SKINS.map((skin) => this.renderCard(skin, save)).join('');
  }

  private renderCard(skin: SkinDef, save: SaveData): string {
    const owned = save.ownedSkins.includes(skin.id);
    const selected = save.selectedSkin === skin.id;
    const affordable = save.coins >= skin.price;
    const name = skinName(skin.id);
    const description = skinDescription(skin.id);

    let buttonClass = 'btn skin-btn';
    let buttonContent = '';
    let disabled = false;
    let ariaLabel = '';
    let statusTag = '';

    if (selected) {
      buttonClass += ' is-equipped';
      buttonContent = `${icon('check', 18)}<span>${t('shop.equipped')}</span>`;
      disabled = true;
      ariaLabel = t('shop.ariaEquipped', { name });
      statusTag = `<span class="skin-tag tag-equipped">${icon('check', 13)} ${t('shop.tagInUse')}</span>`;
    } else if (owned) {
      buttonClass += ' is-select';
      buttonContent = `<span>${t('shop.select')}</span>`;
      ariaLabel = t('shop.ariaSelect', { name });
      statusTag = `<span class="skin-tag tag-owned">${t('shop.tagOwned')}</span>`;
    } else {
      buttonClass += affordable ? ' is-buy' : ' is-buy cannot-afford';
      buttonContent = `<span class="coin-glyph small">${icon('coin', 16)}</span><span>${formatCoins(skin.price)}</span>`;
      ariaLabel = t('shop.ariaBuy', { name, price: formatCoins(skin.price), word: coinWord(skin.price) });
      statusTag = `<span class="skin-tag tag-price">${icon('lock', 12)} ${formatCoins(skin.price)}</span>`;
    }

    const vars = [
      `--glow:${skin.css.glow}`,
      `--accent:${skin.css.accent}`,
      `--accent2:${skin.css.accent2}`,
      `--swirl-a:${skin.css.swirlA}`,
      `--swirl-b:${skin.css.swirlB}`,
      `--core:${skin.css.core}`,
      `--card-bg:${skin.css.card}`,
    ].join(';');

    return `
      <article class="skin-card preview-${skin.id} ${selected ? 'is-selected' : ''} ${owned ? 'is-owned' : 'is-locked'} ${!owned && !affordable ? 'is-poor' : ''}" style="${vars}" data-card="${skin.id}">
        <div class="skin-preview">
          <div class="preview-stars" aria-hidden="true"></div>
          <div class="preview-hole" aria-hidden="true">
            <i class="preview-glow"></i>
            <i class="preview-swirl"></i>
            <i class="preview-ring"></i>
            <i class="preview-core"></i>
          </div>
          ${statusTag}
        </div>
        <div class="skin-info">
          <h3 class="skin-name">${name}</h3>
          <p class="skin-desc">${description}</p>
          <button class="${buttonClass}" type="button" data-skin-id="${skin.id}" aria-label="${ariaLabel}" ${disabled ? 'disabled' : ''}>
            ${buttonContent}
          </button>
        </div>
      </article>
    `;
  }

  setActive(active: boolean): void {
    const wasActive = this.root.classList.contains('active');
    if (!active) releaseFocus(this.root);
    this.root.classList.toggle('active', active);
    this.root.inert = !active;
    this.root.setAttribute('aria-hidden', String(!active));
    if (active && !wasActive) {
      window.setTimeout(() => {
        if (this.root.classList.contains('active')) this.closeBtn.focus({ preventScroll: true });
      }, 80);
    }
  }

  shakeSkin(skinId: string): void {
    const card = this.grid.querySelector<HTMLElement>(`[data-card="${skinId}"]`);
    if (!card) return;
    card.classList.remove('shake');
    void card.offsetWidth;
    card.classList.add('shake');
  }
}
