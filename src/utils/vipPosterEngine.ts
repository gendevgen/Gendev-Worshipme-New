import type {
  TextEffectStyle,
  TypographyConfig,
  VipPhraseSplitMode,
  VipThemeCustomConfig,
  WorshipTheme,
} from '@/src/types';

export const VIP_TEXT_EFFECT_IDS = [
  'ribbon_brush_banner',
  'swiss_diagonal_slanted',
  'cathedral_didone_crest',
  'concert_3d_extrude',
  'minimalis_elegan_horizon',
  'geometric_slash_slanted',
  'script_frame_gold',
  'bold_impact_split_band',
  'classic_serif_cross',
  'orbit_swoosh_clean',
  'worship_crown_banner',
  'circle_crest_modern',
  'elegant_script_diamond',
  'grunge_brush_double',
  'futuristic_clean_horizon',
  'nature_dual_script',
] as const;

export type VipPosterEffectId = (typeof VIP_TEXT_EFFECT_IDS)[number];

export const VIP_THEME_IDS = [
  'theme-sig-01-ribbon-brush',
  'theme-sig-02-swiss-slanted',
  'theme-sig-03-cathedral-didone',
  'theme-sig-04-concert-3d-extrude',
  'theme-sig-05-minimalis-elegan',
  'theme-sig-06-geometric-worship',
  'theme-sig-07-script-frame-gold',
  'theme-sig-08-bold-impact-split',
  'theme-sig-09-classic-serif-cross',
  'theme-sig-10-orbit-swoosh-clean',
  'theme-sig-11-worship-crown-banner',
  'theme-sig-12-circle-crest-modern',
  'theme-sig-13-elegant-script-diamond',
  'theme-sig-14-grunge-brush-double',
  'theme-sig-15-futuristic-worship',
  'theme-sig-16-nature-dual-script',
] as const;

export const VIP_TEXT_EFFECT_SET = new Set<string>(VIP_TEXT_EFFECT_IDS);
export const VIP_THEME_ID_SET = new Set<string>(VIP_THEME_IDS);

export function isVipTextEffect(effect?: TextEffectStyle | string | null): effect is VipPosterEffectId {
  return Boolean(effect && VIP_TEXT_EFFECT_SET.has(effect));
}

export function isVipWorshipTheme(
  theme?: Pick<WorshipTheme, 'id' | 'typography'> | null
): boolean {
  if (!theme) return false;
  return VIP_THEME_ID_SET.has(theme.id) || isVipTextEffect(theme.typography?.textEffect);
}

/**
 * Enforces strict single-line, sharp, glow-free VIP poster invariants
 * regardless of user theme/storage state.
 */
export function enforceVipTypography(typ: TypographyConfig): TypographyConfig {
  if (!isVipTextEffect(typ.textEffect)) return typ;
  return {
    ...typ,
    displayMode: 'single_line',
    textGlow: false,
    textGlowIntensity: 0,
    maxLines: 1,
    longTextPolicy: 'shrink_then_split',
  };
}

export const VIP_SAMPLE_LYRICS_BY_EFFECT: Record<VipPosterEffectId, string> = {
  ribbon_brush_banner: 'Karya Besar Tuhan',
  swiss_diagonal_slanted: 'Bangkit Dalam Kuasa',
  cathedral_didone_crest: 'Mulia Nama-Mu Tuhan',
  concert_3d_extrude: 'Bersorak Bagi Raja',
  minimalis_elegan_horizon: 'Hadirat-Mu Penuhi Tempat Ini',
  geometric_slash_slanted: 'Kasih Setia Selamanya',
  script_frame_gold: 'Yesus Pengharapanku',
  bold_impact_split_band: 'Raja Segala Raja',
  classic_serif_cross: 'Suci Suci Tuhan',
  orbit_swoosh_clean: 'Kuasa-Mu Sempurna',
  worship_crown_banner: 'Terpujilah Sang Raja',
  circle_crest_modern: 'Kudus Mulia Selamanya',
  elegant_script_diamond: 'Kasih Yang Abadi',
  grunge_brush_double: 'Menang Bersama Yesus',
  futuristic_clean_horizon: 'Terang Dunia Menyala',
  nature_dual_script: 'Indah Rencana Tuhan',
};

export function getVipSamplePhrase(effect?: TextEffectStyle | string | null): string {
  if (isVipTextEffect(effect)) {
    return VIP_SAMPLE_LYRICS_BY_EFFECT[effect];
  }
  return 'Mulia Nama-Mu Tuhan';
}

export interface VipStudioPreset {
  id: string;
  label: string;
  patch: Partial<VipThemeCustomConfig>;
  textColor?: string;
  accentColor?: string;
  outlineColor?: string;
}

export interface VipStudioMeta {
  effect: VipPosterEffectId;
  shortBadge: string;
  studioTitle: string;
  studioSubtitle: string;
  anatomyNote: string;
  defaults: Required<VipThemeCustomConfig>;
  presets: [VipStudioPreset, VipStudioPreset, VipStudioPreset];
}

