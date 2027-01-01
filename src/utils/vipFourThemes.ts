import type { SlideContent, TextEffectStyle, WorshipTheme } from '@/src/types';
import { DEFAULT_TYPOGRAPHY } from '@/src/utils/dynamicLyrics';

export type VipFourEffect =
  | 'vip_ribbon_brush'
  | 'vip_swiss_slanted'
  | 'vip_cathedral_didone'
  | 'vip_concert_3d_block'
  | 'vip_modern_minimalist'
  | 'vip_geometric_worship'
  | 'vip_script_frame'
  | 'vip_bold_impact'
  | 'vip_classic_modern_serif'
  | 'vip_neon_clean_modern'
  | 'vip_worship_banner'
  | 'vip_circle_glow'
  | 'vip_elegant_flow'
  | 'vip_grunge_modern'
  | 'vip_futuristic_worship'
  | 'vip_nature_worship';

export const VIP_FOUR_EFFECT_SET = new Set<TextEffectStyle>([
  'vip_ribbon_brush',
  'vip_swiss_slanted',
  'vip_cathedral_didone',
  'vip_concert_3d_block',
  'vip_modern_minimalist',
  'vip_geometric_worship',
  'vip_script_frame',
  'vip_bold_impact',
  'vip_classic_modern_serif',
  'vip_neon_clean_modern',
  'vip_worship_banner',
  'vip_circle_glow',
  'vip_elegant_flow',
  'vip_grunge_modern',
  'vip_futuristic_worship',
  'vip_nature_worship',
]);

export const VIP_FOUR_THEME_IDS = [
  'theme-vip-ribbon-brush',
  'theme-vip-swiss-slanted',
  'theme-vip-cathedral-didone',
  'theme-vip-concert-3d-block',
  'theme-vip-modern-minimalist',
  'theme-vip-geometric-worship',
  'theme-vip-script-frame',
  'theme-vip-bold-impact',
  'theme-vip-classic-modern-serif',
  'theme-vip-neon-clean-modern',
  'theme-vip-worship-banner',
  'theme-vip-circle-glow',
  'theme-vip-elegant-flow',
  'theme-vip-grunge-modern',
  'theme-vip-futuristic-worship',
  'theme-vip-nature-worship',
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
  { id: 'vip_ribbon_brush', label: 'VIP 1 — Ribbon Brush (Pita Kuas)', desc: 'Huruf kuas putih di atas pita sapuan kuas merah berbingkai emas & garis bawah emas' },
  { id: 'vip_swiss_slanted', label: 'VIP 2 — Swiss Slanted (Diagonal Kinetik)', desc: 'Tipografi miring tajam emas-putih dengan garis kecepatan diagonal & blok aksen ganda' },
  { id: 'vip_cathedral_didone', label: 'VIP 3 — Cathedral Didone (Serif Kemuliaan)', desc: 'Serif tinggi berlapis bayangan 3D hangat dengan pilar emas bermata berlian' },
  { id: 'vip_concert_3d_block', label: 'VIP 4 — Concert 3D Block (Blok Panggung)', desc: 'Huruf blok miring putih dengan ekstrusi 3D emas solid & garis laser panggung' },
  { id: 'vip_modern_minimalist', label: 'VIP 5 — Modern Minimalis Elegan', desc: 'Sans geometris bersih miring dengan garis pengapit minimalis pada sub-baris' },
  { id: 'vip_geometric_worship', label: 'VIP 6 — Geometric Worship', desc: 'Judul putih tajam dengan pita kuning miring & aksen garis potong ganda //' },
  { id: 'vip_script_frame', label: 'VIP 7 — Script Modern + Frame', desc: 'Kuas ekspresif menembus bingkai emas bercahaya dengan garis bawah swash' },
  { id: 'vip_bold_impact', label: 'VIP 8 — Bold Sans Serif Impact', desc: 'Huruf blok putih super tebal di atas pita kuning beraksen garis kecepatan ganda' },
  { id: 'vip_classic_modern_serif', label: 'VIP 9 — Classic Modern Serif', desc: 'Serif anggun klasik dengan pembatas garis emas & simbol salib kecil' },
  { id: 'vip_neon_clean_modern', label: 'VIP 10 — Neon Clean Modern', desc: 'Tipografi miring bersih dibingkai busur elips emas kinetik' },
  { id: 'vip_worship_banner', label: 'VIP 11 — Worship Banner', desc: 'Mahkota emas kecil di atas huruf kuas putih & pita kuning sapuan kuas' },
  { id: 'vip_circle_glow', label: 'VIP 12 — Modern Circle Glow', desc: 'Lingkaran cahaya emas bersinar di belakang tipografi modern berkilau' },
  { id: 'vip_elegant_flow', label: 'VIP 13 — Elegant Flow', desc: 'Kaligrafi mengalir mewah dengan swash emas & ornamen berlian elegan' },
  { id: 'vip_grunge_modern', label: 'VIP 14 — Grunge Modern', desc: 'Sapuan kuas merah & pita putih bergerigi kontras tajam bergaya panggung rock' },
  { id: 'vip_futuristic_worship', label: 'VIP 15 — Futuristic Worship', desc: 'Ikon salib neon biru elektrik di samping tipografi modern miring futuristik' },
  { id: 'vip_nature_worship', label: 'VIP 16 — Nature Worship', desc: 'Kuas putih & kuning segar berpadu garis kuas emas di atas lanskap tenang' },
];

