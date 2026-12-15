import type { SaveData, Settings as SettingsData } from '../types';
import { t, type Locale } from '../i18n';
import type { ToggleSettingKey, UIActions } from './UIActions';
import { releaseFocus } from './a11y';
import { icon } from './icons';

interface RowSpec {
  key: ToggleSettingKey;
  titleKey: string;
  descKey: string;
  iconName: string;
}

const SENS_MIN = 0.5;
const SENS_MAX = 1.5;

function clampSensitivity(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(SENS_MAX, Math.max(SENS_MIN, Math.round(value * 100) / 100));
}

export class SettingsPanel {
  readonly root: HTMLElement;
  private actions: UIActions;
  private current: SettingsData = { sound: true, music: true, vibration: true, language: 'ru', sensitivity: 1 };
  private closeBtn: HTMLButtonElement | null = null;

  constructor(actions: UIActions) {
    this.actions = actions;
    this.root = document.createElement('div');
    this.root.id = 'modal-settings';
    this.root.className = 'modal-layer';

    this.root.addEventListener('click', (event) => {
      const target = (event.target as HTMLElement).closest<HTMLElement>('[data-action], [data-setting], [data-lang]');
      if (!target) return;
      if (target.dataset.action === 'close-settings') {
        this.actions.onSettingsClose();
        return;
      }
      const lang = target.dataset.lang as Locale | undefined;
      if (lang) {
        if (lang !== this.current.language) this.actions.onLanguageChange(lang);
        return;
      }
      const key = target.dataset.setting as ToggleSettingKey | undefined;
      if (key) {
        const next = !this.current[key];
        this.actions.onToggleSetting(key, next);
      }
    });

    // Sensitivity slider: update live while dragging, persist on release / commit.
    const handleRange = (event: Event, commit: boolean) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement)) return;
      if (!target.matches('[data-sensitivity]')) return;
      const value = clampSensitivity(Number(target.value) / 100);
      this.current.sensitivity = value;
      this.syncSensitivityControl(target);
      this.actions.onSensitivityChange(value, commit);
    };
    this.root.addEventListener('input', (event) => handleRange(event, false));
    this.root.addEventListener('change', (event) => handleRange(event, true));
    this.build();
  }

  /** Builds the modal markup in the current language, using this.current values. */
  private build(): void {
    const supportsVibration = typeof navigator.vibrate === 'function';
    const rows: RowSpec[] = [
      { key: 'sound', titleKey: 'settings.sound', descKey: 'settings.soundDesc', iconName: 'sound' },
      { key: 'music', titleKey: 'settings.music', descKey: 'settings.musicDesc', iconName: 'music' },
    ];
    if (supportsVibration) {
      rows.push({
        key: 'vibration',
        titleKey: 'settings.vibration',
        descKey: 'settings.vibrationDesc',
        iconName: 'vibrate',
      });
    }

    const lang = this.current.language;
    this.root.setAttribute('aria-label', t('settings.aria'));
    this.root.innerHTML = `
      <div class="modal-backdrop" data-action="close-settings"></div>
      <div class="panel settings-panel" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <header class="modal-head">
          <div class="modal-head-copy">
            <p class="eyebrow">${t('settings.eyebrow')}</p>
            <h2 class="panel-title modal-title" id="settings-title">${t('settings.title')}</h2>
          </div>
          <div class="modal-head-right">
            <button class="icon-btn modal-close" type="button" data-action="close-settings" aria-label="${t('settings.close')}">
              ${icon('close', 22)}
            </button>
          </div>
        </header>
        <div class="settings-list">
          <div class="setting-row setting-row-lang">
            <span class="setting-icon">${icon('globe', 24)}</span>
            <div class="setting-copy">
              <strong>${t('settings.language')}</strong>
              <span>${t('settings.languageDesc')}</span>
            </div>
            <div class="lang-switch" role="group" aria-label="${t('settings.langAria')}">
              <button class="lang-option ${lang === 'ru' ? 'active' : ''}" type="button" data-lang="ru" aria-pressed="${lang === 'ru'}" title="Русский">RU</button>
              <button class="lang-option ${lang === 'en' ? 'active' : ''}" type="button" data-lang="en" aria-pressed="${lang === 'en'}" title="English">EN</button>
            </div>
          </div>
          <div class="setting-row setting-row-sens">
            <span class="setting-icon">${icon('gauge', 24)}</span>
            <div class="setting-copy">
              <strong>${t('settings.sensitivity')}</strong>
              <span>${t('settings.sensitivityDesc')}</span>
            </div>
            <div class="sens-control">
              <input class="sens-slider" type="range" min="${Math.round(SENS_MIN * 100)}" max="${Math.round(SENS_MAX * 100)}" step="5" value="${Math.round(this.current.sensitivity * 100)}" data-sensitivity aria-label="${t('settings.sensitivityAria', { value: Math.round(this.current.sensitivity * 100) })}" />
              <output class="sens-value" data-sens-value>${Math.round(this.current.sensitivity * 100)}%</output>
            </div>
          </div>
          ${rows
            .map(
              (row) => `
            <div class="setting-row">
              <span class="setting-icon">${icon(row.iconName, 24)}</span>
              <div class="setting-copy">
                <strong>${t(row.titleKey)}</strong>
                <span>${t(row.descKey)}</span>
              </div>
              <button class="toggle" type="button" role="switch" aria-checked="true" aria-label="${t(row.titleKey)}" data-setting="${row.key}">
                <i></i>
              </button>
            </div>
          `,
            )
            .join('')}
        </div>
        <div class="settings-foot">
          <span class="settings-note">${t('settings.note')}</span>
          <button class="btn btn-primary settings-done" type="button" data-action="close-settings">
            ${icon('check', 20)}<span>${t('settings.done')}</span>
          </button>
        </div>
      </div>
    `;
    this.closeBtn = this.root.querySelector('.modal-close') as HTMLButtonElement;
    this.syncControls();
  }

  /** Rebuilds all labels in the new language while keeping the modal open. */
  rebuild(save: SaveData): void {
    this.current = { ...save.settings };
    this.build();
  }

  refresh(save: SaveData): void {
    this.current = { ...save.settings };
    this.syncControls();
  }

  private syncControls(): void {
    this.root.querySelectorAll<HTMLButtonElement>('[data-setting]').forEach((toggle) => {
      const key = toggle.dataset.setting as ToggleSettingKey;
      const on = Boolean(this.current[key]);
      toggle.setAttribute('aria-checked', String(on));
      toggle.classList.toggle('on', on);
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((button) => {
      const active = button.dataset.lang === this.current.language;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    this.syncSensitivityControl();
  }

  /** Syncs the slider fill, thumb position, accessible text and percent badge. */
  private syncSensitivityControl(slider?: HTMLInputElement): void {
    const input = slider ?? this.root.querySelector<HTMLInputElement>('[data-sensitivity]');
    const output = this.root.querySelector<HTMLElement>('[data-sens-value]');
    if (!input) return;
    const pct = Math.round(this.current.sensitivity * 100);
    input.value = String(pct);
    input.setAttribute('aria-label', t('settings.sensitivityAria', { value: pct }));
    input.setAttribute('aria-valuetext', `${pct}%`);
    const fill = Math.max(0, Math.min(100, ((pct - SENS_MIN * 100) / ((SENS_MAX - SENS_MIN) * 100)) * 100));
    input.style.setProperty('--fill', `${fill}%`);
    if (output) output.textContent = `${pct}%`;
  }

  setActive(active: boolean): void {
    const wasActive = this.root.classList.contains('active');
    if (!active) releaseFocus(this.root);
    this.root.classList.toggle('active', active);
    this.root.inert = !active;
    this.root.setAttribute('aria-hidden', String(!active));
    // Only grab initial focus when the modal actually opens; rebuilding the
    // labels during a live language switch must not steal focus from RU/EN.
    if (active && !wasActive) {
      window.setTimeout(() => {
        if (this.root.classList.contains('active')) this.closeBtn?.focus({ preventScroll: true });
      }, 80);
    }
  }

  /** Keeps keyboard focus on the language control after a live language switch. */
  focusLanguageOption(language: Locale): void {
    window.setTimeout(() => {
      if (!this.root.classList.contains('active')) return;
      const button = this.root.querySelector<HTMLButtonElement>(`[data-lang="${language}"]`);
      button?.focus({ preventScroll: true });
    }, 40);
  }
}
