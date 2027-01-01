import type { TextEffectStyle, TypographyConfig, WorshipTheme } from '@/src/types';
import { ensureFontLoaded } from '@/src/utils/dynamicLyrics';
import { isVipFourTheme } from '@/src/utils/vipFourThemes';

const preloadedImageUrls = new Set<string>();

/**
 * Maps each VIP signature effect to the secondary Google Fonts it renders internally,
 * so they are preloaded before Go Live (zero font-swap flicker on projector/stage).
 */
export function getVipEffectFonts(effect?: TextEffectStyle | null): Array<[string, number]> {
  switch (effect) {
    case 'vip_ribbon_brush':
      return [
        ['Kaushan Script', 700],
        ['Dancing Script', 700],
      ];
    case 'vip_swiss_slanted':
    case 'vip_concert_3d_block':
    case 'vip_geometric_worship':
    case 'vip_bold_impact':
    case 'vip_grunge_modern':
      return [
        ['Barlow Condensed', 900],
        ['Oswald', 700],
        ['Anton', 400],
      ];
    case 'vip_cathedral_didone':
    case 'vip_classic_modern_serif':
      return [
        ['Bodoni Moda', 700],
        ['Playfair Display', 700],
        ['Cinzel', 600],
        ['Cormorant Garamond', 600],
      ];
    case 'vip_script_frame':
    case 'vip_worship_banner':
    case 'vip_elegant_flow':
    case 'vip_nature_worship':
      return [
        ['Kaushan Script', 700],
        ['Great Vibes', 400],
        ['Dancing Script', 700],
        ['Outfit', 700],
      ];
    case 'vip_modern_minimalist':
    case 'vip_neon_clean_modern':
    case 'vip_circle_glow':
    case 'vip_futuristic_worship':
      return [
        ['Outfit', 800],
        ['Plus Jakarta Sans', 700],
        ['Barlow Condensed', 800],
      ];
    default:
      return [];
  }
}

/**
 * Preloads a background image URL into browser memory once so Go Live renders immediately.
 */
export function preloadBackgroundImageUrl(url?: string | null): void {
  if (!url || typeof window === 'undefined' || typeof Image === 'undefined') return;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('idb://') || trimmed.startsWith('data:')) return;
  if (preloadedImageUrls.has(trimmed)) return;
  preloadedImageUrls.add(trimmed);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = trimmed;
  } catch {
    // Ignore image preload errors on restricted origins
  }
}

/**
 * Preloads all fonts required by a TypographyConfig into the target document
 * (main window, popup Projector output, or Stage Display).
 */
export function preloadTypographyFonts(
  typ?: Partial<TypographyConfig> | null,
  targetDoc?: Document | null
): void {
  if (!typ) return;
  if (typ.fontFamily) {
    void ensureFontLoaded(typ.fontFamily, typ.fontWeight ?? 700, targetDoc);
  }
  if (typ.titleFontFamily) {
    void ensureFontLoaded(typ.titleFontFamily, typ.titleFontWeight ?? 700, targetDoc);
  }
  if (typ.subtitleFontFamily) {
    void ensureFontLoaded(typ.subtitleFontFamily, typ.subtitleFontWeight ?? 600, targetDoc);
  }
  for (const [fam, weight] of getVipEffectFonts(typ.textEffect)) {
    void ensureFontLoaded(fam, weight, targetDoc);
  }
}

/**
 * Preloads both fonts and background image assets for a WorshipTheme.
 * Safe to invoke on hover, Preview selection, Editor open, and Projector/Stage sync.
 */
export function preloadThemeAssets(
  theme?: Pick<WorshipTheme, 'typography' | 'backgroundType' | 'backgroundUrl' | 'motionConfig'> | null,
  targetDoc?: Document | null
): void {
  if (!theme) return;
  preloadTypographyFonts(theme.typography, targetDoc);
  if (theme.backgroundType === 'image' && theme.backgroundUrl) {
    preloadBackgroundImageUrl(theme.backgroundUrl);
  }
  if (theme.motionConfig?.baseMediaType === 'image' && theme.motionConfig.baseMediaUrl) {
    preloadBackgroundImageUrl(theme.motionConfig.baseMediaUrl);
  }
}

export type ThemeCategoryFilterId = 'all' | 'vip' | 'natal' | 'motion' | 'image' | 'classic';

export const THEME_CATEGORY_FILTERS: Array<{ id: ThemeCategoryFilterId; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'vip', label: 'VIP' },
  { id: 'natal', label: 'Natal' },
  { id: 'motion', label: 'Motion' },
  { id: 'image', label: 'Gambar' },
  { id: 'classic', label: 'Klasik' },
];

export function categorizeWorshipTheme(theme: WorshipTheme): Exclude<ThemeCategoryFilterId, 'all'> {
  if (isVipFourTheme(theme)) return 'vip';
  const haystack = `${theme.id} ${theme.name} ${theme.description || ''}`.toLowerCase();
  if (/\b(natal|christmas|adven|bethlehem|betlehem|palungan)\b/.test(haystack)) return 'natal';
  if (theme.backgroundType === 'motion') return 'motion';
  if (theme.backgroundType === 'image' || theme.backgroundType === 'video') return 'image';
  return 'classic';
}

export function matchesThemeCategoryFilter(theme: WorshipTheme, filter: ThemeCategoryFilterId): boolean {
  if (filter === 'all') return true;
  if (filter === 'natal') {
    const haystack = `${theme.id} ${theme.name} ${theme.description || ''}`.toLowerCase();
    return /\b(natal|christmas|adven|bethlehem|betlehem|palungan)\b/.test(haystack);
  }
  return categorizeWorshipTheme(theme) === filter;
}
