import type {
  AutoFitMode,
  LyricLayoutZoneConfig,
  LyricsDisplayMode,
  MotionEngineConfig,
  Song,
  TypographyConfig,
  WorshipTheme,
} from '@/src/types';
import { DEFAULT_TYPOGRAPHY } from '@/src/utils/dynamicLyrics';
import { BUILT_IN_WORSHIP_THEMES } from '@/src/utils/worshipThemes';
import { isVipFourTheme, VIP_FOUR_BUILT_IN_THEMES } from '@/src/utils/vipFourThemes';

/**
 * Exact catalog of known WorshipTheme keys from src/types/index.ts.
 * Any additional keys present on legacy/custom themes are preserved intact
 * and exposed in Advanced Properties rather than dropped.
 */
export const KNOWN_THEME_KEYS = new Set<string>([
  'id',
  'name',
  'description',
  'isBuiltIn',
  'isVip',
  'backgroundType',
  'motionPreset',
  'motionConfig',
  'customMotionPalette',
  'backgroundUrl',
  'backgroundColor',
  'backgroundPosition',
  'backgroundSize',
  'typography',
  'createdByEmail',
  'createdAt',
  'updatedAt',
]);

/**
 * Exact catalog of known TypographyConfig keys from src/types/index.ts.
 */
export const KNOWN_TYPOGRAPHY_KEYS = new Set<string>([
  'fontFamily',
  'fontWeight',
  'maxFontSize',
  'minFontSize',
  'manualFontSize',
  'lockFontSize',
  'autoFitFullScreen',
  'textScalingMode',
  'lineHeight',
  'maxWidthPct',
  'autoFitScope',
  'titleFontSize',
  'subtitleFontSize',
  'bodyFontSize',
  'titleFontFamily',
  'subtitleFontFamily',
  'titleFontWeight',
  'subtitleFontWeight',
  'scheduleRowGapPx',
  'scheduleHeaderGapPx',
  'scheduleRoleColor',
  'scheduleOffsetY',
  'titleColor',
  'subtitleColor',
  'titleUppercase',
  'showTitleDivider',
  'textColor',
  'accentColor',
  'textAlign',
  'verticalAlign',
  'textShadow',
  'textOutline',
  'outlineColor',
  'textBackgroundOpacity',
  'backgroundOverlayOpacity',
  'safeAreaPaddingPct',
  'displayMode',
  'longTextPolicy',
  'uppercaseLyrics',
  'transition',
  'transitionDurationMs',
  'textAnimation',
  'textExitAnimation',
  'textAnimationSpeedMs',
  'textAnimationDelayMs',
  'textAnimationEasing',
  'textAnimationStaggerMs',
  'textAnimationDistancePx',
  'textAnimationBlurPx',
  'textAnimationScale',
  'textAnimationIntensity',
  'motionLyricStyle',
  'textEffect',
  'letterSpacingEm',
  'typographyStyleId',
  'autoFitMode',
  'progressiveStyle',
  'textGlow',
  'textGlowColor',
  'textGlowIntensity',
  'textOpacity',
  'textTransform',
  'lineSpacingPx',
  'maxLines',
  'offsetX',
  'offsetY',
  'vipLine1Scale',
  'vipLine2Scale',
  'vipSecondaryColor',
  'vipBandColor',
  'vipOffsetY',
  'vipLine1OffsetX',
  'vipLine1OffsetY',
  'vipLine2OffsetX',
  'vipLine2OffsetY',
  'vipLine1WidthPct',
  'vipLine2WidthPct',
  'vipLine1RotateDeg',
  'vipLine2RotateDeg',
  'vipHideLine1',
  'vipHideLine2',
  'opticalFitEnabled',
  'autoSafeGuard',
  'layoutPresetId',
  'customLayoutZones',
  'sectionLayouts',
  'sectionTransition',
  'backgroundPosition',
  'backgroundSize',
  'performanceMode',
  'designResolutionOverride',
]);

export type SmartTypographyModeId =
  | 'manual'
  | 'smart_auto'
  | 'fixed'
  | 'adaptive_slide'
  | 'fit_width'
  | 'fit_height'
  | 'fit_screen'
  | 'fit_stanza';

