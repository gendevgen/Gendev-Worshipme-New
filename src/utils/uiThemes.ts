export type UiThemeMode = 'dark' | 'light';

export type UiThemeId =
  | 'oled-black'
  | 'dark'
  | 'material-dark'
  | 'material-purple'
  | 'graphite-mono'
  | 'midnight-ocean'
  | 'emerald-studio'
  | 'warm-amber'
  | 'rose-slate'
  | 'light'
  | 'warm-light'
  | 'sky-light';

export interface UiThemeDefinition {
  id: UiThemeId;
  name: string;
  shortName: string;
  description: string;
  mode: UiThemeMode;
  category: 'OLED' | 'Material' | 'Modern' | 'Terang';
  metaColor: string;
  /** Preview swatch colors for theme cards & quick popover */
  swatch: {
    bg: string;
    surface: string;
    border: string;
    accent: string;
    accent2: string;
    text: string;
  };
}

export const UI_THEME_STORAGE_KEY = 'gw_ui_theme';
export const DEFAULT_UI_THEME_ID: UiThemeId = 'oled-black';

export const UI_THEMES: UiThemeDefinition[] = [
  {
    id: 'oled-black',
    name: 'OLED Hitam Pekat',
    shortName: 'OLED Hitam',
    description: 'Hitam murni ultra-gelap (#000000) dengan aksen indigo tajam & minim silau',
    mode: 'dark',
    category: 'OLED',
    metaColor: '#000000',
    swatch: {
      bg: '#000000',
      surface: '#0A0A0F',
      border: '#27272F',
      accent: '#6366F1',
      accent2: '#4F46E5',
      text: '#FAFAFA',
    },
  },
  {
    id: 'dark',
    name: 'Obsidian Dark',
    shortName: 'Obsidian',
    description: 'Gelap modern ala studio pro dengan garis tipis presisi & aksen cyan',
    mode: 'dark',
    category: 'Modern',
    metaColor: '#05070A',
    swatch: {
      bg: '#05070A',
      surface: '#0D1017',
      border: '#222A38',
      accent: '#38BDF8',
      accent2: '#2563EB',
      text: '#F1F5F9',
    },
  },
  {
    id: 'material-dark',
    name: 'Material Dark',
    shortName: 'M3 Dark',
    description: 'Material 3 gelap pekat bernuansa karbon dengan aksen biru tonal lembut',
    mode: 'dark',
    category: 'Material',
    metaColor: '#090A0C',
    swatch: {
      bg: '#090A0C',
      surface: '#14161B',
      border: '#2A2D36',
      accent: '#8AB4F8',
      accent2: '#5E97F6',
      text: '#EDF0F5',
    },
  },
  {
    id: 'material-purple',
    name: 'Material Ungu',
    shortName: 'Ungu',
    description: 'Ungu kosmik gelap modern khas Gendev Worship dengan kontras tinggi',
    mode: 'dark',
    category: 'Material',
    metaColor: '#05030C',
    swatch: {
      bg: '#05030C',
      surface: '#100A24',
      border: '#3B2870',
      accent: '#8B5CF6',
      accent2: '#6366F1',
      text: '#F5F3FF',
    },
  },
  {
    id: 'graphite-mono',
    name: 'Monokrom Pro',
    shortName: 'Monokrom',
    description: 'Karbon netral minimalis tanpa bias warna untuk fokus operator maksimal',
    mode: 'dark',
    category: 'Modern',
    metaColor: '#060607',
    swatch: {
      bg: '#060607',
      surface: '#111114',
      border: '#2C2C32',
      accent: '#D4D4D8',
      accent2: '#71717A',
      text: '#FAFAFA',
    },
  },
  {
    id: 'midnight-ocean',
    name: 'Nordic Midnight',
    shortName: 'Midnight',
    description: 'Biru malam sangat gelap ala ruang kendali broadcast modern',
    mode: 'dark',
    category: 'Modern',
    metaColor: '#020610',
    swatch: {
      bg: '#020610',
      surface: '#091224',
      border: '#192E4F',
      accent: '#0EA5E9',
      accent2: '#1D4ED8',
      text: '#E0F2FE',
    },
  },
  {
    id: 'emerald-studio',
    name: 'Zamrud Carbon',
    shortName: 'Zamrud',
    description: 'Karbon gelap dengan aksen zamrud tenang yang nyaman di ruang ibadah gelap',
    mode: 'dark',
    category: 'Modern',
    metaColor: '#020907',
    swatch: {
      bg: '#020907',
      surface: '#081713',
      border: '#173A31',
      accent: '#10B981',
      accent2: '#059669',
      text: '#ECFDF5',
    },
  },
  {
    id: 'warm-amber',
    name: 'Amber Noir',
    shortName: 'Amber Noir',
    description: 'Espresso sangat gelap berpadu aksen emas hangat nan elegan',
    mode: 'dark',
    category: 'Modern',
    metaColor: '#080503',
    swatch: {
      bg: '#080503',
      surface: '#140E09',
      border: '#3D2A18',
      accent: '#F59E0B',
      accent2: '#D97706',
      text: '#FEF3C7',
    },
  },
  {
    id: 'rose-slate',
    name: 'Crimson Noir',
    shortName: 'Crimson',
    description: 'Hitam beludru gelap dengan aksen magenta-rose modern yang halus',
    mode: 'dark',
    category: 'Material',
    metaColor: '#09040A',
    swatch: {
      bg: '#09040A',
      surface: '#160B17',
      border: '#471F43',
      accent: '#EC4899',
      accent2: '#9333EA',
      text: '#FDF2F8',
    },
  },
  {
    id: 'light',
    name: 'Light Modern',
    shortName: 'Light',
    description: 'Mode terang bersih berkonsep Material 3 untuk ruangan terang',
    mode: 'light',
    category: 'Terang',
    metaColor: '#F1F5F9',
    swatch: {
      bg: '#EEF2F7',
      surface: '#FFFFFF',
      border: '#CBD5E1',
      accent: '#6D28D9',
      accent2: '#4F46E5',
      text: '#0F172A',
    },
  },
  {
    id: 'warm-light',
    name: 'Krem Lembut',
    shortName: 'Krem',
    description: 'Terang bernuansa kertas hangat agar mata tidak silau di siang hari',
    mode: 'light',
    category: 'Terang',
    metaColor: '#F2ECE0',
    swatch: {
      bg: '#F2ECE0',
      surface: '#FFFDF8',
      border: '#D6CCBA',
      accent: '#B45309',
      accent2: '#9A3412',
      text: '#292018',
    },
  },
  {
    id: 'sky-light',
    name: 'Frost Biru',
    shortName: 'Frost',
    description: 'Mode terang sejuk dengan sentuhan biru langit modern & jernih',
    mode: 'light',
    category: 'Terang',
    metaColor: '#EDF4FA',
    swatch: {
      bg: '#EDF4FA',
      surface: '#FFFFFF',
      border: '#C6D7E8',
      accent: '#0284C7',
      accent2: '#2563EB',
      text: '#0C1F33',
    },
  },
];