export const VIP_FOUR_PREVIEW_SLIDES: Record<VipFourEffect, SlideContent> = {
  vip_ribbon_brush: {
    id: 'vip-preview-ribbon-brush',
    label: 'Smua Baik · VIP 1',
    text: 'Smua baik.. Smua baik..\nSegala yang tlah Kau perbuat di dalam hidupku',
    lines: ['Smua baik.. Smua baik..', 'Segala yang tlah Kau perbuat di dalam hidupku'],
  },
  vip_swiss_slanted: {
    id: 'vip-preview-swiss-slanted',
    label: 'Smua Baik · VIP 2',
    text: 'Dari semula tlah Kau tetapkan\nHidupku dalam tanganMu Tuhan',
    lines: ['Dari semula tlah Kau tetapkan', 'Hidupku dalam tanganMu Tuhan'],
  },
  vip_cathedral_didone: {
    id: 'vip-preview-cathedral-didone',
    label: 'Smua Baik · VIP 3',
    text: 'Rencana indah tlah Kau siapkan\nBagi masa depanku yang penuh harapan',
    lines: ['Rencana indah tlah Kau siapkan', 'Bagi masa depanku yang penuh harapan'],
  },
  vip_concert_3d_block: {
    id: 'vip-preview-concert-3d-block',
    label: 'Smua Baik · VIP 4',
    text: 'SMUA BAIK.. SMUA BAIK..\nKAU JADIKAN HIDUPKU BERARTI',
    lines: ['SMUA BAIK.. SMUA BAIK..', 'KAU JADIKAN HIDUPKU BERARTI'],
  },
  vip_modern_minimalist: {
    id: 'vip-preview-modern-minimalist',
    label: 'Smua Baik · VIP 5',
    text: 'Dari semula tlah Kau tetapkan\nDALAM RENCANA-MU TUHAN',
    lines: ['Dari semula tlah Kau tetapkan', 'DALAM RENCANA-MU TUHAN'],
  },
  vip_geometric_worship: {
    id: 'vip-preview-geometric-worship',
    label: 'Smua Baik · VIP 6',
    text: 'Smua baik.. Smua baik..\nSungguh Teramat Baik',
    lines: ['Smua baik.. Smua baik..', 'Sungguh Teramat Baik'],
  },
  vip_script_frame: {
    id: 'vip-preview-script-frame',
    label: 'Smua Baik · VIP 7',
    text: 'Rencana indah tlah Kau siapkan\nPENUH HARAPAN',
    lines: ['Rencana indah tlah Kau siapkan', 'PENUH HARAPAN'],
  },
  vip_bold_impact: {
    id: 'vip-preview-bold-impact',
    label: 'Smua Baik · VIP 8',
    text: 'SMUA BAIK\nSUNGGUH TERAMAT BAIK',
    lines: ['SMUA BAIK', 'SUNGGUH TERAMAT BAIK'],
  },
  vip_classic_modern_serif: {
    id: 'vip-preview-classic-modern-serif',
    label: 'Smua Baik · VIP 9',
    text: 'Hidupku dalam tangan-Mu\nDALAM RENCANA-MU TUHAN',
    lines: ['Hidupku dalam tangan-Mu', 'DALAM RENCANA-MU TUHAN'],
  },
  vip_neon_clean_modern: {
    id: 'vip-preview-neon-clean-modern',
    label: 'Smua Baik · VIP 10',
    text: 'Smua baik..\nKau jadikan hidupku berarti',
    lines: ['Smua baik..', 'Kau jadikan hidupku berarti'],
  },
  vip_worship_banner: {
    id: 'vip-preview-worship-banner',
    label: 'Smua Baik · VIP 11',
    text: 'Smua baik.. Smua baik..\nSegala yang tlah Kau perbuat di dalam hidupku',
    lines: ['Smua baik.. Smua baik..', 'Segala yang tlah Kau perbuat di dalam hidupku'],
  },
  vip_circle_glow: {
    id: 'vip-preview-circle-glow',
    label: 'Smua Baik · VIP 12',
    text: 'Dari semula tlah Kau tetapkan\nMASA DEPANKU PENUH HARAPAN',
    lines: ['Dari semula tlah Kau tetapkan', 'MASA DEPANKU PENUH HARAPAN'],
  },
  vip_elegant_flow: {
    id: 'vip-preview-elegant-flow',
    label: 'Smua Baik · VIP 13',
    text: 'Smua baik...\nSUNGGUH TERAMAT BAIK',
    lines: ['Smua baik...', 'SUNGGUH TERAMAT BAIK'],
  },
  vip_grunge_modern: {
    id: 'vip-preview-grunge-modern',
    label: 'Smua Baik · VIP 14',
    text: 'SMUA BAIK\nHIDUPKU BERARTI',
    lines: ['SMUA BAIK', 'HIDUPKU BERARTI'],
  },
  vip_futuristic_worship: {
    id: 'vip-preview-futuristic-worship',
    label: 'Smua Baik · VIP 15',
    text: 'Dalam rencana-Mu Tuhan\nMasa depanku penuh harapan',
    lines: ['Dalam rencana-Mu Tuhan', 'Masa depanku penuh harapan'],
  },
  vip_nature_worship: {
    id: 'vip-preview-nature-worship',
    label: 'Smua Baik · VIP 16',
    text: 'Smua baik.. Smua baik..\nKau jadikan hidupku berarti',
    lines: ['Smua baik.. Smua baik..', 'Kau jadikan hidupku berarti'],
  },
};