export const SMART_TYPOGRAPHY_MODES: Array<{
  id: SmartTypographyModeId;
  label: string;
  desc: string;
}> = [
  { id: 'manual', label: 'Manual (Bebas)', desc: 'Tarik sudut & sisi kiri/kanan bebas tanpa auto-shrink — ukuran mengikuti tarikan operator' },
  { id: 'smart_auto', label: 'Smart Auto', desc: 'Menyeimbangkan ukuran optimal per bait agar stabil & tidak keluar margin' },
  { id: 'fixed', label: 'Fixed Size', desc: 'Ukuran font terkunci tepat sesuai angka px yang ditentukan operator' },
  { id: 'adaptive_slide', label: 'Adaptive Per Slide', desc: 'Lirik pendek besar, lirik panjang otomatis menyesuaikan batas min/max' },
  { id: 'fit_width', label: 'Fit Width', desc: 'Memaksimalkan lebar teks terhadap area aman horizontal layar' },
  { id: 'fit_height', label: 'Fit Height', desc: 'Memaksimalkan tinggi blok teks terhadap area aman vertikal layar' },
  { id: 'fit_screen', label: 'Fit Screen', desc: 'Otomatis mengisi layar proyektor sebesar mungkin secara proporsional' },
  { id: 'fit_stanza', label: 'Fit Per Stanza', desc: 'Menyeragamkan ukuran font di seluruh slide dalam satu bait/lagu' },
];

export interface UnifiedLayoutPreset {
  id: string;
  name: string;
  desc: string;
  modes: LyricsDisplayMode[];
  /** Only modifies layout geometry & display mode — never overwrites theme colors, fonts, or background. */
  patch: Partial<TypographyConfig>;
  zone: LyricLayoutZoneConfig;
}

