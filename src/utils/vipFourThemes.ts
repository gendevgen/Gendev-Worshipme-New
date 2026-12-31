import type { SlideContent, TextEffectStyle, WorshipTheme } from '@/src/types';
import { DEFAULT_TYPOGRAPHY } from '@/src/utils/dynamicLyrics';

export type VipFourEffect =
  | 'vip_ribbon_brush'
  | 'vip_swiss_slanted'
  | 'vip_cathedral_didone'
  | 'vip_concert_3d_block';

export const VIP_FOUR_EFFECT_SET = new Set<TextEffectStyle>([
  'vip_ribbon_brush',
  'vip_swiss_slanted',
  'vip_cathedral_didone',
  'vip_concert_3d_block',
]);

export const VIP_FOUR_THEME_IDS = [
  'theme-vip-ribbon-brush',
  'theme-vip-swiss-slanted',
  'theme-vip-cathedral-didone',
  'theme-vip-concert-3d-block',
] as const;

export const VIP_FOUR_THEME_ID_SET = new Set<string>(VIP_FOUR_THEME_IDS);

export function isVipFourEffect(effect?: TextEffectStyle | null): effect is VipFourEffect {
  return Boolean(effect && VIP_FOUR_EFFECT_SET.has(effect));
}

export function isVipFourTheme(theme?: Pick<WorshipTheme, 'id' | 'isVip' | 'typography'> | null): boolean {
  if (!theme) return false;
  return (
    Boolean(theme.isVip) ||
    VIP_FOUR_THEME_ID_SET.has(theme.id) ||
    isVipFourEffect(theme.typography?.textEffect)
  );
}

export const VIP_FOUR_TEXT_EFFECT_OPTIONS: Array<{
  id: TextEffectStyle;
  label: string;
  desc: string;
}> = [
  {
    id: 'vip_ribbon_brush',
    label: 'VIP 1 — Ribbon Brush (Pita Kuas)',
    desc: 'Huruf kuas putih di atas pita sapuan kuas merah berbingkai emas & garis bawah emas',
  },
  {
    id: 'vip_swiss_slanted',
    label: 'VIP 2 — Swiss Slanted (Diagonal Kinetik)',
    desc: 'Tipografi miring tajam emas-putih dengan garis kecepatan diagonal & blok aksen ganda',
  },
  {
    id: 'vip_cathedral_didone',
    label: 'VIP 3 — Cathedral Didone (Serif Kemuliaan)',
    desc: 'Serif tinggi berlapis bayangan 3D hangat dengan pilar emas bermata berlian',
  },
  {
    id: 'vip_concert_3d_block',
    label: 'VIP 4 — Concert 3D Block (Blok Panggung)',
    desc: 'Huruf blok miring putih dengan ekstrusi 3D emas solid & garis laser panggung',
  },
];

export const VIP_FOUR_PREVIEW_SLIDES: Record<VipFourEffect, SlideContent> = {
  vip_ribbon_brush: {
    id: 'vip-preview-ribbon-brush',
    label: 'VIP 1 Preview',
    text: 'Yesus Kristus\nSumber Harapanku',
    lines: ['Yesus Kristus', 'Sumber Harapanku'],
  },
  vip_swiss_slanted: {
    id: 'vip-preview-swiss-slanted',
    label: 'VIP 2 Preview',
    text: "Puji Tuhan\nS'lamanya",
    lines: ['Puji Tuhan', "S'lamanya"],
  },
  vip_cathedral_didone: {
    id: 'vip-preview-cathedral-didone',
    label: 'VIP 3 Preview',
    text: 'Haleluya\nBagi Kemuliaan-Nya',
    lines: ['Haleluya', 'Bagi Kemuliaan-Nya'],
  },
  vip_concert_3d_block: {
    id: 'vip-preview-concert-3d-block',
    label: 'VIP 4 Preview',
    text: 'BERSYUKUR\nKEPADA TUHAN',
    lines: ['BERSYUKUR', 'KEPADA TUHAN'],
  },
};

export function getVipPreviewSlide(effect?: TextEffectStyle | null): SlideContent | null {
  if (!isVipFourEffect(effect)) return null;
  return VIP_FOUR_PREVIEW_SLIDES[effect];
}

/**
 * Splits any lyric slide cleanly into a crisp 2-tier VIP visual hierarchy
 * (Line 1 = hero focal phrase, Line 2 = supporting phrase).
 */