export function getVipPreviewSlide(effect?: TextEffectStyle | null): SlideContent | null {
  if (!isVipFourEffect(effect)) return null;
  return VIP_FOUR_PREVIEW_SLIDES[effect];
}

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

  if (rawList.length === 0) return { line1: '', line2: '' };
  if (rawList.length === 1) {
    const words = rawList[0].split(/\s+/).filter(Boolean);
    if (words.length <= 2) return { line1: words.join(' '), line2: '' };
    const mid = Math.ceil(words.length / 2);
    return {
      line1: words.slice(0, mid).join(' '),
      line2: words.slice(mid).join(' '),
    };
  }
  if (rawList.length === 2) return { line1: rawList[0], line2: rawList[1] };
  const mid = Math.ceil(rawList.length / 2);
  return {
    line1: rawList.slice(0, mid).join(' '),
    line2: rawList.slice(mid).join(' '),
  };
}

function makeVipTheme(params: {
  id: string;
  name: string;
  description: string;
  effect: VipFourEffect;
  fontFamily: string;
  fontWeight?: number;
  maxFontSize: number;
  textColor: string;
  vipSecondaryColor: string;
  accentColor: string;
  vipBandColor: string;
  backgroundType: 'image' | 'color';
  backgroundUrl?: string;
  backgroundColor: string;
  overlayOpacity?: number;
  uppercase?: boolean;
}): WorshipTheme {
  return {
    id: params.id,
    name: params.name,
    description: params.description,
    isBuiltIn: true,
    isVip: true,
    backgroundType: params.backgroundType,
    backgroundUrl: params.backgroundUrl,
    backgroundColor: params.backgroundColor,
    typography: {
      ...DEFAULT_TYPOGRAPHY,
      fontFamily: params.fontFamily,
      fontWeight: params.fontWeight ?? 800,
      maxFontSize: params.maxFontSize,
      minFontSize: 44,
      manualFontSize: params.maxFontSize,
      lockFontSize: true,
      autoFitMode: 'fixed',
      textScalingMode: 'fixed',
      lineHeight: 1.0,
      letterSpacingEm: 0.01,
      textColor: params.textColor,
      vipSecondaryColor: params.vipSecondaryColor,
      accentColor: params.accentColor,
      vipBandColor: params.vipBandColor,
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
      textTransform: params.uppercase ? 'uppercase' : 'none',
      uppercaseLyrics: Boolean(params.uppercase),
      backgroundOverlayOpacity: params.overlayOpacity ?? 0.24,
      safeAreaPaddingPct: 4,
      maxWidthPct: 96,
      displayMode: 'double_line',
      progressiveStyle: 'fade',
      textEffect: params.effect,
      transition: 'fade',
      textAnimation: 'fade_up',
      textExitAnimation: 'fade_out',
      textAnimationSpeedMs: 540,
      textAnimationEasing: 'cinematic',
      motionLyricStyle: 'standard',
    },
    createdAt: '2026-12-31T00:00:00.000Z',
    updatedAt: '2026-12-31T00:00:00.000Z',
  };
}