export const UNIFIED_LAYOUT_PRESETS: UnifiedLayoutPreset[] = [
  {
    id: 'center_hero',
    name: 'Tengah Klasik',
    desc: 'Fokus tengah seimbang dengan margin aman penuh untuk ibadah umum.',
    modes: ['single_line', 'double_line', 'paragraph', 'progressive', 'two_words_progressive'],
    patch: {
      textAlign: 'center',
      verticalAlign: 'middle',
      offsetX: 0,
      offsetY: 0,
      maxWidthPct: 92,
      safeAreaPaddingPct: 6,
      lineSpacingPx: 0,
    },
    zone: { id: 'primary', name: 'Tengah Klasik', xPct: 0, yPct: 0, widthPct: 92, textAlign: 'center', verticalAlign: 'middle', gapPct: 0, secondaryOffsetYPct: 0, visible: true, locked: false, zIndex: 2 },
  },
  {
    id: 'lower_third',
    name: 'Lower Third',
    desc: 'Area bawah bersih untuk siaran live, kamera panggung, atau latar sinematik.',
    modes: ['single_line', 'double_line', 'progressive', 'two_words_progressive'],
    patch: {
      textAlign: 'center',
      verticalAlign: 'bottom',
      offsetX: 0,
      offsetY: -2,
      maxWidthPct: 88,
      safeAreaPaddingPct: 6,
      textBackgroundOpacity: 0.45,
      lineSpacingPx: 4,
    },
    zone: { id: 'primary', name: 'Lower Third', xPct: 0, yPct: -2, widthPct: 88, textAlign: 'center', verticalAlign: 'bottom', gapPct: 1, secondaryOffsetYPct: 0, visible: true, locked: false, zIndex: 2 },
  },
  {
    id: 'upper_sanctuary',
    name: 'Atas Bersih',
    desc: 'Menempatkan lirik di sepertiga atas agar siluet panggung/jemaat di bawah terlihat.',
    modes: ['single_line', 'double_line', 'paragraph', 'progressive'],
    patch: {
      textAlign: 'center',
      verticalAlign: 'top',
      offsetX: 0,
      offsetY: 2,
      maxWidthPct: 90,
      safeAreaPaddingPct: 6,
      lineSpacingPx: 4,
    },
    zone: { id: 'primary', name: 'Atas Bersih', xPct: 0, yPct: 2, widthPct: 90, textAlign: 'center', verticalAlign: 'top', gapPct: 1, secondaryOffsetYPct: 0, visible: true, locked: false, zIndex: 2 },
  },
  {
    id: 'editorial_left',
    name: 'Editorial Kiri',
    desc: 'Rata kiri bergaya modern di sisi kiri layar dengan ruang visual di kanan.',
    modes: ['single_line', 'double_line', 'paragraph', 'progressive'],
    patch: {
      textAlign: 'left',
      verticalAlign: 'middle',
      offsetX: 0,
      offsetY: 0,
      maxWidthPct: 72,
      safeAreaPaddingPct: 7,
      lineSpacingPx: 8,
    },
    zone: { id: 'primary', name: 'Editorial Kiri', xPct: 0, yPct: 0, widthPct: 72, textAlign: 'left', verticalAlign: 'middle', gapPct: 2, secondaryOffsetYPct: 0, visible: true, locked: false, zIndex: 2 },
  },
  {
    id: 'split_two_verses',
    name: 'Dua Bait Seimbang',
    desc: 'Jarak antar baris & bait lebih lega sehingga 2 baris/bait mudah dibaca dari jauh.',
    modes: ['double_line', 'paragraph', 'progressive', 'two_words_progressive'],
    patch: {
      textAlign: 'center',
      verticalAlign: 'middle',
      offsetX: 0,
      offsetY: 0,
      maxWidthPct: 90,
      safeAreaPaddingPct: 6,
      lineSpacingPx: 22,
    },
    zone: { id: 'primary', name: 'Dua Bait Seimbang', xPct: 0, yPct: 0, widthPct: 90, textAlign: 'center', verticalAlign: 'middle', gapPct: 4, secondaryOffsetYPct: 2, visible: true, locked: false, zIndex: 2 },
  },
  {
    id: 'wide_projection',
    name: 'Proyeksi Lebar',
    desc: 'Memaksimalkan lebar horizontal untuk layar lebar gereja & LED wall.',
    modes: ['single_line', 'double_line', 'paragraph', 'progressive', 'two_words_progressive'],
    patch: {
      textAlign: 'center',
      verticalAlign: 'middle',
      offsetX: 0,
      offsetY: 0,
      maxWidthPct: 98,
      safeAreaPaddingPct: 4,
      lineSpacingPx: 4,
    },
    zone: { id: 'primary', name: 'Proyeksi Lebar', xPct: 0, yPct: 0, widthPct: 98, textAlign: 'center', verticalAlign: 'middle', gapPct: 1, secondaryOffsetYPct: 0, visible: true, locked: false, zIndex: 2 },
  },
  {
    id: 'editorial_right',
    name: 'Editorial Kanan',
    desc: 'Tata letak rata kanan untuk gambar latar dengan objek utama di sisi kiri.',
    modes: ['single_line', 'double_line', 'paragraph', 'progressive'],
    patch: {
      textAlign: 'right',
      verticalAlign: 'middle',
      offsetX: 0,
      offsetY: 0,
      maxWidthPct: 72,
      safeAreaPaddingPct: 7,
      lineSpacingPx: 8,
    },
    zone: { id: 'primary', name: 'Editorial Kanan', xPct: 0, yPct: 0, widthPct: 72, textAlign: 'right', verticalAlign: 'middle', gapPct: 2, secondaryOffsetYPct: 0, visible: true, locked: false, zIndex: 2 },
  },
];

