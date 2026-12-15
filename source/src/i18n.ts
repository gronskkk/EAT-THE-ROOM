export type Locale = 'ru' | 'en';

let currentLocale: Locale = 'ru';

export function isLocale(value: unknown): value is Locale {
  return value === 'ru' || value === 'en';
}

export function setLocale(locale: Locale): void {
  currentLocale = locale;
}

export function getLocale(): Locale {
  return currentLocale;
}

/** Russian plural form helper: 1 монета / 2 монеты / 5 монет. */
export function pluralRu(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(Math.trunc(n)) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}

/** "1 монета / 2 монеты / 5 монет" (nominative) or "coin(s)" in English. */
export function coinWord(n: number): string {
  if (currentLocale === 'en') return Math.abs(n) === 1 ? 'coin' : 'coins';
  return pluralRu(n, 'монета', 'монеты', 'монет');
}

/** Genitive form used after "не хватает": "1 монеты / 2 монет / 5 монет". */
export function coinWordGenitive(n: number): string {
  if (currentLocale === 'en') return Math.abs(n) === 1 ? 'coin' : 'coins';
  return pluralRu(n, 'монеты', 'монет', 'монет');
}

const RU: Record<string, string> = {
  'meta.title': 'СЪЕШЬ КОМНАТУ',
  'meta.description':
    'СЪЕШЬ КОМНАТУ — начни крошечной чёрной дырой, проглоти всю комнату, а потом и весь двор. Аркадный забег на 120 секунд.',
  'brand.title': 'Съешь комнату',
  'app.loadError': 'Горизонт событий икнул. Перезагрузите страницу.',

  'loading.aria': 'Загрузка игры «Съешь комнату»',
  'loading.sub': 'Разогреваем горизонт событий',

  'menu.aria': 'Главное меню',
  'menu.taglineHtml': 'Начни с малого. Съешь <em>всё.</em>',
  'menu.play': 'ИГРАТЬ',
  'menu.playSub': 'Безлимитный забег на 120 секунд',
  'menu.playSubShort': 'Забег на 120 секунд',
  'menu.playAria': 'Играть',
  'menu.best': 'ЛУЧШИЙ СЧЁТ',
  'menu.bestAria': 'Лучший счёт',
  'menu.settings': 'НАСТРОЙКИ',
  'menu.shop': 'МАГАЗИН',
  'menu.coinsTitle': 'Ваши монеты',
  'menu.footnote': 'Больше масса · Крупнее добыча · Выше счёт',

  'hud.aria': 'Игровой интерфейс',
  'hud.pause': 'Пауза',
  'hud.level': 'УРОВЕНЬ',
  'hud.levelShort': 'УР.',
  'hud.mass': 'МАССА',
  'hud.score': 'СЧЁТ',
  'hud.combo': 'КОМБО',
  'hud.growth': 'УРОВЕНЬ {n} · {title}',
  'hud.growthPrefix': 'УРОВЕНЬ {n} · ',
  'hud.next': 'ДАЛЕЕ: {title}',
  'hud.max': 'МАКС. РАЗМЕР ДОСТИГНУТ',
  'hud.hintPointer': 'МЫШЬ ИЛИ WASD · ЕШЬТЕ ВСЁ, ЧТО МЕНЬШЕ ДЫРЫ',
  'hud.hintTouch': 'ВЕДИТЕ ПАЛЬЦЕМ · ЕШЬТЕ ВСЁ, ЧТО МЕНЬШЕ ДЫРЫ',
  'hud.timerAria': 'Осталось {n} сек.',
  'hud.timerLabel': 'Осталось времени',
  'hud.growthAria': 'Прогресс роста',
  'hud.bannerTitle': 'ТЫ СТАНОВИШЬСЯ БОЛЬШЕ!',
  'hud.bannerBadge': 'УРОВЕНЬ {n}',

  'level.1.title': 'МЕЛКИЕ НАХОДКИ',
  'level.1.blurb': 'Монеты, карандаши и мелочи',
  'level.2.title': 'МЕЛКИЕ ВЕЩИ',
  'level.2.blurb': 'Кружки, книги и резиновые утята',
  'level.3.title': 'МЕБЕЛЬ И УТВАРЬ',
  'level.3.blurb': 'Торшеры, стулья, тумбочки и столики',
  'level.4.title': 'КРУПНЫЕ ВЕЩИ',
  'level.4.blurb': 'Холодильники, телевизоры и шкафы',
  'level.5.title': 'ТЯЖЕЛОВЕСЫ',
  'level.5.blurb': 'Диваны и обеденные столы',
  'level.6.title': 'КОРОЛЬ ДОРОГИ',
  'level.6.blurb': 'Автомобили, деревья и гаражи',
  'level.7.title': 'КОШМАР СОСЕДЕЙ',
  'level.7.blurb': 'Дома. Да, целые дома.',

  'skin.classic.name': 'КЛАССИКА',
  'skin.classic.desc': 'Глубокий фиолетовый горизонт',
  'skin.neon.name': 'НЕОН',
  'skin.neon.desc': 'Яркое голубое свечение',
  'skin.fire.name': 'ОГОНЬ',
  'skin.fire.desc': 'Огненно-оранжевая корона',
  'skin.galaxy.name': 'ГАЛАКТИКА',
  'skin.galaxy.desc': 'Звёздная пыль и розовая туманность',
  'skin.gold.name': 'ЗОЛОТО',
  'skin.gold.desc': 'Сияние чистого золота',

  'pause.aria': 'Игра на паузе',
  'pause.eyebrow': 'ПЕРЕДОХНИ',
  'pause.title': 'ПАУЗА',
  'pause.sub': 'Закуски никуда не денутся.',
  'pause.resume': 'ПРОДОЛЖИТЬ',
  'pause.settings': 'НАСТРОЙКИ',
  'pause.quit': 'ВЫЙТИ В МЕНЮ',
  'pause.note': 'Выход завершит забег без сохранения счёта.',

  'go.aria': 'Результаты забега',
  'go.eyebrow': 'БЕЗЛИМИТНЫЙ ЗАБЕГ · 2:00',
  'go.title': 'ВРЕМЯ ВЫШЛО!',
  'go.newBest': 'НОВЫЙ РЕКОРД!',
  'go.finalScore': 'ИТОГОВЫЙ СЧЁТ',
  'go.items': 'СЪЕДЕНО',
  'go.maxSize': 'МАКС. РАЗМЕР',
  'go.bestCombo': 'ЛУЧШЕЕ КОМБО',
  'go.bestScore': 'ЛУЧШИЙ СЧЁТ',
  'go.retry': 'ЗАНОВО',
  'go.menu': 'В МЕНЮ',

  'shop.aria': 'Магазин скинов',
  'shop.eyebrow': 'НАСТРОЙ СВОЙ ГОРИЗОНТ',
  'shop.title': 'МАГАЗИН СКИНОВ',
  'shop.sub': 'Только стиль, никаких игровых бонусов. Выбери свечение по вкусу.',
  'shop.close': 'Закрыть магазин',
  'shop.note': 'Монеты начисляются за каждый забег: 100 очков = 1 монета (минимум 5 за забег).',
  'shop.tagInUse': 'АКТИВЕН',
  'shop.tagOwned': 'КУПЛЕНО',
  'shop.equipped': 'ВЫБРАНО',
  'shop.select': 'ВЫБРАТЬ',
  'shop.ariaEquipped': 'Скин «{name}» уже выбран',
  'shop.ariaSelect': 'Выбрать скин «{name}»',
  'shop.ariaBuy': 'Купить скин «{name}» за {price} {word}',
  'shop.priceTitle': 'Цена: {price} {word}',

  'settings.aria': 'Настройки',
  'settings.eyebrow': 'СДЕЛАЙ ПОД СЕБЯ',
  'settings.title': 'НАСТРОЙКИ',
  'settings.close': 'Закрыть настройки',
  'settings.language': 'Язык интерфейса',
  'settings.languageDesc': 'Основной язык — русский.',
  'settings.sensitivity': 'Чувствительность',
  'settings.sensitivityDesc': 'Мышь, клавиатура и джойстик',
  'settings.sensitivityAria': 'Чувствительность управления: {value}%',
  'settings.sound': 'Звуки',
  'settings.soundDesc': 'Хрум, дзынь и фанфары нового уровня',
  'settings.music': 'Музыка',
  'settings.musicDesc': 'Лёгкий ненавязчивый фон',
  'settings.vibration': 'Вибрация',
  'settings.vibrationDesc': 'Короткий отклик на уровень и крупную добычу',
  'settings.note': 'Сохраняется на этом устройстве.',
  'settings.done': 'ГОТОВО',
  'settings.langAria': 'Выбор языка интерфейса',

  'toast.skinEquipped': 'Скин «{name}» выбран!',
  'toast.skinUnlocked': 'Скин «{name}» открыт и выбран!',
  'toast.notEnoughCoins': 'Не хватает {n} {word} для покупки «{skin}»',
};

