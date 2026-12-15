import { COMBO_WINDOW, getLevelDef } from '../data/objects';
import { t } from '../i18n';
import type { HudState, LevelDef } from '../types';
import type { UIActions } from './UIActions';
import { releaseFocus } from './a11y';
import { formatScore, formatTime } from './format';
import { icon } from './icons';

const LEVEL_ACCENTS = ['#7dd3fc', '#86efac', '#fde68a', '#fdba74', '#f9a8d4', '#c4b5fd', '#f0abfc'];

interface HudRefs {
  timer: HTMLElement;
  timerValue: HTMLElement;
  score: HTMLElement;
  mass: HTMLElement;
  level: HTMLElement;
  levelName: HTMLElement;
  growthPrefix: HTMLElement;
  growthTitle: HTMLElement;
  growthNext: HTMLElement;
  growthFill: HTMLElement;
  combo: HTMLElement;
  comboValue: HTMLElement;
  comboBar: HTMLElement;
  banner: HTMLElement;
  bannerBadge: HTMLElement;
  bannerName: HTMLElement;
  bannerBlurb: HTMLElement;
}

export class GameHUD {
  readonly root: HTMLElement;
  private actions: UIActions;
  private refs!: HudRefs;
  private bannerTimer: number | null = null;

  private lastScore = Number.NaN;
  private lastMass = Number.NaN;
  private lastLevel = -1;
  private lastSeconds = -1;
  private lastProgress = -1;
  private lastNext = '';
  private lastCombo = -1;
  private lastComboVisible = false;
  private lastComboBucket = -1;

  constructor(actions: UIActions) {
    this.actions = actions;
    this.root = document.createElement('div');
    this.root.id = 'hud';
    this.root.className = 'hud';
    this.root.addEventListener('click', (event) => {
      const target = (event.target as HTMLElement).closest('#btn-pause');
      if (target) this.actions.onPause();
    });
    this.build();
  }

  /** (Re)creates localized markup. Called once and whenever the language changes. */
  private build(): void {
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const hintText = t(coarse ? 'hud.hintTouch' : 'hud.hintPointer');
    const level1 = getLevelDef(1);

    this.root.setAttribute('aria-label', t('hud.aria'));
    this.root.innerHTML = `
      <div class="hud-top">
        <div class="hud-side hud-side-left">
          <button class="icon-btn hud-pause-btn" id="btn-pause" type="button" aria-label="${t('hud.pause')}">
            ${icon('pause', 22)}
          </button>
          <div class="hud-card level-card">
            <span class="hud-label"><span class="lvl-full">${t('hud.level')} </span><span class="lvl-short">${t('hud.levelShort')} </span><b data-level>1</b><i class="lvl-sep">·</i><span class="lvl-name" data-level-name>${level1.title}</span></span>
            <strong class="hud-mass"><span class="mass-dot"></span><span class="mass-word">${t('hud.mass')} </span><span data-mass>0</span></strong>
          </div>
        </div>

        <div class="hud-timer" data-timer role="timer" aria-label="${t('hud.timerLabel')}">
          <span class="hud-timer-icon">${icon('clock', 20)}</span>
          <span class="hud-timer-value" data-timer-value>2:00</span>
        </div>

        <div class="hud-side hud-side-right">
          <div class="hud-card score-card">
            <span class="hud-label">${t('hud.score')}</span>
            <strong class="hud-score" data-score>0</strong>
          </div>
        </div>

        <div class="combo-chip" data-combo aria-live="polite">
          <span class="combo-label">${t('hud.combo')}</span>
          <strong class="combo-value" data-combo-value>2</strong>
          <span class="combo-timer"><i data-combo-bar></i></span>
        </div>
      </div>

      <div class="hud-bottom">
        <div class="growth-panel">
          <div class="growth-head">
            <span class="growth-label"><span class="growth-prefix" data-growth-prefix>${t('hud.growthPrefix', { n: 1 })}</span><span class="growth-title" data-growth-title>${level1.title}</span></span>
            <span class="growth-next" data-growth-next>${t('hud.next', { title: getLevelDef(2).title })}</span>
          </div>
          <div class="growth-track" role="progressbar" aria-label="${t('hud.growthAria')}" aria-valuemin="0" aria-valuemax="100">
            <div class="growth-fill" data-growth-fill></div>
            <div class="growth-shine" aria-hidden="true"></div>
          </div>
        </div>
        <div class="hud-hint">${icon('mouse', 16)}<span>${hintText}</span></div>
      </div>

      <div class="levelup-banner" data-banner role="status" aria-live="polite">
        <div class="levelup-glow" aria-hidden="true"></div>
        <div class="levelup-title">${t('hud.bannerTitle')}</div>
        <div class="levelup-sub">
          <span class="levelup-badge" data-banner-badge>${t('hud.bannerBadge', { n: 2 })}</span>
          <strong data-banner-name>${getLevelDef(2).title}</strong>
          <span class="levelup-blurb" data-banner-blurb>${getLevelDef(2).blurb}</span>
        </div>
      </div>
    `;

    const q = <T extends HTMLElement>(selector: string): T => this.root.querySelector(selector) as T;
    this.refs = {
      timer: q('[data-timer]'),
      timerValue: q('[data-timer-value]'),
      score: q('[data-score]'),
      mass: q('[data-mass]'),
      level: q('[data-level]'),
      levelName: q('[data-level-name]'),
      growthPrefix: q('[data-growth-prefix]'),
      growthTitle: q('[data-growth-title]'),
      growthNext: q('[data-growth-next]'),
      growthFill: q('[data-growth-fill]'),
      combo: q('[data-combo]'),
      comboValue: q('[data-combo-value]'),
      comboBar: q('[data-combo-bar]'),
      banner: q('[data-banner]'),
      bannerBadge: q('[data-banner-badge]'),
      bannerName: q('[data-banner-name]'),
      bannerBlurb: q('[data-banner-blurb]'),
    };
  }