export const LYRICS_MODE_OPTIONS: Array<{
  id: LyricsDisplayMode;
  label: string;
  shortLabel: string;
  desc: string;
}> = [
  { id: 'single_line', label: 'Satu Bait / Baris', shortLabel: '1 Baris', desc: 'Satu baris fokus utama berukuran besar & konsisten.' },
  { id: 'double_line', label: 'Dua Bait / Baris', shortLabel: '2 Baris', desc: 'Dua baris serentak dengan ukuran seimbang.' },
  { id: 'paragraph', label: 'Paragraf (4 Baris)', shortLabel: 'Paragraf', desc: 'Satu blok lirik penuh hingga 4 baris.' },
  { id: 'progressive', label: 'Progresif', shortLabel: 'Progresif', desc: 'Baris aktif stabil, baris berikutnya tampil bertahap.' },
  { id: 'two_words_progressive', label: 'Progresif 2 (Per Kata)', shortLabel: 'Progresif 2', desc: 'Dua kata per baris dengan preview lanjutan di bawah.' },
];

export function deepClone<T>(value: T): T {
  try {
    return JSON.parse(JSON.stringify(value)) as T;
  } catch {
    return value;
  }
}

/**
 * Extracts any unknown/legacy/custom properties on a WorshipTheme object
 * so they remain visible and editable inside Advanced Properties without data loss.
 */
export function getUnknownThemeProperties(theme: Record<string, unknown> | null | undefined): Record<string, unknown> {
  if (!theme || typeof theme !== 'object') return {};
  const extra: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(theme)) {
    if (!KNOWN_THEME_KEYS.has(k)) {
      extra[k] = v;
    }
  }
  return extra;
}

/**
 * Extracts any unknown/legacy/custom properties on a TypographyConfig object.
 */
export function getUnknownTypographyProperties(
  typography: Record<string, unknown> | null | undefined
): Record<string, unknown> {
  if (!typography || typeof typography !== 'object') return {};
  const extra: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(typography)) {
    if (!KNOWN_TYPOGRAPHY_KEYS.has(k)) {
      extra[k] = v;
    }
  }
  return extra;
}

/**
 * Safely reads an existing WorshipTheme (standard, VIP 1–16, custom, or legacy JSON)
 * into a non-mutated draft compatible with the Unified Visual Editor.
 */