const BG_GOLDEN = '/src/assets/images/bg_worship_golden_sky_1795844115592.jpg';
const BG_RAYS = '/src/assets/images/bg_worship_light_rays_1795844114752.jpg';
const BG_ABSTRACT = '/src/assets/images/bg_worship_abstract_waves_1795844117461.jpg';
const BG_OCEAN = '/src/assets/images/bg_worship_ocean_calm_1795844116168.jpg';

export const VIP_FOUR_BUILT_IN_THEMES: WorshipTheme[] = [
  makeVipTheme({
    id: 'theme-vip-ribbon-brush',
    name: 'VIP 1 — Pita Kapsul + Kuas Kontras',
    description: 'Ribbon Brush: huruf kuas putih tegas di atas sapuan kuas merah berbingkai emas & garis bawah emas',
    effect: 'vip_ribbon_brush',
    fontFamily: 'Kaushan Script',
    fontWeight: 700,
    maxFontSize: 138,
    textColor: '#FFFFFF',
    vipSecondaryColor: '#FFFFFF',
    accentColor: '#FACC15',
    vipBandColor: '#C80E0E',
    backgroundType: 'image',
    backgroundUrl: BG_GOLDEN,
    backgroundColor: '#1E1B3A',
    overlayOpacity: 0.28,
  }),
  makeVipTheme({
    id: 'theme-vip-swiss-slanted',
    name: 'VIP 2 — Diagonal Split Kinetik',
    description: 'Swiss Slanted: tipografi miring kinetik kuning-putih dengan speed bar diagonal & aksen ganda',
    effect: 'vip_swiss_slanted',
    fontFamily: 'Barlow Condensed',
    fontWeight: 900,
    maxFontSize: 156,
    textColor: '#FACC15',
    vipSecondaryColor: '#FFFFFF',
    accentColor: '#FACC15',
    vipBandColor: '#FFFFFF',
    backgroundType: 'image',
    backgroundUrl: BG_RAYS,
    backgroundColor: '#0B1D4E',
    overlayOpacity: 0.24,
  }),
  makeVipTheme({
    id: 'theme-vip-cathedral-didone',
    name: 'VIP 3 — Serif Kemuliaan Berlapis',
    description: 'Cathedral Didone: serif tinggi ivory berlapis bayangan 3D hangat dengan pilar emas bermata berlian',
    effect: 'vip_cathedral_didone',
    fontFamily: 'Bodoni Moda',
    fontWeight: 700,
    maxFontSize: 162,
    textColor: '#FFFDF5',
    vipSecondaryColor: '#FFF8E7',
    accentColor: '#FDE68A',
    vipBandColor: '#5B0812',
    backgroundType: 'color',
    backgroundColor: '#5B0812',
    overlayOpacity: 0.14,
  }),
  makeVipTheme({
    id: 'theme-vip-concert-3d-block',
    name: 'VIP 4 — Blok 3D Panggung Konser',
    description: 'Offset Solid Shadow: blok miring putih tebal dengan ekstrusi 3D emas solid & garis laser panggung',
    effect: 'vip_concert_3d_block',
    fontFamily: 'Barlow Condensed',
    fontWeight: 900,
    maxFontSize: 152,
    textColor: '#FFFFFF',
    vipSecondaryColor: '#FFFFFF',
    accentColor: '#F59E0B',
    vipBandColor: '#92400E',
    backgroundType: 'image',
    backgroundUrl: BG_ABSTRACT,
    backgroundColor: '#0A1244',
    overlayOpacity: 0.25,
    uppercase: true,
  }),
  makeVipTheme({
    id: 'theme-vip-modern-minimalist',
    name: 'VIP 5 — Modern Minimalis Elegan',
    description: 'Sans geometris modern bersih miring dengan garis pengapit minimalis pada sub-baris',
    effect: 'vip_modern_minimalist',
    fontFamily: 'Outfit',
    fontWeight: 800,
    maxFontSize: 148,
    textColor: '#FFFFFF',
    vipSecondaryColor: '#F1F5F9',
    accentColor: '#FFFFFF',
    vipBandColor: '#FFFFFF',
    backgroundType: 'image',
    backgroundUrl: BG_GOLDEN,
    backgroundColor: '#1E293B',
    overlayOpacity: 0.26,
  }),
  makeVipTheme({
    id: 'theme-vip-geometric-worship',
    name: 'VIP 6 — Geometric Worship',
    description: 'Judul putih tajam berpadu pita kuning miring, garis potong ganda // & aksen geometris',
    effect: 'vip_geometric_worship',
    fontFamily: 'Barlow Condensed',
    fontWeight: 900,
    maxFontSize: 152,
    textColor: '#FFFFFF',
    vipSecondaryColor: '#0F172A',
    accentColor: '#FACC15',
    vipBandColor: '#FFFFFF',
    backgroundType: 'image',
    backgroundUrl: BG_RAYS,
    backgroundColor: '#17104A',
    overlayOpacity: 0.26,
  }),
  makeVipTheme({
    id: 'theme-vip-script-frame',
    name: 'VIP 7 — Script Modern + Frame',
    description: 'Kuas ekspresif menembus bingkai emas bercahaya dengan garis bawah swash halus',
    effect: 'vip_script_frame',
    fontFamily: 'Kaushan Script',
    fontWeight: 700,
    maxFontSize: 150,
    textColor: '#FFFFFF',
    vipSecondaryColor: '#F8FAFC',
    accentColor: '#F5C542',
    vipBandColor: '#F5C542',
    backgroundType: 'color',
    backgroundColor: '#230833',
    overlayOpacity: 0.14,
  }),
  makeVipTheme({
    id: 'theme-vip-bold-impact',
    name: 'VIP 8 — Bold Sans Serif Impact',
    description: 'Blok putih super tebal di atas pita kuning miring beraksen garis kecepatan ganda',
    effect: 'vip_bold_impact',
    fontFamily: 'Barlow Condensed',
    fontWeight: 900,
    maxFontSize: 156,
    textColor: '#FFFFFF',
    vipSecondaryColor: '#0F172A',
    accentColor: '#FACC15',
    vipBandColor: '#FFFFFF',
    backgroundType: 'image',
    backgroundUrl: BG_OCEAN,
    backgroundColor: '#1D4ED8',
    overlayOpacity: 0.24,
    uppercase: true,
  }),
  makeVipTheme({
    id: 'theme-vip-classic-modern-serif',
    name: 'VIP 9 — Classic Modern Serif',
    description: 'Serif klasik anggun berbayangan hangat dengan garis pembatas emas & salib kecil',
    effect: 'vip_classic_modern_serif',
    fontFamily: 'Playfair Display',
    fontWeight: 700,
    maxFontSize: 146,
    textColor: '#FFFFFF',
    vipSecondaryColor: '#FFFBEB',
    accentColor: '#FCD34D',
    vipBandColor: '#6B0A14',
    backgroundType: 'color',
    backgroundColor: '#6B0A14',
    overlayOpacity: 0.16,
  }),
  makeVipTheme({
    id: 'theme-vip-neon-clean-modern',
    name: 'VIP 10 — Neon Clean Modern',
    description: 'Tipografi miring tajam putih dilingkari busur elips emas kinetik modern',
    effect: 'vip_neon_clean_modern',
    fontFamily: 'Barlow Condensed',
    fontWeight: 900,
    maxFontSize: 152,
    textColor: '#FFFFFF',
    vipSecondaryColor: '#F8FAFC',
    accentColor: '#F59E0B',
    vipBandColor: '#FACC15',
    backgroundType: 'image',
    backgroundUrl: BG_ABSTRACT,
    backgroundColor: '#0A194F',
    overlayOpacity: 0.24,
  }),
  makeVipTheme({
    id: 'theme-vip-worship-banner',
    name: 'VIP 11 — Worship Banner',
    description: 'Mahkota emas di atas huruf kuas putih & pita sapuan kuas kuning penuh energi',
    effect: 'vip_worship_banner',
    fontFamily: 'Kaushan Script',
    fontWeight: 700,
    maxFontSize: 146,
    textColor: '#FFFFFF',
    vipSecondaryColor: '#0F172A',
    accentColor: '#FACC15',
    vipBandColor: '#FACC15',
    backgroundType: 'image',
    backgroundUrl: BG_RAYS,
    backgroundColor: '#07226B',
    overlayOpacity: 0.26,
  }),
  makeVipTheme({
    id: 'theme-vip-circle-glow',
    name: 'VIP 12 — Modern Circle Glow',
    description: 'Cincin cahaya emas bercahaya di belakang huruf miring putih modern & garis tipis',
    effect: 'vip_circle_glow',
    fontFamily: 'Barlow Condensed',
    fontWeight: 900,
    maxFontSize: 146,
    textColor: '#FFFFFF',
    vipSecondaryColor: '#F8FAFC',
    accentColor: '#FDE047',
    vipBandColor: '#FFFFFF',
    backgroundType: 'color',
    backgroundColor: '#1E1144',
    overlayOpacity: 0.14,
  }),
  makeVipTheme({
    id: 'theme-vip-elegant-flow',
    name: 'VIP 13 — Elegant Flow',
    description: 'Kaligrafi mengalir mewah dengan swash emas & ornamen berlian klasik di bawahnya',
    effect: 'vip_elegant_flow',
    fontFamily: 'Great Vibes',
    fontWeight: 700,
    maxFontSize: 158,
    textColor: '#FFFFFF',
    vipSecondaryColor: '#FFFDF5',
    accentColor: '#FDE047',
    vipBandColor: '#FDE047',
    backgroundType: 'image',
    backgroundUrl: BG_GOLDEN,
    backgroundColor: '#1E293B',
    overlayOpacity: 0.28,
  }),
  makeVipTheme({
    id: 'theme-vip-grunge-modern',
    name: 'VIP 14 — Grunge Modern',
    description: 'Sapuan kuas merah bergerigi & pita putih miring kontras tajam bergaya konser rock',
    effect: 'vip_grunge_modern',
    fontFamily: 'Barlow Condensed',
    fontWeight: 900,
    maxFontSize: 154,
    textColor: '#FFFFFF',
    vipSecondaryColor: '#0B0F19',
    accentColor: '#F8FAFC',
    vipBandColor: '#DC2626',
    backgroundType: 'color',
    backgroundColor: '#141518',
    overlayOpacity: 0.1,
    uppercase: true,
  }),
  makeVipTheme({
    id: 'theme-vip-futuristic-worship',
    name: 'VIP 15 — Futuristic Worship',
    description: 'Ikon salib neon biru elektrik di sisi kiri dipadu tipografi miring modern futuristik',
    effect: 'vip_futuristic_worship',
    fontFamily: 'Barlow Condensed',
    fontWeight: 900,
    maxFontSize: 152,
    textColor: '#FFFFFF',
    vipSecondaryColor: '#F1F5F9',
    accentColor: '#38BDF8',
    vipBandColor: '#2563EB',
    backgroundType: 'color',
    backgroundColor: '#040E2E',
    overlayOpacity: 0.15,
  }),
  makeVipTheme({
    id: 'theme-vip-nature-worship',
    name: 'VIP 16 — Nature Worship',
    description: 'Kuas putih & kuning cerah berpadu garis bawah emas lembut untuk ibadah alam & pagi',
    effect: 'vip_nature_worship',
    fontFamily: 'Kaushan Script',
    fontWeight: 700,
    maxFontSize: 146,
    textColor: '#FFFFFF',
    vipSecondaryColor: '#FACC15',
    accentColor: '#FDE047',
    vipBandColor: '#FFFFFF',
    backgroundType: 'image',
    backgroundUrl: BG_OCEAN,
    backgroundColor: '#0F2E2E',
    overlayOpacity: 0.25,
  }),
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
  vip_ribbon_brush: { primary: 'Teks Baris 1', secondary: 'Teks Baris 2', accent: 'Aksen Emas', band: 'Pita Kuas Merah', showBand: true },
  vip_swiss_slanted: { primary: 'Teks Baris 1', secondary: 'Teks Baris 2', accent: 'Aksen Kuning / Emas', band: 'Garis Kecepatan Atas', showBand: true },
  vip_cathedral_didone: { primary: 'Teks Utama', secondary: 'Teks Bawah', accent: 'Pilar & Berlian Emas', band: 'Cahaya Latar', showBand: false },
  vip_concert_3d_block: { primary: 'Wajah Huruf Baris 1', secondary: 'Wajah Huruf Baris 2', accent: 'Sisi 3D Emas Atas', band: 'Bayangan 3D Dalam', showBand: true },
  vip_modern_minimalist: { primary: 'Teks Baris 1', secondary: 'Teks Baris 2', accent: 'Garis Minimalis', band: 'Aksen Tambahan', showBand: false },
  vip_geometric_worship: { primary: 'Teks Baris 1', secondary: 'Teks Pita Bawah', accent: 'Warna Pita Kuning', band: 'Garis Potong //', showBand: true },
  vip_script_frame: { primary: 'Teks Kuas Utama', secondary: 'Teks Bawah', accent: 'Bingkai & Swash Emas', band: 'Cahaya Bingkai', showBand: false },
  vip_bold_impact: { primary: 'Teks Baris 1', secondary: 'Teks Pita Bawah', accent: 'Warna Pita Kuning', band: 'Garis Kecepatan', showBand: true },
  vip_classic_modern_serif: { primary: 'Teks Serif Utama', secondary: 'Teks Bawah', accent: 'Garis & Salib Emas', band: 'Latar Velvet', showBand: false },
  vip_neon_clean_modern: { primary: 'Teks Baris 1', secondary: 'Teks Baris 2', accent: 'Busur Elips Emas', band: 'Sorot Busur', showBand: true },
  vip_worship_banner: { primary: 'Teks Kuas Utama', secondary: 'Teks Pita Bawah', accent: 'Mahkota Emas', band: 'Pita Kuas Kuning', showBand: true },
  vip_circle_glow: { primary: 'Teks Baris 1', secondary: 'Teks Baris 2', accent: 'Cincin Cahaya Emas', band: 'Garis Tipis', showBand: true },
  vip_elegant_flow: { primary: 'Kaligrafi Utama', secondary: 'Teks Bawah', accent: 'Swash & Berlian Emas', band: 'Aksen', showBand: false },
  vip_grunge_modern: { primary: 'Teks Baris 1', secondary: 'Teks Pita Putih', accent: 'Pita Bawah Putih', band: 'Kuas Merah Grunge', showBand: true },
  vip_futuristic_worship: { primary: 'Teks Baris 1', secondary: 'Teks Baris 2', accent: 'Salib Neon Biru', band: 'Sorot Biru Dalam', showBand: true },
  vip_nature_worship: { primary: 'Teks Baris 1', secondary: 'Teks Baris 2', accent: 'Garis Kuas Emas', band: 'Aksen', showBand: false },
};