const EN: Record<string, string> = {
  'meta.title': 'EAT THE ROOM',
  'meta.description':
    'EAT THE ROOM — start as a tiny black hole, swallow the whole room, then the garden and the street. A 120-second arcade challenge.',
  'brand.title': 'Eat The Room',
  'app.loadError': 'The event horizon hiccuped. Please reload the page.',

  'loading.aria': 'Loading EAT THE ROOM',
  'loading.sub': 'Warming up the event horizon',

  'menu.aria': 'Main menu',
  'menu.taglineHtml': 'Start tiny. Swallow <em>everything.</em>',
  'menu.play': 'PLAY',
  'menu.playSub': '120-second endless challenge',
  'menu.playSubShort': '120-second run',
  'menu.playAria': 'Play',
  'menu.best': 'BEST SCORE',
  'menu.bestAria': 'Best score',
  'menu.settings': 'SETTINGS',
  'menu.shop': 'SHOP',
  'menu.coinsTitle': 'Your coins',
  'menu.footnote': 'Bigger hole · Bigger snacks · Bigger score',

  'hud.aria': 'Game interface',
  'hud.pause': 'Pause game',
  'hud.level': 'LEVEL',
  'hud.levelShort': 'LV',
  'hud.mass': 'MASS',
  'hud.score': 'SCORE',
  'hud.combo': 'COMBO',
  'hud.growth': 'LEVEL {n} · {title}',
  'hud.growthPrefix': 'LEVEL {n} · ',
  'hud.next': 'NEXT: {title}',
  'hud.max': 'MAX SIZE REACHED',
  'hud.hintPointer': 'MOUSE OR WASD · EAT ANYTHING SMALLER THAN YOU',
  'hud.hintTouch': 'DRAG TO MOVE · EAT ANYTHING SMALLER THAN YOU',
  'hud.timerAria': '{n} seconds remaining',
  'hud.timerLabel': 'Time remaining',
  'hud.growthAria': 'Growth progress',
  'hud.bannerTitle': "YOU'RE GETTING BIGGER!",
  'hud.bannerBadge': 'LEVEL {n}',

  'level.1.title': 'TINY FINDS',
  'level.1.blurb': 'Coins, pencils & pocket litter',
  'level.2.title': 'SMALL STUFF',
  'level.2.blurb': 'Mugs, books & rubber ducks',
  'level.3.title': 'FURNITURE & DECOR',
  'level.3.blurb': 'Floor lamps, chairs, nightstands & tables',
  'level.4.title': 'BIG ITEMS',
  'level.4.blurb': 'Fridges, TVs & wardrobes',
  'level.5.title': 'HEAVYWEIGHT',
  'level.5.blurb': 'Sofas & dining tables',
  'level.6.title': 'ROAD WARRIOR',
  'level.6.blurb': 'Cars, trees & garages',
  'level.7.title': 'NEIGHBORHOOD NIGHTMARE',
  'level.7.blurb': 'Houses. Yes, whole houses.',

  'skin.classic.name': 'CLASSIC',
  'skin.classic.desc': 'Deep violet event horizon',
  'skin.neon.name': 'NEON',
  'skin.neon.desc': 'Electric cyan afterglow',
  'skin.fire.name': 'FIRE',
  'skin.fire.desc': 'Blazing orange-red corona',
  'skin.galaxy.name': 'GALAXY',
  'skin.galaxy.desc': 'Stardust & magenta nebula',
  'skin.gold.name': 'GOLD',
  'skin.gold.desc': '24-karat supernova shine',

  'pause.aria': 'Game paused',
  'pause.eyebrow': 'TAKE A BREATHER',
  'pause.title': 'PAUSED',
  'pause.sub': "The snacks aren't going anywhere.",
  'pause.resume': 'RESUME',
  'pause.settings': 'SETTINGS',
  'pause.quit': 'QUIT TO MENU',
  'pause.note': 'Quitting ends this run without saving its score.',

  'go.aria': 'Run results',
  'go.eyebrow': 'ENDLESS CHALLENGE · 2:00',
  'go.title': "TIME'S UP!",
  'go.newBest': 'NEW BEST!',
  'go.finalScore': 'FINAL SCORE',
  'go.items': 'ITEMS EATEN',
  'go.maxSize': 'MAX SIZE',
  'go.bestCombo': 'BEST COMBO',
  'go.bestScore': 'BEST SCORE',
  'go.retry': 'RETRY',
  'go.menu': 'MENU',

  'shop.aria': 'Skin shop',
  'shop.eyebrow': 'CUSTOMIZE YOUR HORIZON',
  'shop.title': 'SKIN SHOP',
  'shop.sub': 'Pure style, zero gameplay perks. Pick the glow that matches your appetite.',
  'shop.close': 'Close shop',
  'shop.note': 'Coins are earned every run: 100 points = 1 coin (at least 5 per run).',
  'shop.tagInUse': 'IN USE',
  'shop.tagOwned': 'OWNED',
  'shop.equipped': 'EQUIPPED',
  'shop.select': 'SELECT',
  'shop.ariaEquipped': '{name} equipped',
  'shop.ariaSelect': 'Equip {name} skin',
  'shop.ariaBuy': 'Buy {name} skin for {price} coins',
  'shop.priceTitle': 'Price: {price} {word}',

  'settings.aria': 'Settings',
  'settings.eyebrow': 'MAKE IT YOURS',
  'settings.title': 'SETTINGS',
  'settings.close': 'Close settings',
  'settings.language': 'Interface language',
  'settings.languageDesc': 'Russian is the default. English is optional.',
  'settings.sensitivity': 'Sensitivity',
  'settings.sensitivityDesc': 'Mouse, keyboard and joystick',
  'settings.sensitivityAria': 'Control sensitivity: {value}%',
  'settings.sound': 'Sound effects',
  'settings.soundDesc': 'Chomps, dings and level-up fanfare',
  'settings.music': 'Music',
  'settings.musicDesc': 'Gentle generative background groove',
  'settings.vibration': 'Vibration',
  'settings.vibrationDesc': 'A tiny buzz on level-ups and big bites',
  'settings.note': 'Saved on this device.',
  'settings.done': 'DONE',
  'settings.langAria': 'Interface language',

  'toast.skinEquipped': '{name} equipped!',
  'toast.skinUnlocked': '{name} unlocked & equipped!',
  'toast.notEnoughCoins': 'Need {n} more {word} for {skin}',
};

const DICTIONARIES: Record<Locale, Record<string, string>> = { ru: RU, en: EN };

/** Translate a key. Falls back to Russian, then to the key itself. */
export function t(key: string, vars?: Record<string, string | number>): string {
  const template = DICTIONARIES[currentLocale][key] ?? RU[key] ?? key;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_match, name: string) =>
    vars[name] !== undefined ? String(vars[name]) : `{${name}}`,
  );
}

export function levelTitle(level: number): string {
  return t(`level.${level}.title`);
}

export function levelBlurb(level: number): string {
  return t(`level.${level}.blurb`);
}

export function skinName(skinId: string): string {
  return t(`skin.${skinId}.name`);
}

export function skinDescription(skinId: string): string {
  return t(`skin.${skinId}.desc`);
}