const BASE_DEFAULTS: Required<VipThemeCustomConfig> = {
  heroFontFamily: 'Montserrat',
  subFontFamily: 'Montserrat',
  heroFontWeight: 800,
  heroScale: 1,
  subScale: 1,
  footerScale: 1,
  subTrackingEm: 0.22,
  heroUppercase: true,
  tiltDeg: 0,
  skewDeg: 0,
  phraseSplitMode: 'auto',
  lineGapScale: 1,
  strokeScale: 1,
  ornamentScale: 1,
  brushSpread: 1,
  splitRatio: 0.45,
  extrudeDepth: 8,
  extrudeDirection: 'down_right',
  crownPosition: 'center',
  dividerIcon: 'cross',
  orbitRotateDeg: -9,
  secondaryColor: '#EC4899',
  frameRadiusPx: 14,
  crossGlowPx: 12,
  showPrimaryDecor: true,
  showSecondaryDecor: true,
  showCornerBracket: true,
  leftBlockWidthPx: 108,
};

function makeDefaults(patch: Partial<VipThemeCustomConfig>): Required<VipThemeCustomConfig> {
  return { ...BASE_DEFAULTS, ...patch };
}

export const VIP_STUDIO_META: Record<VipPosterEffectId, VipStudioMeta> = {
  ribbon_brush_banner: {
    effect: 'ribbon_brush_banner',
    shortBadge: 'Studio Pita Kuas #1',
    studioTitle: 'Editor Pita Kuas Kaligrafi',
    studioSubtitle: 'Atur kaligrafi kata utama, panjang sapuan kuas, kemiringan pita, dan sub-baris atas.',
    anatomyNote: 'Anatomi: Sub-baris penanda di atas + Hero kaligrafi besar menempel di pita sapuan kuas.',
    defaults: makeDefaults({
      heroFontFamily: 'Kaushan Script',
      subFontFamily: 'Montserrat',
      heroFontWeight: 700,
      heroUppercase: false,
      tiltDeg: -3,
      brushSpread: 1.05,
      subTrackingEm: 0.24,
      secondaryColor: '#FDE047',
    }),
    presets: [
      {
        id: 'crimson_sweep',
        label: 'Kuas Merah Klasik',
        patch: { heroFontFamily: 'Kaushan Script', subFontFamily: 'Montserrat', tiltDeg: -3, brushSpread: 1.08, showPrimaryDecor: true },
        textColor: '#FFFFFF',
        accentColor: '#DC2626',
      },
      {
        id: 'royal_indigo_brush',
        label: 'Kuas Safir Panggung',
        patch: { heroFontFamily: 'Great Vibes', subFontFamily: 'Outfit', tiltDeg: -1.5, brushSpread: 1.2, heroScale: 1.08 },
        textColor: '#FFFFFF',
        accentColor: '#2563EB',
      },
      {
        id: 'golden_script_slash',
        label: 'Kuas Emas Hangat',
        patch: { heroFontFamily: 'Dancing Script', subFontFamily: 'Cinzel', tiltDeg: -4, brushSpread: 1.0, strokeScale: 1.2 },
        textColor: '#FFFFFF',
        accentColor: '#D97706',
      },
    ],
  },
  swiss_diagonal_slanted: {
    effect: 'swiss_diagonal_slanted',
    shortBadge: 'Studio Swiss Slanted #2',
    studioTitle: 'Editor Swiss Diagonal Miring',
    studioSubtitle: 'Kontrol sudut kemiringan skew, ketebalan dua garis pemisah, dan blok kanan kontras.',
    anatomyNote: 'Anatomi: Teks miring dinamis diapit garis diagonal dwi-warna + blok penegas kanan.',
    defaults: makeDefaults({
      heroFontFamily: 'Montserrat',
      subFontFamily: 'Space Grotesk',
      heroFontWeight: 900,
      heroUppercase: true,
      skewDeg: -10,
      subTrackingEm: 0.2,
      secondaryColor: '#38BDF8',
      ornamentScale: 1.05,
    }),
    presets: [
      {
        id: 'swiss_kinetic',
        label: 'Swiss Miring Tajam',
        patch: { heroFontFamily: 'Montserrat', skewDeg: -10, ornamentScale: 1.05, showPrimaryDecor: true, showSecondaryDecor: true },
        textColor: '#FFFFFF',
        accentColor: '#FACC15',
      },
      {
        id: 'editorial_cyan',
        label: 'Editorial Sian Neon',
        patch: { heroFontFamily: 'Space Grotesk', skewDeg: -6, secondaryColor: '#06B6D4', heroScale: 1.04 },
        textColor: '#FFFFFF',
        accentColor: '#06B6D4',
      },
      {
        id: 'upright_monolith',
        label: 'Tegak Arsitektur',
        patch: { heroFontFamily: 'Oswald', skewDeg: -2, ornamentScale: 1.2, lineGapScale: 0.9 },
        textColor: '#F8FAFC',
        accentColor: '#F97316',
      },
    ],
  },
  cathedral_didone_crest: {
    effect: 'cathedral_didone_crest',
    shortBadge: 'Studio Katedral #3',
    studioTitle: 'Editor Katedral Didone Klasik',
    studioSubtitle: 'Atur proporsi serif agung, pilar pengapit kiri-kanan, dan kristal berlian penutup.',
    anatomyNote: 'Anatomi: Judul serif liturgi megah + pilar vertikal samping + ornamen berlian atas & bawah.',
    defaults: makeDefaults({
      heroFontFamily: 'Cinzel',
      subFontFamily: 'Playfair Display',
      heroFontWeight: 700,
      heroUppercase: true,
      subTrackingEm: 0.28,
      ornamentScale: 1.05,
      strokeScale: 1,
      secondaryColor: '#FDE047',
    }),
    presets: [
      {
        id: 'cathedral_gold',
        label: 'Katedral Emas',
        patch: { heroFontFamily: 'Cinzel', subFontFamily: 'Cinzel', showPrimaryDecor: true, showSecondaryDecor: true, ornamentScale: 1.08 },
        textColor: '#FFFFFF',
        accentColor: '#FDE047',
      },
      {
        id: 'liturgy_pearl',
        label: 'Mutiara Klasik',
        patch: { heroFontFamily: 'Playfair Display', subFontFamily: 'Lora', subTrackingEm: 0.34, heroScale: 1.06 },
        textColor: '#FFFFFF',
        accentColor: '#E2E8F0',
      },
      {
        id: 'cathedral_minimal',
        label: 'Serif Pilar Bersih',
        patch: { heroFontFamily: 'Cinzel', showSecondaryDecor: false, ornamentScale: 0.9, heroUppercase: true },
        textColor: '#FEF3C7',
        accentColor: '#F59E0B',
      },
    ],
  },
  concert_3d_extrude: {
    effect: 'concert_3d_extrude',
    shortBadge: 'Studio 3D Extrude #4',
    studioTitle: 'Editor Konser 3D Extrude',
    studioSubtitle: 'Ubah kedalaman lapisan 3D, arah bayangan balok, serta pita kontras sub-baris konser.',
    anatomyNote: 'Anatomi: Huruf balok 3D berlapis presisi tanpa blur + pita sorot panggung bawah.',
    defaults: makeDefaults({
      heroFontFamily: 'Archivo Black',
      subFontFamily: 'Montserrat',
      heroFontWeight: 900,
      heroUppercase: true,
      extrudeDepth: 9,
      extrudeDirection: 'down_right',
      tiltDeg: -2,
      secondaryColor: '#B45309',
    }),
    presets: [
      {
        id: 'stadium_gold_3d',
        label: 'Stadion Emas 3D',
        patch: { heroFontFamily: 'Archivo Black', extrudeDepth: 10, extrudeDirection: 'down_right', tiltDeg: -2 },
        textColor: '#FACC15',
        accentColor: '#F59E0B',
        outlineColor: '#0F172A',
      },
      {
        id: 'arena_white_3d',
        label: 'Arena Putih Tegas',
        patch: { heroFontFamily: 'Bebas Neue', extrudeDepth: 12, extrudeDirection: 'down', tiltDeg: 0, heroScale: 1.15 },
        textColor: '#FFFFFF',
        accentColor: '#EF4444',
        outlineColor: '#1E293B',
      },
      {
        id: 'retro_left_block',
        label: 'Balok 3D Kiri',
        patch: { heroFontFamily: 'Oswald', extrudeDepth: 8, extrudeDirection: 'down_left', tiltDeg: -3 },
        textColor: '#FDE047',
        accentColor: '#38BDF8',
        outlineColor: '#090D16',
      },
    ],
  },
  minimalis_elegan_horizon: {
    effect: 'minimalis_elegan_horizon',
    shortBadge: 'Studio Horizon #5',
    studioTitle: 'Editor Minimalis Elegan Horizon',
    studioSubtitle: 'Atur sudut siku bidikan L, ketebalan garis rambut, kemiringan halus, dan jarak baris.',
    anatomyNote: 'Anatomi: Siku viewfinder presisi membingkai teks miring tipis & garis horizon bersih.',
    defaults: makeDefaults({
      heroFontFamily: 'Outfit',
      subFontFamily: 'Plus Jakarta Sans',
      heroFontWeight: 700,
      heroUppercase: true,
      skewDeg: -4,
      strokeScale: 1,
      showCornerBracket: true,
      subTrackingEm: 0.28,
    }),
    presets: [
      {
        id: 'horizon_clean',
        label: 'Viewfinder Putih',
        patch: { heroFontFamily: 'Outfit', skewDeg: -4, showCornerBracket: true, strokeScale: 1 },
        textColor: '#FFFFFF',
        accentColor: '#E2E8F0',
      },
      {
        id: 'studio_sage',
        label: 'Editorial Tipis',
        patch: { heroFontFamily: 'DM Sans', heroFontWeight: 600, skewDeg: 0, subTrackingEm: 0.36, showCornerBracket: true },
        textColor: '#F8FAFC',
        accentColor: '#94A3B8',
      },
      {
        id: 'cinema_horizon',
        label: 'Garis Sinema Tanpa Siku',
        patch: { heroFontFamily: 'Space Grotesk', showCornerBracket: false, showPrimaryDecor: true, strokeScale: 1.4 },
        textColor: '#FFFFFF',
        accentColor: '#FACC15',
      },
    ],
  },
  geometric_slash_slanted: {
    effect: 'geometric_slash_slanted',
    shortBadge: 'Studio Slash // #6',
    studioTitle: 'Editor Geometric Slash Worship',
    studioSubtitle: 'Sesuaikan ganda garis miring //, rasio balok warna aksen, dan ketebalan huruf.',
    anatomyNote: 'Anatomi: Simbol slash ganda // tegas + teks utama + pita blok kanan/bawah kontras.',
    defaults: makeDefaults({
      heroFontFamily: 'Montserrat',
      subFontFamily: 'Space Grotesk',
      heroFontWeight: 800,
      heroUppercase: true,
      skewDeg: -9,
      ornamentScale: 1.1,
      leftBlockWidthPx: 92,
      secondaryColor: '#38BDF8',
    }),
    presets: [
      {
        id: 'slash_gold',
        label: 'Slash // Kuning',
        patch: { heroFontFamily: 'Montserrat', skewDeg: -9, ornamentScale: 1.1, showPrimaryDecor: true },
        textColor: '#FFFFFF',
        accentColor: '#FACC15',
      },
      {
        id: 'slash_electric',
        label: 'Slash // Elektrik',
        patch: { heroFontFamily: 'Space Grotesk', skewDeg: -12, ornamentScale: 1.25, secondaryColor: '#22D3EE' },
        textColor: '#FFFFFF',
        accentColor: '#22D3EE',
      },
      {
        id: 'slash_crimson',
        label: 'Slash // Merah',
        patch: { heroFontFamily: 'Oswald', skewDeg: -6, heroScale: 1.08, ornamentScale: 1.0 },
        textColor: '#F8FAFC',
        accentColor: '#F43F5E',
      },
    ],
  },
  script_frame_gold: {
    effect: 'script_frame_gold',
    shortBadge: 'Studio Bingkai Emas #7',
    studioTitle: 'Editor Kaligrafi + Bingkai Emas',
    studioSubtitle: 'Sesuaikan huruf skrip tangan, kelengkungan sudut bingkai emas, dan ketebalan garis.',
    anatomyNote: 'Anatomi: Kaligrafi anggun berada di dalam bingkai garis emas presisi tanpa noise.',
    defaults: makeDefaults({
      heroFontFamily: 'Kaushan Script',
      subFontFamily: 'Cinzel',
      heroFontWeight: 700,
      heroUppercase: false,
      frameRadiusPx: 14,
      strokeScale: 1.05,
      ornamentScale: 1,
      subTrackingEm: 0.24,
    }),
    presets: [
      {
        id: 'gold_round_frame',
        label: 'Bingkai Emas Klasik',
        patch: { heroFontFamily: 'Kaushan Script', frameRadiusPx: 14, strokeScale: 1.05, showPrimaryDecor: true },
        textColor: '#FFFFFF',
        accentColor: '#F59E0B',
      },
      {
        id: 'sharp_gallery_frame',
        label: 'Bingkai Tajam Galeri',
        patch: { heroFontFamily: 'Great Vibes', frameRadiusPx: 2, strokeScale: 1.25, heroScale: 1.1 },
        textColor: '#FFFFFF',
        accentColor: '#FDE047',
      },
      {
        id: 'pill_amber_frame',
        label: 'Kapsul Kaligrafi',
        patch: { heroFontFamily: 'Dancing Script', frameRadiusPx: 30, strokeScale: 0.95, subFontFamily: 'Montserrat' },
        textColor: '#FEF3C7',
        accentColor: '#FBBF24',
      },
    ],
  },
  bold_impact_split_band: {
    effect: 'bold_impact_split_band',
    shortBadge: 'Studio Bold Impact #8',
    studioTitle: 'Editor Bold Sans Serif Impact',
    studioSubtitle: 'Atur proporsi pemecahan kata pahlawan, panjang garis kecepatan, dan pita tengah emas.',
    anatomyNote: 'Anatomi: Huruf tinggi super padat + pita kecepatan kiri-kanan + sub-baris blok emas.',
    defaults: makeDefaults({
      heroFontFamily: 'Bebas Neue',
      subFontFamily: 'Montserrat',
      heroFontWeight: 800,
      heroUppercase: true,
      brushSpread: 1.05,
      splitRatio: 0.45,
      subTrackingEm: 0.25,
    }),
    presets: [
      {
        id: 'impact_bebas',
        label: 'Poster Bebas Tegas',
        patch: { heroFontFamily: 'Bebas Neue', splitRatio: 0.45, brushSpread: 1.05, showPrimaryDecor: true },
        textColor: '#FFFFFF',
        accentColor: '#FACC15',
      },
      {
        id: 'impact_anton',
        label: 'Blok Anton Stadion',
        patch: { heroFontFamily: 'Archivo Black', heroScale: 0.95, splitRatio: 0.52, brushSpread: 1.2 },
        textColor: '#FFFFFF',
        accentColor: '#F59E0B',
      },
      {
        id: 'impact_oswald',
        label: 'Minimalis Kecepatan',
        patch: { heroFontFamily: 'Oswald', showSecondaryDecor: false, brushSpread: 0.85, strokeScale: 1.1 },
        textColor: '#F8FAFC',
        accentColor: '#38BDF8',
      },
    ],
  },
  classic_serif_cross: {
    effect: 'classic_serif_cross',
    shortBadge: 'Studio Salib Serif #9',
    studioTitle: 'Editor Serif Klasik Salib Tengah',
    studioSubtitle: 'Pilih ikon pemisah tengah (Salib, Berlian, atau Garis), huruf serif, dan jarak tumpukan.',
    anatomyNote: 'Anatomi: Frasa atas + pemisah ikon salib/berlian bersayap garis + frasa inti serif.',
    defaults: makeDefaults({
      heroFontFamily: 'Cinzel',
      subFontFamily: 'Lora',
      heroFontWeight: 700,
      heroUppercase: true,
      dividerIcon: 'cross',
      ornamentScale: 1.05,
      lineGapScale: 1.05,
    }),
    presets: [
      {
        id: 'hymn_cross',
        label: 'Salib Emas Khidmat',
        patch: { heroFontFamily: 'Cinzel', dividerIcon: 'cross', ornamentScale: 1.1, showPrimaryDecor: true },
        textColor: '#FFFFFF',
        accentColor: '#FDE047',
      },
      {
        id: 'liturgy_diamond',
        label: 'Berlian Liturgi',
        patch: { heroFontFamily: 'Playfair Display', dividerIcon: 'diamond', subFontFamily: 'Cinzel', heroUppercase: false },
        textColor: '#FFFFFF',
        accentColor: '#F59E0B',
      },
      {
        id: 'clean_serif_line',
        label: 'Garis Serif Bersih',
        patch: { heroFontFamily: 'Merriweather', dividerIcon: 'none', strokeScale: 1.2, lineGapScale: 1.15 },
        textColor: '#FEF9C3',
        accentColor: '#E2E8F0',
      },
    ],
  },
  orbit_swoosh_clean: {
    effect: 'orbit_swoosh_clean',
    shortBadge: 'Studio Orbit #10',
    studioTitle: 'Editor Orbit Swoosh Dinamis',
    studioSubtitle: 'Putar sudut cincin orbit elips, atur ketebalan lintasan, dan kapsul sorot bawah.',
    anatomyNote: 'Anatomi: Cincin elips orbit miring mengelilingi judul hero + lencana kapsul sub-baris.',
    defaults: makeDefaults({
      heroFontFamily: 'Outfit',
      subFontFamily: 'Montserrat',
      heroFontWeight: 800,
      heroUppercase: true,
      orbitRotateDeg: -9,
      ornamentScale: 1.05,
      strokeScale: 1.05,
      secondaryColor: '#38BDF8',
    }),
    presets: [
      {
        id: 'orbit_gold',
        label: 'Orbit Elips Emas',
        patch: { heroFontFamily: 'Outfit', orbitRotateDeg: -9, ornamentScale: 1.05, showPrimaryDecor: true },
        textColor: '#FFFFFF',
        accentColor: '#FACC15',
      },
      {
        id: 'orbit_steep',
        label: 'Orbit Planet Tajam',
        patch: { heroFontFamily: 'Space Grotesk', orbitRotateDeg: -16, strokeScale: 1.35, secondaryColor: '#38BDF8' },
        textColor: '#FFFFFF',
        accentColor: '#38BDF8',
      },
      {
        id: 'orbit_halo_level',
        label: 'Cincin Sejajar',
        patch: { heroFontFamily: 'Montserrat', orbitRotateDeg: 4, ornamentScale: 1.15, showSecondaryDecor: true },
        textColor: '#FFFFFF',
        accentColor: '#F472B6',
      },
    ],
  },
  worship_crown_banner: {
    effect: 'worship_crown_banner',
    shortBadge: 'Studio Mahkota #11',
    studioTitle: 'Editor Mahkota Banner Emas',
    studioSubtitle: 'Pindahkan posisi mahkota (Kiri, Tengah Atas, Kanan), ukuran ikon, dan pita banner.',
    anatomyNote: 'Anatomi: Ikon mahkota raja vektor presisi + pita banner sub-judul pujian.',
    defaults: makeDefaults({
      heroFontFamily: 'Montserrat',
      subFontFamily: 'Cinzel',
      heroFontWeight: 800,
      heroUppercase: true,
      crownPosition: 'center',
      ornamentScale: 1.08,
      leftBlockWidthPx: 112,
    }),
    presets: [
      {
        id: 'crown_center_royal',
        label: 'Mahkota Atas Agung',
        patch: { heroFontFamily: 'Montserrat', crownPosition: 'center', ornamentScale: 1.12, showPrimaryDecor: true },
        textColor: '#FFFFFF',
        accentColor: '#F59E0B',
      },
      {
        id: 'crown_left_badge',
        label: 'Mahkota Samping Kiri',
        patch: { heroFontFamily: 'Oswald', crownPosition: 'left', ornamentScale: 1.05, heroScale: 1.04 },
        textColor: '#FFFFFF',
        accentColor: '#FACC15',
      },
      {
        id: 'crown_right_herald',
        label: 'Mahkota Samping Kanan',
        patch: { heroFontFamily: 'Cinzel', crownPosition: 'right', ornamentScale: 1.1, subFontFamily: 'Montserrat' },
        textColor: '#FEF3C7',
        accentColor: '#F59E0B',
      },
    ],
  },
  circle_crest_modern: {
    effect: 'circle_crest_modern',
    shortBadge: 'Studio Halo Cincin #12',
    studioTitle: 'Editor Lencana Halo Cincin',
    studioSubtitle: 'Atur diameter cincin ganda, mahkota salib puncak, dan 3 tingkat teks di dalam lencana.',
    anatomyNote: 'Anatomi: Cincin ganda bermahkota salib di puncak membingkai frasa atas, inti, dan penutup.',
    defaults: makeDefaults({
      heroFontFamily: 'Montserrat',
      subFontFamily: 'Outfit',
      heroFontWeight: 800,
      heroUppercase: true,
      ornamentScale: 1.05,
      strokeScale: 1.05,
      lineGapScale: 1,
    }),
    presets: [
      {
        id: 'crest_golden',
        label: 'Cincin Emas Ganda',
        patch: { heroFontFamily: 'Montserrat', ornamentScale: 1.05, showPrimaryDecor: true, showSecondaryDecor: true },
        textColor: '#FFFFFF',
        accentColor: '#FACC15',
      },
      {
        id: 'crest_wide',
        label: 'Lencana Halo Besar',
        patch: { heroFontFamily: 'Cinzel', ornamentScale: 1.25, strokeScale: 1.25, heroScale: 0.96 },
        textColor: '#FFFFFF',
        accentColor: '#38BDF8',
      },
      {
        id: 'crest_clean_ring',
        label: 'Cincin Minimalis',
        patch: { heroFontFamily: 'Plus Jakarta Sans', showSecondaryDecor: false, strokeScale: 0.9, ornamentScale: 1.0 },
        textColor: '#F8FAFC',
        accentColor: '#FDE047',
      },
    ],
  },
  elegant_script_diamond: {
    effect: 'elegant_script_diamond',
    shortBadge: 'Studio Berlian #13',
    studioTitle: 'Editor Skrip Berlian Emas',
    studioSubtitle: 'Pilih font kaligrafi romantis, ukuran pengapit berlian emas, dan garis sayap halus.',
    anatomyNote: 'Anatomi: Kaligrafi lembut diapit pengapit berlian simetris dan label huruf renggang.',
    defaults: makeDefaults({
      heroFontFamily: 'Great Vibes',
      subFontFamily: 'Cinzel',
      heroFontWeight: 700,
      heroUppercase: false,
      ornamentScale: 1.05,
      subTrackingEm: 0.34,
      lineGapScale: 1.05,
    }),
    presets: [
      {
        id: 'diamond_vibes',
        label: 'Great Vibes Berlian',
        patch: { heroFontFamily: 'Great Vibes', ornamentScale: 1.08, subTrackingEm: 0.34, showPrimaryDecor: true },
        textColor: '#FFFFFF',
        accentColor: '#FDE047',
      },
      {
        id: 'diamond_dancing',
        label: 'Dancing Script Hangat',
        patch: { heroFontFamily: 'Dancing Script', subFontFamily: 'Lora', ornamentScale: 1.15, heroScale: 1.06 },
        textColor: '#FEF9C3',
        accentColor: '#F59E0B',
      },
      {
        id: 'diamond_kaushan',
        label: 'Kaushan Klasik Emas',
        patch: { heroFontFamily: 'Kaushan Script', subFontFamily: 'Montserrat', ornamentScale: 0.95, subTrackingEm: 0.26 },
        textColor: '#FFFFFF',
        accentColor: '#FBBF24',
      },
    ],
  },
  grunge_brush_double: {
    effect: 'grunge_brush_double',
    shortBadge: 'Studio Kuas Ganda #14',
    studioTitle: 'Editor Kuas Ganda Dua Pita',
    studioSubtitle: 'Atur dua warna kuas terpisah (Aksen 1 & Aksen 2), lebar sapuan kuas, dan sudut miring.',
    anatomyNote: 'Anatomi: Dua pita sapuan kuas bertumpuk warna ganda dengan blok huruf tegas kontras.',
    defaults: makeDefaults({
      heroFontFamily: 'Archivo Black',
      subFontFamily: 'Montserrat',
      heroFontWeight: 900,
      heroUppercase: true,
      tiltDeg: -3,
      brushSpread: 1.08,
      secondaryColor: '#EC4899',
    }),
    presets: [
      {
        id: 'dual_amber_rose',
        label: 'Kuas Emas & Magenta',
        patch: { heroFontFamily: 'Archivo Black', tiltDeg: -3, brushSpread: 1.1, secondaryColor: '#EC4899' },
        textColor: '#FFFFFF',
        accentColor: '#F59E0B',
      },
      {
        id: 'dual_cyan_violet',
        label: 'Kuas Sian & Violet',
        patch: { heroFontFamily: 'Montserrat', tiltDeg: -2, brushSpread: 1.15, secondaryColor: '#8B5CF6' },
        textColor: '#FFFFFF',
        accentColor: '#06B6D4',
      },
      {
        id: 'dual_crimson_gold',
        label: 'Kuas Merah & Kuning',
        patch: { heroFontFamily: 'Bebas Neue', tiltDeg: -4, brushSpread: 1.0, secondaryColor: '#DC2626', heroScale: 1.14 },
        textColor: '#FFFFFF',
        accentColor: '#FACC15',
      },
    ],
  },
  futuristic_clean_horizon: {
    effect: 'futuristic_clean_horizon',
    shortBadge: 'Studio Futuristik #15',
    studioTitle: 'Editor Futuristik Cahaya Horizon',
    studioSubtitle: 'Kontrol kilau salib vertikal, rentang garis laser cakrawala, dan huruf geometris.',
    anatomyNote: 'Anatomi: Salib cahaya simetris + garis horizon laser + huruf modern renggang presisi.',
    defaults: makeDefaults({
      heroFontFamily: 'Space Grotesk',
      subFontFamily: 'Outfit',
      heroFontWeight: 700,
      heroUppercase: true,
      crossGlowPx: 14,
      ornamentScale: 1.1,
      subTrackingEm: 0.3,
      secondaryColor: '#A855F7',
    }),
    presets: [
      {
        id: 'cyber_horizon_cyan',
        label: 'Laser Sian Futuristik',
        patch: { heroFontFamily: 'Space Grotesk', crossGlowPx: 14, ornamentScale: 1.12, secondaryColor: '#A855F7' },
        textColor: '#FFFFFF',
        accentColor: '#38BDF8',
      },
      {
        id: 'horizon_ice_white',
        label: 'Horizon Putih Kristal',
        patch: { heroFontFamily: 'Outfit', crossGlowPx: 8, ornamentScale: 1.25, secondaryColor: '#38BDF8' },
        textColor: '#F8FAFC',
        accentColor: '#E0F2FE',
      },
      {
        id: 'horizon_amber_ray',
        label: 'Horizon Emas Modern',
        patch: { heroFontFamily: 'Montserrat', crossGlowPx: 12, subTrackingEm: 0.36, secondaryColor: '#F59E0B' },
        textColor: '#FFFFFF',
        accentColor: '#FACC15',
      },
    ],
  },
  nature_dual_script: {
    effect: 'nature_dual_script',
    shortBadge: 'Studio 3-Tingkat Alam #16',
    studioTitle: 'Editor Alam 3-Tingkat Skrip',
    studioSubtitle: 'Padukan font sans atas, font kaligrafi inti, skala kapsul penutup, dan pemecahan kata.',
    anatomyNote: 'Anatomi: 3 Tingkat harmonis — Frasa atas + Hero skrip emas + Kapsul penutup bawah.',
    defaults: makeDefaults({
      heroFontFamily: 'Montserrat',
      subFontFamily: 'Kaushan Script',
      heroFontWeight: 800,
      heroUppercase: true,
      heroScale: 1.0,
      subScale: 1.08,
      footerScale: 1.0,
      secondaryColor: '#34D399',
    }),
    presets: [
      {
        id: 'nature_emerald_gold',
        label: 'Zamrud & Skrip Emas',
        patch: { heroFontFamily: 'Montserrat', subFontFamily: 'Kaushan Script', subScale: 1.1, secondaryColor: '#34D399' },
        textColor: '#FFFFFF',
        accentColor: '#FACC15',
      },
      {
        id: 'nature_sunset_script',
        label: 'Senja Kaligrafi Lembut',
        patch: { heroFontFamily: 'Cinzel', subFontFamily: 'Great Vibes', subScale: 1.2, secondaryColor: '#FB923C' },
        textColor: '#FFFFFF',
        accentColor: '#FDE047',
      },
      {
        id: 'nature_leaf_capsule',
        label: 'Daun Tropis Minimalis',
        patch: { heroFontFamily: 'Outfit', subFontFamily: 'Dancing Script', footerScale: 1.1, secondaryColor: '#4ADE80' },
        textColor: '#F0FDF4',
        accentColor: '#A3E635',
      },
    ],
  },
};