  /** Re-renders static labels in the new language and clears value caches. */
  refreshLanguage(): void {
    this.build();
    this.reset();
  }

  setActive(active: boolean): void {
    if (!active) {
      releaseFocus(this.root);
      this.hideBanner();
    }
    this.root.classList.toggle('active', active);
    this.root.inert = !active;
    this.root.setAttribute('aria-hidden', String(!active));
  }

  reset(): void {
    this.lastScore = Number.NaN;
    this.lastMass = Number.NaN;
    this.lastLevel = -1;
    this.lastSeconds = -1;
    this.lastProgress = -1;
    this.lastNext = '';
    this.lastCombo = -1;
    this.lastComboVisible = false;
    this.lastComboBucket = -1;
    this.hideBanner();
    this.refs.combo.classList.remove('visible');
    this.refs.timer.classList.remove('danger', 'critical');
  }

  update(state: HudState): void {
    // Timer.
    const seconds = Math.ceil(state.timeLeft);
    if (seconds !== this.lastSeconds) {
      this.lastSeconds = seconds;
      this.refs.timerValue.textContent = formatTime(state.timeLeft);
      this.refs.timer.classList.toggle('danger', state.timeLeft <= 15.001);
      this.refs.timer.classList.toggle('critical', state.timeLeft <= 10.001);
      this.refs.timer.setAttribute('aria-label', t('hud.timerAria', { n: Math.max(0, seconds) }));
    }

    // Score.
    if (state.score !== this.lastScore) {
      this.lastScore = state.score;
      this.refs.score.textContent = formatScore(state.score);
      this.refs.score.classList.remove('bump');
      void this.refs.score.offsetWidth;
      this.refs.score.classList.add('bump');
    }

    // Mass.
    const mass = Math.floor(state.mass);
    if (mass !== this.lastMass) {
      this.lastMass = mass;
      this.refs.mass.textContent = formatScore(mass);
    }

    // Level + growth bar.
    const info = getLevelDef(state.level);
    if (state.level !== this.lastLevel) {
      this.lastLevel = state.level;
      this.refs.level.textContent = String(state.level);
      this.refs.levelName.textContent = info.title;
      this.refs.growthPrefix.textContent = t('hud.growthPrefix', { n: state.level });
      this.refs.growthTitle.textContent = info.title;
      this.refs.growthFill.classList.toggle('growing', state.level === 7);
      this.root.style.setProperty('--level-accent', LEVEL_ACCENTS[Math.max(0, Math.min(LEVEL_ACCENTS.length - 1, state.level - 1))]);
      this.refs.growthFill.classList.remove('level-pop');
      void this.refs.growthFill.offsetWidth;
      this.refs.growthFill.classList.add('level-pop');
    }
    const progress = Math.round(Math.max(0, Math.min(1, state.progress)) * 1000) / 10;
    if (progress !== this.lastProgress) {
      this.lastProgress = progress;
      this.refs.growthFill.style.width = `${progress}%`;
      this.refs.growthFill.parentElement?.setAttribute('aria-valuenow', String(Math.round(progress)));
    }
    const nextText = state.nextTitle === 'MAX' ? t('hud.max') : t('hud.next', { title: state.nextTitle });
    if (nextText !== this.lastNext) {
      this.lastNext = nextText;
      this.refs.growthNext.textContent = nextText;
    }

    // Combo chip.
    const comboVisible = state.combo >= 2 && state.comboTimer > 0;
    if (comboVisible !== this.lastComboVisible) {
      this.lastComboVisible = comboVisible;
      this.refs.combo.classList.toggle('visible', comboVisible);
    }
    if (comboVisible) {
      if (state.combo !== this.lastCombo) {
        this.lastCombo = state.combo;
        this.refs.comboValue.textContent = state.combo > 99 ? '99+' : String(state.combo);
        this.refs.combo.classList.remove('pop');
        void this.refs.combo.offsetWidth;
        this.refs.combo.classList.add('pop');
      }
      const bucket = Math.round((state.comboTimer / COMBO_WINDOW) * 40);
      if (bucket !== this.lastComboBucket) {
        this.lastComboBucket = bucket;
        this.refs.comboBar.style.width = `${Math.max(0, Math.min(100, (state.comboTimer / COMBO_WINDOW) * 100))}%`;
      }
    } else if (this.lastCombo !== 0) {
      this.lastCombo = 0;
      this.lastComboBucket = -1;
    }
  }

  showLevelUp(level: LevelDef): void {
    this.refs.bannerBadge.textContent = t('hud.bannerBadge', { n: level.level });
    this.refs.bannerName.textContent = level.title;
    this.refs.bannerBlurb.textContent = level.blurb;
    const banner = this.refs.banner;
    banner.classList.remove('show');
    void banner.offsetWidth;
    banner.classList.add('show');
    if (this.bannerTimer !== null) window.clearTimeout(this.bannerTimer);
    this.bannerTimer = window.setTimeout(() => {
      this.bannerTimer = null;
      banner.classList.remove('show');
    }, 2200);
  }

  private hideBanner(): void {
    if (this.bannerTimer !== null) {
      window.clearTimeout(this.bannerTimer);
      this.bannerTimer = null;
    }
    this.refs.banner.classList.remove('show');
  }
}