export function readThemeForUnifiedEditor(source?: WorshipTheme | null): WorshipTheme {
  if (!source) {
    const now = new Date().toISOString();
    return {
      id: `theme-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: 'Tema Baru',
      description: 'Tema worship modern siap proyektor',
      isBuiltIn: false,
      backgroundType: 'motion',
      motionPreset: 'prism_immersive',
      typography: {
        ...DEFAULT_TYPOGRAPHY,
        maxFontSize: 96,
        manualFontSize: 96,
        minFontSize: 36,
        maxWidthPct: 92,
        lineHeight: 1.15,
        autoFitMode: 'fit_stanza',
        textScalingMode: 'consistent',
        displayMode: 'single_line',
        progressiveStyle: 'top_to_bottom',
        textAnimation: 'mask_reveal',
        textExitAnimation: 'fade_out',
        textAnimationSpeedMs: 560,
      },
      createdAt: now,
      updatedAt: now,
    };
  }

  const cloned = deepClone(source);
  const mergedTypography: TypographyConfig = {
    ...DEFAULT_TYPOGRAPHY,
    ...(cloned.typography || {}),
  };

  return {
    ...cloned,
    isVip: Boolean(cloned.isVip) || isVipFourTheme(cloned),
    typography: mergedTypography,
  };
}

/**
 * Builds a 100% Theme-Engine-compatible WorshipTheme payload for saving,
 * explicitly preserving every original & unknown legacy property.
 */
export function buildCompatibleThemePayload(
  draft: WorshipTheme,
  options?: {
    asNewCopy?: boolean;
    customName?: string;
    motionConfigOverride?: MotionEngineConfig | null;
    preserveOriginalUnknown?: WorshipTheme | null;
  }
): WorshipTheme {
  const now = new Date().toISOString();
  const asNewCopy = Boolean(options?.asNewCopy);
  const baseUnknown = options?.preserveOriginalUnknown
    ? getUnknownThemeProperties(options.preserveOriginalUnknown as unknown as Record<string, unknown>)
    : {};
  const draftUnknown = getUnknownThemeProperties(draft as unknown as Record<string, unknown>);
  const baseTypUnknown = options?.preserveOriginalUnknown?.typography
    ? getUnknownTypographyProperties(
        options.preserveOriginalUnknown.typography as unknown as Record<string, unknown>
      )
    : {};
  const draftTypUnknown = getUnknownTypographyProperties(
    draft.typography as unknown as Record<string, unknown>
  );

  const id = !asNewCopy && draft.id
    ? draft.id
    : `theme-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const resolvedName =
    options?.customName?.trim() ||
    (asNewCopy ? `${draft.name.trim() || 'Tema Baru'} (Salinan)` : draft.name.trim() || 'Tema Kustom');

  const resolvedMotionConfig =
    draft.backgroundType === 'motion'
      ? options?.motionConfigOverride
        ? { ...options.motionConfigOverride }
        : draft.motionConfig
        ? { ...draft.motionConfig }
        : undefined
      : undefined;

  const isVip = Boolean(draft.isVip) || isVipFourTheme(draft);

  return {
    ...baseUnknown,
    ...draftUnknown,
    id,
    name: resolvedName,
    description: draft.description?.trim() || 'Tema Worship Gendev',
    isBuiltIn: !asNewCopy ? Boolean(draft.isBuiltIn) : false,
    ...(isVip ? { isVip: true } : {}),
    backgroundType: draft.backgroundType,
    motionPreset: draft.backgroundType === 'motion' ? draft.motionPreset : undefined,
    motionConfig: resolvedMotionConfig,
    customMotionPalette: draft.backgroundType === 'motion' ? draft.customMotionPalette : undefined,
    backgroundUrl:
      draft.backgroundType === 'image' || draft.backgroundType === 'video' ? draft.backgroundUrl : undefined,
    backgroundColor: draft.backgroundColor,
    backgroundPosition: draft.backgroundPosition || draft.typography.backgroundPosition,
    backgroundSize: draft.backgroundSize || draft.typography.backgroundSize,
    typography: {
      ...baseTypUnknown,
      ...draftTypUnknown,
      ...draft.typography,
      uppercaseLyrics:
        draft.typography.textTransform !== undefined
          ? draft.typography.textTransform === 'uppercase'
          : Boolean(draft.typography.uppercaseLyrics),
    },
    createdByEmail: draft.createdByEmail,
    createdAt: !asNewCopy && draft.createdAt ? draft.createdAt : now,
    updatedAt: now,
  };
}

/**
 * Finds the pristine built-in default for a theme ID (checks both standard 63 and VIP 16 themes).
 */
export function findBuiltInDefaultTheme(themeId?: string | null): WorshipTheme | null {
  if (!themeId) return null;
  const vip = VIP_FOUR_BUILT_IN_THEMES.find((t) => t.id === themeId);
  if (vip) return readThemeForUnifiedEditor(vip);
  const std = BUILT_IN_WORSHIP_THEMES.find((t) => t.id === themeId);
  if (std) return readThemeForUnifiedEditor(std);
  return null;
}

/**
 * Separates LAYOUT from THEME: applies a Layout Preset strictly to layout/positioning
 * fields without modifying colors, fonts, background, or theme visual identity.
 */
export function applyLayoutPresetToTypography(
  typography: TypographyConfig,
  presetId: string,
  targetMode?: LyricsDisplayMode
): TypographyConfig {
  const preset = UNIFIED_LAYOUT_PRESETS.find((p) => p.id === presetId);
  if (!preset) return typography;
  const mode = targetMode || typography.displayMode || 'double_line';
  const nextZones: Partial<Record<LyricsDisplayMode, LyricLayoutZoneConfig>> = {
    ...(typography.customLayoutZones || {}),
    [mode]: {
      ...(typography.customLayoutZones?.[mode] || {}),
      ...preset.zone,
    },
  };
  return {
    ...typography,
    ...preset.patch,
    layoutPresetId: preset.id,
    customLayoutZones: nextZones,
  };
}

/**
 * Keys on TypographyConfig that represent layout/positioning/sizing geometry
 * rather than visual theme identity (colors, fonts, effects, shadows, animations).
 */
export const THEME_LAYOUT_PRESERVE_KEYS = [
  'displayMode',
  'longTextPolicy',
  'textAlign',
  'verticalAlign',
  'offsetX',
  'offsetY',
  'maxWidthPct',
  'safeAreaPaddingPct',
  'lineHeight',
  'lineSpacingPx',
  'layoutPresetId',
  'customLayoutZones',
  'sectionLayouts',
  'sectionTransition',
  'autoFitMode',
  'textScalingMode',
  'autoFitFullScreen',
  'autoFitScope',
  'lockFontSize',
  'manualFontSize',
  'maxFontSize',
  'minFontSize',
  'opticalFitEnabled',
  'autoSafeGuard',
  'vipLine1Scale',
  'vipLine2Scale',
  'vipOffsetY',
  'vipLine1OffsetX',
  'vipLine1OffsetY',
  'vipLine2OffsetX',
  'vipLine2OffsetY',
  'vipLine1WidthPct',
  'vipLine2WidthPct',
  'vipLine1RotateDeg',
  'vipLine2RotateDeg',
  'vipHideLine1',
  'vipHideLine2',
] as const satisfies ReadonlyArray<keyof TypographyConfig>;

/**
 * Applies a theme's visual identity (background, colors, font family, effects, animations)
 * onto the current editor theme WITHOUT overwriting operator-customized layout geometry,
 * positioning, widths, section overrides, or display mode.
 */
export function mergeThemeStyleKeepingLayout(
  currentTheme: WorshipTheme,
  nextStyleTheme: WorshipTheme
): WorshipTheme {
  const preservedLayout: Partial<TypographyConfig> = {};
  for (const key of THEME_LAYOUT_PRESERVE_KEYS) {
    const val = currentTheme.typography[key];
    if (val !== undefined) {
      (preservedLayout as Record<string, unknown>)[key] =
        val && typeof val === 'object' ? deepClone(val) : val;
    }
  }
  return {
    ...nextStyleTheme,
    // Keep the operator's theme identity name/id if editing an existing theme,
    // only replacing visual style & background assets.
    id: currentTheme.id,
    name: currentTheme.name,
    isBuiltIn: currentTheme.isBuiltIn,
    typography: {
      ...nextStyleTheme.typography,
      ...preservedLayout,
    },
  };
}

/**
 * Detects the active Smart Typography Mode from actual Theme Engine fields.
 */
export function resolveSmartTypographyMode(typography: TypographyConfig): SmartTypographyModeId {
  if (typography.autoFitMode === 'fixed' || typography.lockFontSize) return 'fixed';
  if (typography.autoFitMode === 'manual') {
    if (typography.textScalingMode === 'fill' && typography.autoFitScope === 'slide') return 'adaptive_slide';
    return 'manual';
  }
  if (typography.autoFitMode === 'fit_width') return 'fit_width';
  if (typography.autoFitMode === 'fit_height') return 'fit_height';
  if (typography.autoFitMode === 'fit_screen' || typography.autoFitFullScreen) return 'fit_screen';
  if (typography.autoFitScope === 'slide' && typography.textScalingMode === 'fill') return 'adaptive_slide';
  if (typography.autoFitMode === 'fit_stanza' && typography.textScalingMode === 'consistent') return 'smart_auto';
  if (typography.autoFitMode === 'fit_stanza') return 'fit_stanza';
  if (typography.textScalingMode === 'fill') return 'adaptive_slide';
  return 'smart_auto';
}

/**
 * Applies a Smart Typography Mode cleanly onto existing Theme Engine properties.
 */
export function mapSmartTypographyModePatch(
  mode: SmartTypographyModeId,
  currentFontSize: number
): Partial<TypographyConfig> {
  const size = Math.min(400, Math.max(24, Math.round(currentFontSize || 96)));
  switch (mode) {
    case 'manual':
      return {
        autoFitMode: 'manual' as AutoFitMode,
        textScalingMode: 'fixed',
        autoFitFullScreen: false,
        lockFontSize: false,
        manualFontSize: size,
        maxFontSize: size,
      };
    case 'fixed':
      return {
        autoFitMode: 'fixed' as AutoFitMode,
        textScalingMode: 'fixed',
        autoFitFullScreen: false,
        lockFontSize: true,
        manualFontSize: size,
        maxFontSize: size,
      };
    case 'adaptive_slide':
      return {
        autoFitMode: 'manual' as AutoFitMode,
        textScalingMode: 'fill',
        autoFitScope: 'slide',
        autoFitFullScreen: false,
        lockFontSize: false,
        manualFontSize: null,
        maxFontSize: Math.max(size, 128),
      };
    case 'fit_width':
      return {
        autoFitMode: 'fit_width' as AutoFitMode,
        textScalingMode: 'fill',
        autoFitFullScreen: false,
        lockFontSize: false,
        manualFontSize: null,
        maxFontSize: Math.max(size, 180),
      };
    case 'fit_height':
      return {
        autoFitMode: 'fit_height' as AutoFitMode,
        textScalingMode: 'fill',
        autoFitFullScreen: false,
        lockFontSize: false,
        manualFontSize: null,
        maxFontSize: Math.max(size, 180),
      };
    case 'fit_screen':
      return {
        autoFitMode: 'fit_screen' as AutoFitMode,
        textScalingMode: 'fill',
        autoFitFullScreen: true,
        lockFontSize: false,
        manualFontSize: null,
        maxFontSize: Math.max(size, 220),
      };
    case 'fit_stanza':
      return {
        autoFitMode: 'fit_stanza' as AutoFitMode,
        textScalingMode: 'consistent',
        autoFitScope: 'stanza',
        autoFitFullScreen: false,
        lockFontSize: false,
        manualFontSize: size,
        maxFontSize: size,
      };
    case 'smart_auto':
    default:
      return {
        autoFitMode: 'fit_stanza' as AutoFitMode,
        textScalingMode: 'consistent',
        autoFitScope: 'song',
        autoFitFullScreen: false,
        lockFontSize: false,
        manualFontSize: null,
        maxFontSize: Math.max(size, 108),
      };
  }
}

/**
 * Smart snapping helper for drag & drop alignment guides.
 * Works purely in relative canvas percentage coordinates.
 */
export function snapRelativeCoordinate(
  value: number,
  targets: number[] = [0, -10, 10, -16, 16],
  threshold = 1.6
): { snapped: number; guide: number | null } {
  for (const target of targets) {
    if (Math.abs(value - target) <= threshold) {
      return { snapped: target, guide: target };
    }
  }
  return { snapped: Math.round(value * 2) / 2, guide: null };
}

/**
 * Pure Undo/Redo history state helpers.
 */
export interface HistoryStack<T> {
  past: T[];
  present: T;
  future: T[];
}

export function createHistoryStack<T>(initial: T): HistoryStack<T> {
  return { past: [], present: deepClone(initial), future: [] };
}

export function pushHistoryState<T>(
  stack: HistoryStack<T>,
  next: T,
  maxEntries = 40
): HistoryStack<T> {
  const prevSerialized = JSON.stringify(stack.present);
  const nextSerialized = JSON.stringify(next);
  if (prevSerialized === nextSerialized) return stack;
  return {
    past: [...stack.past.slice(-(maxEntries - 1)), deepClone(stack.present)],
    present: deepClone(next),
    future: [],
  };
}

export function undoHistoryState<T>(stack: HistoryStack<T>): HistoryStack<T> {
  if (stack.past.length === 0) return stack;
  const previous = stack.past[stack.past.length - 1];
  return {
    past: stack.past.slice(0, -1),
    present: deepClone(previous),
    future: [deepClone(stack.present), ...stack.future.slice(0, 39)],
  };
}

export function redoHistoryState<T>(stack: HistoryStack<T>): HistoryStack<T> {
  if (stack.future.length === 0) return stack;
  const next = stack.future[0];
  return {
    past: [...stack.past, deepClone(stack.present)],
    present: deepClone(next),
    future: stack.future.slice(1),
  };
}

/**
 * Creates a safe editable song draft preserving original song snapshot for restore/cancel.
 */
export function readSongForUnifiedEditor(song?: Song | null): Song | null {
  if (!song) return null;
  return deepClone(song);
}
