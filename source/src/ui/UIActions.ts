import type { Locale } from '../i18n';

export type ToggleSettingKey = 'sound' | 'music' | 'vibration';

export interface UIActions {
  onPlay(): void;
  onRetry(): void;
  onMenu(): void;
  onPause(): void;
  onResume(): void;
  onQuit(): void;
  onShopOpen(): void;
  onShopClose(): void;
  onSettingsOpen(): void;
  onSettingsClose(): void;
  onBuyOrSelectSkin(skinId: string): void;
  onToggleSetting(key: ToggleSettingKey, value: boolean): void;
  onSensitivityChange(value: number, commit: boolean): void;
  onLanguageChange(language: Locale): void;
  onUiSound(): void;
}
