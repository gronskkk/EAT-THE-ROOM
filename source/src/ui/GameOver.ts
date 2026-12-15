import { getLevelDef } from '../data/objects';
import { coinWord, t } from '../i18n';
import type { RunResult } from '../types';
import type { UIActions } from './UIActions';
import { releaseFocus } from './a11y';
import { formatCoins, formatScore } from './format';
import { icon } from './icons';

export class GameOver {
  readonly root: HTMLElement;
  private panel: HTMLElement;
  private raf = 0;
  private actions: UIActions;
  private lastResult: RunResult | null = null;

  constructor(actions: UIActions) {
    this.actions = actions;
    this.root = document.createElement('section');
    this.root.id = 'screen-gameover';
    this.root.className = 'screen overlay-screen gameover-screen';
    this.root.innerHTML = `
      <div class="overlay-backdrop"></div>
      <div class="panel gameover-panel" role="dialog" aria-modal="true" aria-labelledby="gameover-title" data-go-panel></div>
    `;
    this.panel = this.root.querySelector('[data-go-panel]') as HTMLElement;

    this.root.addEventListener('click', (event) => {
      const target = (event.target as HTMLElement).closest<HTMLElement>('[data-action]');
      if (!target) return;
      if (target.dataset.action === 'retry') this.actions.onRetry();
      else if (target.dataset.action === 'menu') this.actions.onMenu();
    });
  }

  show(result: RunResult): void {
    this.lastResult = result;
    this.cancelAnimation();
    this.renderPanel(result);
    this.setActive(true);
    this.animateScore(result.score);
  }

  /** Re-renders texts if the interface language changed. */
  refreshLanguage(): void {
    if (!this.lastResult) return;
    this.cancelAnimation();
    this.renderPanel(this.lastResult);
  }

  private renderPanel(result: RunResult): void {
    const levelInfo = getLevelDef(result.maxLevel);
    const comboText = result.bestCombo > 0 ? formatScore(result.bestCombo) : '—';
    this.root.setAttribute('aria-label', t('go.aria'));

    this.panel.innerHTML = `
      ${result.isNewBest ? `<div class="go-ribbon">${icon('sparkle', 18)}<span>${t('go.newBest')}</span></div>` : ''}
      <div class="go-aura" aria-hidden="true"></div>
      <p class="eyebrow go-eyebrow">${icon('clock', 16)}<span>${t('go.eyebrow')}</span></p>
      <h2 class="panel-title go-title" id="gameover-title">${t('go.title')}</h2>

      <div class="go-score-block">
        <span class="go-score-label">${t('go.finalScore')}</span>
        <strong class="go-score" data-go-score>${formatScore(result.score)}</strong>
      </div>

      <div class="go-stats">
        <div class="stat-cell">
          <span class="stat-label">${t('go.items')}</span>
          <strong class="stat-value">${formatScore(result.objectsEaten)}</strong>
        </div>
        <div class="stat-cell">
          <span class="stat-label">${t('go.maxSize')}</span>
          <strong class="stat-value">${formatScore(result.maxRadius)}</strong>
          <small class="stat-sub">${levelInfo.title}</small>
        </div>
        <div class="stat-cell">
          <span class="stat-label">${t('go.bestCombo')}</span>
          <strong class="stat-value">${comboText}</strong>
        </div>
      </div>

      <div class="go-reward-row">
        <div class="reward-pill">
          <span class="coin-glyph">${icon('coin', 19)}</span>
          <strong>+${formatCoins(result.coinsEarned)}</strong>
          <span class="reward-word">${coinWord(result.coinsEarned)}</span>
        </div>
        <div class="go-best-row">
          <span class="go-best-label">${icon('trophy', 17)} ${t('go.bestScore')}</span>
          <strong>${formatScore(result.bestScore)}</strong>
        </div>
      </div>

      <div class="go-actions">
        <button class="btn btn-primary go-btn" type="button" data-action="retry">
          ${icon('retry', 22)}<span>${t('go.retry')}</span>
        </button>
        <button class="btn btn-glass go-btn" type="button" data-action="menu">
          ${icon('home', 21)}<span>${t('go.menu')}</span>
        </button>
      </div>
    `;
  }

  private animateScore(target: number): void {
    const scoreEl = this.panel.querySelector<HTMLElement>('[data-go-score]');
    if (!scoreEl) return;
    if (target <= 0) {
      scoreEl.textContent = '0';
      return;
    }
    const duration = 850;
    const start = performance.now();
    const tick = (now: number) => {
      const tNorm = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - tNorm, 3);
      scoreEl.textContent = formatScore(Math.round(target * eased));
      if (tNorm < 1) {
        this.raf = window.requestAnimationFrame(tick);
      } else {
        scoreEl.textContent = formatScore(target);
        this.raf = 0;
      }
    };
    this.raf = window.requestAnimationFrame(tick);
  }

  private cancelAnimation(): void {
    if (this.raf) {
      window.cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  setActive(active: boolean): void {
    if (!active) {
      this.cancelAnimation();
      releaseFocus(this.root);
    }
    this.root.classList.toggle('active', active);
    this.root.inert = !active;
    this.root.setAttribute('aria-hidden', String(!active));
  }
}