export function getVipStudioMeta(effect?: TextEffectStyle | string | null): VipStudioMeta {
  if (isVipTextEffect(effect)) {
    return VIP_STUDIO_META[effect];
  }
  return VIP_STUDIO_META.ribbon_brush_banner;
}

export function getResolvedVipCustom(
  effect: VipPosterEffectId,
  typography?: Partial<TypographyConfig> | null
): Required<VipThemeCustomConfig> {
  const defaults = VIP_STUDIO_META[effect].defaults;
  const custom = typography?.vipCustom || {};
  const mergedHeroFont = custom.heroFontFamily || typography?.fontFamily || defaults.heroFontFamily;
  const mergedWeight =
    typeof custom.heroFontWeight === 'number'
      ? custom.heroFontWeight
      : typeof typography?.fontWeight === 'number'
      ? typography.fontWeight
      : defaults.heroFontWeight;

  return {
    ...defaults,
    ...custom,
    heroFontFamily: mergedHeroFont,
    heroFontWeight: mergedWeight,
  };
}

export interface SplitVipPhraseResult {
  top: string;
  hero: string;
  sub: string;
  footer: string;
  full: string;
}

export function splitVipPhraseForPoster(
  rawText: string,
  effect: VipPosterEffectId,
  mode: VipPhraseSplitMode = 'auto'
): SplitVipPhraseResult {
  const clean = (rawText || '').replace(/\s+/g, ' ').trim() || getVipSamplePhrase(effect);
  const words = clean.split(' ').filter(Boolean);

  if (words.length <= 1) {
    return {
      top: '',
      hero: clean,
      sub: '',
      footer: '',
      full: clean,
    };
  }

  if (words.length === 2) {
    if (mode === 'one_word_hero') {
      return {
        top: words[0],
        hero: words[1],
        sub: words[0],
        footer: '',
        full: clean,
      };
    }
    return {
      top: words[0],
      hero: words[1],
      sub: words[0],
      footer: words[1],
      full: clean,
    };
  }

  if (mode === 'one_word_hero') {
    const heroWord = words[words.length - 1];
    const leadWords = words.slice(0, -1).join(' ');
    return {
      top: words[0],
      hero: heroWord,
      sub: leadWords,
      footer: words.slice(1, -1).join(' ') || words[0],
      full: clean,
    };
  }

  if (mode === 'two_word_hero' && words.length >= 3) {
    const splitIdx = Math.max(1, words.length - 2);
    const lead = words.slice(0, splitIdx).join(' ');
    const heroPair = words.slice(splitIdx).join(' ');
    return {
      top: words[0],
      hero: heroPair,
      sub: lead,
      footer: words[words.length - 1],
      full: clean,
    };
  }

  if (mode === 'balanced') {
    const mid = Math.ceil(words.length / 2);
    const left = words.slice(0, mid).join(' ');
    const right = words.slice(mid).join(' ');
    const third = Math.max(1, Math.floor(words.length / 3));
    return {
      top: words.slice(0, third).join(' '),
      hero: right || clean,
      sub: left,
      footer: words[words.length - 1],
      full: clean,
    };
  }

  // Effect-specific auto splits matching each poster's built-in 3-tier / 2-tier anatomy
  const threeTier =
    effect === 'circle_crest_modern' ||
    effect === 'nature_dual_script' ||
    effect === 'cathedral_didone_crest';

  if (threeTier && words.length >= 3) {
    const lastWord = words[words.length - 1];
    const firstWord = words[0];
    const middleWords = words.slice(1, -1).join(' ');
    return {
      top: firstWord,
      hero: middleWords || lastWord,
      sub: firstWord,
      footer: lastWord,
      full: clean,
    };
  }

  if (effect === 'ribbon_brush_banner' || effect === 'script_frame_gold' || effect === 'elegant_script_diamond') {
    const lead = words.slice(0, -1).join(' ');
    const heroWord = words[words.length - 1];
    return {
      top: lead,
      hero: heroWord,
      sub: lead,
      footer: '',
      full: clean,
    };
  }

  const mid = Math.max(1, Math.floor(words.length / 2));
  const firstHalf = words.slice(0, mid).join(' ');
  const secondHalf = words.slice(mid).join(' ');
  return {
    top: firstHalf,
    hero: secondHalf,
    sub: firstHalf,
    footer: words[words.length - 1],
    full: clean,
  };
}