const UI_THEME_MAP = new Map<string, UiThemeDefinition>(
  UI_THEMES.map((t) => [t.id, t])
);

export function isValidUiThemeId(value: unknown): value is UiThemeId {
  return typeof value === 'string' && UI_THEME_MAP.has(value);
}

export function resolveUiTheme(value?: string | null): UiThemeDefinition {
  if (typeof value === 'string') {
    const found = UI_THEME_MAP.get(value);
    if (found) return found;
  }
  return UI_THEME_MAP.get(DEFAULT_UI_THEME_ID)!;
}

export function getSavedUiThemeId(): UiThemeId | null {
  try {
    const raw = window.localStorage.getItem(UI_THEME_STORAGE_KEY);
    return isValidUiThemeId(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function applyUiThemeToDocument(themeId?: string | null, persist = true): UiThemeDefinition {
  const theme = resolveUiTheme(themeId);
  if (typeof document !== 'undefined') {
    const html = document.documentElement;
    html.setAttribute('data-gw-ui-theme', theme.id);
    html.setAttribute('data-gw-ui-mode', theme.mode);
    html.classList.toggle('dark', theme.mode === 'dark');
    html.style.colorScheme = theme.mode;

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme.metaColor);
    }
  }
  if (persist && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(UI_THEME_STORAGE_KEY, theme.id);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }
  return theme;
}