export function splitVipTwoLines(
  rawText: string,
  explicitLines?: string[]
): { line1: string; line2: string } {
  const fromArray = Array.isArray(explicitLines)
    ? explicitLines.map((l) => l.trim()).filter(Boolean)
    : [];
  const rawList =
    fromArray.length > 0
      ? fromArray
      : (rawText || '')
          .replace(/\r\n/g, '\n')
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);

  if (rawList.length === 0) {
    return { line1: '', line2: '' };
  }
  if (rawList.length === 1) {
    const words = rawList[0].split(/\s+/).filter(Boolean);
    if (words.length <= 2) {
      return { line1: words.join(' '), line2: '' };
    }
    const mid = Math.ceil(words.length / 2);
    return {
      line1: words.slice(0, mid).join(' '),
      line2: words.slice(mid).join(' '),
    };
  }
  if (rawList.length === 2) {
    return { line1: rawList[0], line2: rawList[1] };
  }
  const mid = Math.ceil(rawList.length / 2);
  return {
    line1: rawList.slice(0, mid).join(' '),
    line2: rawList.slice(mid).join(' '),
  };
}

export const VIP_FOUR_BUILT_IN_THEMES: WorshipTheme[] = [
  {
    id: 'theme-vip-ribbon-brush',
    name: 'VIP 1 — Pita Kapsul + Kuas Kontras',
    description: 'Ribbon Brush: huruf kuas putih tegas di atas sapuan kuas merah berbingkai emas & garis bawah emas',
    isBuiltIn: true,
    isVip: true,
    backgroundType: 'image',
    backgroundUrl: '/src/assets/images/bg_worship_golden_sky_1795844115592.jpg',
    backgroundColor: '#1E1B3A',
    typography: {
      ...DEFAULT_TYPOGRAPHY,
      fontFamily: 'Kaushan Script',
      fontWeight: 700,
      maxFontSize: 138,
      minFontSize: 44,
      manualFontSize: 138,
      lockFontSize: true,
      autoFitMode: 'fixed',
      textScalingMode: 'fixed',
      lineHeight: 1.05,
      letterSpacingEm: 0.01,
      textColor: '#FFFFFF',
      vipSecondaryColor: '#FFFFFF',
      accentColor: '#FACC15',
      vipBandColor: '#C80E0E',
      vipLine1Scale: 1,
      vipLine2Scale: 1,
      vipOffsetY: 0,
      textAlign: 'center',
      verticalAlign: 'middle',
      textShadow: true,
      textOutline: false,
      textGlow: false,
      textGlowIntensity: 0,
      textOpacity: 1,
      textTransform: 'none',
      uppercaseLyrics: false,
      backgroundOverlayOpacity: 0.28,
      safeAreaPaddingPct: 4,
      maxWidthPct: 96,
      displayMode: 'double_line',
      progressiveStyle: 'fade',
      textEffect: 'vip_ribbon_brush',
      transition: 'fade',
      textAnimation: 'fade_up',
      textExitAnimation: 'fade_out',
      textAnimationSpeedMs: 560,
      textAnimationEasing: 'cinematic',
      motionLyricStyle: 'standard',
    },
    createdAt: '2026-12-31T00:00:00.000Z',
    updatedAt: '2026-12-31T00:00:00.000Z',
  },
  {
    id: 'theme-vip-swiss-slanted',
    name: 'VIP 2 — Diagonal Split Kinetik',
    description: 'Swiss Slanted: tipografi miring kinetik kuning-putih dengan speed bar diagonal & aksen ganda',
    isBuiltIn: true,
    isVip: true,
    backgroundType: 'image',
    backgroundUrl: '/src/assets/images/bg_worship_light_rays_1795844114752.jpg',
    backgroundColor: '#0B1D4E',
    typography: {
      ...DEFAULT_TYPOGRAPHY,
      fontFamily: 'Barlow Condensed',
      fontWeight: 900,
      maxFontSize: 156,
      minFontSize: 48,
      manualFontSize: 156,
      lockFontSize: true,
      autoFitMode: 'fixed',
      textScalingMode: 'fixed',
      lineHeight: 0.96,
      letterSpacingEm: 0.01,
      textColor: '#FACC15',
      vipSecondaryColor: '#FFFFFF',
      accentColor: '#FACC15',
      vipBandColor: '#FFFFFF',
      vipLine1Scale: 1,
      vipLine2Scale: 1,
      vipOffsetY: 0,
      textAlign: 'center',
      verticalAlign: 'middle',
      textShadow: true,
      textOutline: false,
      textGlow: false,
      textGlowIntensity: 0,
      textOpacity: 1,
      textTransform: 'none',
      uppercaseLyrics: false,
      backgroundOverlayOpacity: 0.24,
      safeAreaPaddingPct: 4,
      maxWidthPct: 96,
      displayMode: 'double_line',
      progressiveStyle: 'fade',
      textEffect: 'vip_swiss_slanted',
      transition: 'fade',
      textAnimation: 'fade_up',
      textExitAnimation: 'fade_out',
      textAnimationSpeedMs: 520,
      textAnimationEasing: 'cinematic',
      motionLyricStyle: 'standard',
    },
    createdAt: '2026-12-31T00:00:00.000Z',
    updatedAt: '2026-12-31T00:00:00.000Z',
  },
  {
    id: 'theme-vip-cathedral-didone',
    name: 'VIP 3 — Serif Kemuliaan Berlapis',
    description: 'Cathedral Didone: serif tinggi ivory berlapis bayangan 3D hangat dengan pilar emas bermata berlian',
    isBuiltIn: true,
    isVip: true,
    backgroundType: 'color',
    backgroundColor: '#5B0812',
    typography: {
      ...DEFAULT_TYPOGRAPHY,
      fontFamily: 'Bodoni Moda',
      fontWeight: 700,
      maxFontSize: 162,
      minFontSize: 48,
      manualFontSize: 162,
      lockFontSize: true,
      autoFitMode: 'fixed',
      textScalingMode: 'fixed',
      lineHeight: 1.0,
      letterSpacingEm: 0.01,
      textColor: '#FFFDF5',
      vipSecondaryColor: '#FFF8E7',
      accentColor: '#FDE68A',
      vipBandColor: '#5B0812',
      vipLine1Scale: 1,
      vipLine2Scale: 1,
      vipOffsetY: 0,
      textAlign: 'center',
      verticalAlign: 'middle',
      textShadow: true,
      textOutline: false,
      textGlow: false,
      textGlowIntensity: 0,
      textOpacity: 1,
      textTransform: 'none',
      uppercaseLyrics: false,
      backgroundOverlayOpacity: 0.14,
      safeAreaPaddingPct: 4,
      maxWidthPct: 96,
      displayMode: 'double_line',
      progressiveStyle: 'fade',
      textEffect: 'vip_cathedral_didone',
      transition: 'fade',
      textAnimation: 'fade_up',
      textExitAnimation: 'fade_out',
      textAnimationSpeedMs: 650,
      textAnimationEasing: 'cinematic',
      motionLyricStyle: 'standard',
    },
    createdAt: '2026-12-31T00:00:00.000Z',
    updatedAt: '2026-12-31T00:00:00.000Z',
  },
  {
    id: 'theme-vip-concert-3d-block',
    name: 'VIP 4 — Blok 3D Panggung Konser',
    description: 'Offset Solid Shadow: blok miring putih tebal dengan ekstrusi 3D emas solid & garis laser panggung',
    isBuiltIn: true,
    isVip: true,
    backgroundType: 'image',
    backgroundUrl: '/src/assets/images/bg_worship_abstract_waves_1795844117461.jpg',
    backgroundColor: '#0A1244',
    typography: {
      ...DEFAULT_TYPOGRAPHY,
      fontFamily: 'Barlow Condensed',
      fontWeight: 900,
      maxFontSize: 152,
      minFontSize: 46,
      manualFontSize: 152,
      lockFontSize: true,
      autoFitMode: 'fixed',
      textScalingMode: 'fixed',
      lineHeight: 0.96,
      letterSpacingEm: 0.02,
      textColor: '#FFFFFF',
      vipSecondaryColor: '#FFFFFF',
      accentColor: '#F59E0B',
      vipBandColor: '#B45309',
      vipLine1Scale: 1,
      vipLine2Scale: 1,
      vipOffsetY: 0,
      textAlign: 'center',
      verticalAlign: 'middle',
      textShadow: true,
      textOutline: false,
      textGlow: false,
      textGlowIntensity: 0,
      textOpacity: 1,
      textTransform: 'uppercase',
      uppercaseLyrics: true,
      backgroundOverlayOpacity: 0.25,
      safeAreaPaddingPct: 4,
      maxWidthPct: 96,
      displayMode: 'double_line',
      progressiveStyle: 'fade',
      textEffect: 'vip_concert_3d_block',
      transition: 'fade',
      textAnimation: 'fade_up',
      textExitAnimation: 'fade_out',
      textAnimationSpeedMs: 520,
      textAnimationEasing: 'cinematic',
      motionLyricStyle: 'standard',
    },
    createdAt: '2026-12-31T00:00:00.000Z',
    updatedAt: '2026-12-31T00:00:00.000Z',
  },
];

export const VIP_FOUR_COLOR_LABELS: Record<
  VipFourEffect,
  {
    primary: string;
    secondary: string;
    accent: string;
    band: string;
    showBand: boolean;
  }
> = {
  vip_ribbon_brush: {
    primary: 'Teks Baris 1',
    secondary: 'Teks Baris 2',
    accent: 'Aksen Emas',
    band: 'Pita Kuas Merah',
    showBand: true,
  },
  vip_swiss_slanted: {
    primary: 'Teks Baris 1',
    secondary: 'Teks Baris 2',
    accent: 'Aksen Kuning / Emas',
    band: 'Garis Kecepatan Atas',
    showBand: true,
  },
  vip_cathedral_didone: {
    primary: 'Teks Utama',
    secondary: 'Teks Bawah',
    accent: 'Pilar & Berlian Emas',
    band: 'Cahaya Latar',
    showBand: false,
  },
  vip_concert_3d_block: {
    primary: 'Wajah Huruf Baris 1',
    secondary: 'Wajah Huruf Baris 2',
    accent: 'Sisi 3D Emas Atas',
    band: 'Bayangan 3D Dalam',
    showBand: true,
  },
};
