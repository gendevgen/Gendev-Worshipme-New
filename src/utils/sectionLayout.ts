import type {
  SectionLayoutOverride,
  SlideContent,
  SongSectionLayoutKey,
  TypographyConfig,
} from '@/src/types';

export interface SectionLayoutOption {
  id: SongSectionLayoutKey;
  label: string;
  shortLabel: string;
  desc: string;
}

export const SECTION_LAYOUT_OPTIONS: SectionLayoutOption[] = [
  { id: 'verse', label: 'Bait / Verse', shortLabel: 'Bait', desc: 'Tampilan lirik untuk bagian bait/verse lagu' },
  { id: 'chorus', label: 'Reff / Chorus', shortLabel: 'Reff', desc: 'Biasanya lebih besar & dramatis di tengah layar' },
  { id: 'pre_chorus', label: 'Pre-Chorus', shortLabel: 'Pre-Ch', desc: 'Transisi menuju bagian reff' },
  { id: 'bridge', label: 'Bridge', shortLabel: 'Bridge', desc: 'Bagian klimaks atau jembatan lagu' },
  { id: 'intro', label: 'Intro', shortLabel: 'Intro', desc: 'Awal lagu atau bait pembuka' },
  { id: 'ending', label: 'Ending / Outro', shortLabel: 'Ending', desc: 'Bagian penutup / tag akhir lagu' },
];

export const SECTION_LAYOUT_KEY_SET = new Set<string>(
  SECTION_LAYOUT_OPTIONS.map((o) => o.id)
);

/**
 * Detects a song section layout key from slide label / section metadata.
 * Supports both Indonesian and English worship song labels safely.
 */
export function detectSlideSectionKey(slide?: SlideContent | null): SongSectionLayoutKey | null {
  if (!slide) return null;
  if (slide.sectionType === 'scripture' || slide.sectionType === 'announcement' || slide.sectionType === 'sermon') {
    return null;
  }
  const label = (slide.label || '').toLowerCase().trim();
  if (!label) return null;

  if (/\b(pre[\s-]*chorus|pre[\s-]*reff|sebelum\s+reff)\b/.test(label)) return 'pre_chorus';
  if (/\b(reff|refrain|chorus|korus)\b/.test(label)) return 'chorus';
  if (/\b(bridge|jembatan|klimaks)\b/.test(label)) return 'bridge';
  if (/\b(intro|pembuka|awal)\b/.test(label)) return 'intro';
  if (/\b(ending|outro|coda|tag|penutup|akhir)\b/.test(label)) return 'ending';
  if (/\b(verse|bait|stanza)\b/.test(label)) return 'verse';
  if (slide.sectionType === 'verse') return 'verse';
  if (slide.sectionType === 'chorus') return 'chorus';
  if (slide.sectionType === 'bridge') return 'bridge';
  return null;
}

/**
 * Resolves the effective TypographyConfig for a specific slide by merging
 * any matching sectionLayouts override onto a shallow clone of baseTypography.
 * Returns baseTypography unchanged when no override applies (zero allocation).
 */
export function resolveEffectiveTypographyForSlide(
  baseTypography: TypographyConfig,
  slide?: SlideContent | null
): TypographyConfig {
  const sectionMap = baseTypography.sectionLayouts;
  if (!sectionMap || typeof sectionMap !== 'object') return baseTypography;

  const sectionKey = detectSlideSectionKey(slide);
  if (!sectionKey) return baseTypography;

  const ov = sectionMap[sectionKey];
  if (!ov || typeof ov !== 'object') return baseTypography;

  const scalePct =
    typeof ov.fontScalePct === 'number' && Number.isFinite(ov.fontScalePct)
      ? Math.min(160, Math.max(50, ov.fontScalePct))
      : 100;
  const scaleFactor = scalePct / 100;

  const next: TypographyConfig = { ...baseTypography };

  if (ov.textAlign === 'left' || ov.textAlign === 'center' || ov.textAlign === 'right') {
    next.textAlign = ov.textAlign;
  }
  if (ov.verticalAlign === 'top' || ov.verticalAlign === 'middle' || ov.verticalAlign === 'bottom') {
    next.verticalAlign = ov.verticalAlign;
  }
  if (typeof ov.offsetX === 'number' && Number.isFinite(ov.offsetX)) {
    next.offsetX = Math.min(30, Math.max(-30, ov.offsetX));
  }
  if (typeof ov.offsetY === 'number' && Number.isFinite(ov.offsetY)) {
    next.offsetY = Math.min(30, Math.max(-30, ov.offsetY));
  }
  if (typeof ov.maxWidthPct === 'number' && Number.isFinite(ov.maxWidthPct)) {
    next.maxWidthPct = Math.min(100, Math.max(30, ov.maxWidthPct));
  }
  if (typeof ov.safeAreaPaddingPct === 'number' && Number.isFinite(ov.safeAreaPaddingPct)) {
    next.safeAreaPaddingPct = Math.min(20, Math.max(2, ov.safeAreaPaddingPct));
  }
  if (typeof ov.lineSpacingPx === 'number' && Number.isFinite(ov.lineSpacingPx)) {
    next.lineSpacingPx = Math.min(80, Math.max(0, ov.lineSpacingPx));
  }
  if (typeof ov.vipOffsetY === 'number' && Number.isFinite(ov.vipOffsetY)) {
    next.vipOffsetY = Math.min(400, Math.max(-400, ov.vipOffsetY));
  }
  if (typeof ov.vipLine1Scale === 'number' && Number.isFinite(ov.vipLine1Scale)) {
    next.vipLine1Scale = Math.min(3.5, Math.max(0.4, ov.vipLine1Scale));
  }
  if (typeof ov.vipLine2Scale === 'number' && Number.isFinite(ov.vipLine2Scale)) {
    next.vipLine2Scale = Math.min(3.5, Math.max(0.4, ov.vipLine2Scale));
  }

  if (scaleFactor !== 1) {
    if (typeof baseTypography.maxFontSize === 'number' && Number.isFinite(baseTypography.maxFontSize)) {
      next.maxFontSize = Math.min(400, Math.max(24, Math.round(baseTypography.maxFontSize * scaleFactor)));
    }
    if (typeof baseTypography.manualFontSize === 'number' && baseTypography.manualFontSize > 0) {
      next.manualFontSize = Math.min(400, Math.max(24, Math.round(baseTypography.manualFontSize * scaleFactor)));
    }
  }

  return next;
}

/**
 * Sanitizes a raw sectionLayouts object read from imported/stored theme JSON.
 */
export function sanitizeSectionLayouts(
  raw: unknown
): Partial<Record<SongSectionLayoutKey, SectionLayoutOverride>> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Partial<Record<SongSectionLayoutKey, SectionLayoutOverride>> = {};
  let hasAny = false;

  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!SECTION_LAYOUT_KEY_SET.has(k) || !v || typeof v !== 'object' || Array.isArray(v)) {
      continue;
    }
    const src = v as Record<string, unknown>;
    const clean: SectionLayoutOverride = {};
    if (src.textAlign === 'left' || src.textAlign === 'center' || src.textAlign === 'right') {
      clean.textAlign = src.textAlign;
    }
    if (src.verticalAlign === 'top' || src.verticalAlign === 'middle' || src.verticalAlign === 'bottom') {
      clean.verticalAlign = src.verticalAlign;
    }
    const numFields: Array<[keyof SectionLayoutOverride, number, number]> = [
      ['offsetX', -30, 30],
      ['offsetY', -30, 30],
      ['maxWidthPct', 30, 100],
      ['safeAreaPaddingPct', 2, 20],
      ['fontScalePct', 50, 160],
      ['lineSpacingPx', 0, 80],
      ['vipOffsetY', -400, 400],
      ['vipLine1Scale', 0.4, 3.5],
      ['vipLine2Scale', 0.4, 3.5],
    ];
    for (const [field, min, max] of numFields) {
      const n = Number(src[field]);
      if (src[field] !== undefined && src[field] !== null && Number.isFinite(n)) {
        (clean as Record<string, number>)[field] = Math.min(max, Math.max(min, n));
      }
    }
    if (Object.keys(clean).length > 0) {
      out[k as SongSectionLayoutKey] = clean;
      hasAny = true;
    }
  }

  return hasAny ? out : undefined;
}

/**
 * Sample worship slides per song section used by the Unified Visual Editor quick-preview bar
 * so operators can preview Bait, Reff, Pre-Chorus, Bridge, Intro, and Ending layouts instantly.
 */
export const SECTION_PREVIEW_SAMPLES: Record<SongSectionLayoutKey, SlideContent> = {
  intro: {
    id: 'section-preview-intro',
    label: 'Intro',
    sectionType: 'verse',
    text: 'Smua baik\nSungguh teramat baik',
    lines: ['Smua baik', 'Sungguh teramat baik'],
  },
  verse: {
    id: 'section-preview-verse',
    label: 'Bait 1',
    sectionType: 'verse',
    text: 'Dari semula tlah Kau tetapkan\nHidupku dalam tanganMu dalam rencanaMu Tuhan',
    lines: ['Dari semula tlah Kau tetapkan', 'Hidupku dalam tanganMu dalam rencanaMu Tuhan'],
  },
  pre_chorus: {
    id: 'section-preview-pre-chorus',
    label: 'Pre-Chorus',
    sectionType: 'pre-chorus',
    text: 'Rencana indah tlah Kau siapkan\nBagi masa depanku yang penuh harapan',
    lines: ['Rencana indah tlah Kau siapkan', 'Bagi masa depanku yang penuh harapan'],
  },
  chorus: {
    id: 'section-preview-chorus',
    label: 'Reff / Chorus',
    sectionType: 'chorus',
    text: 'Smua baik.. Smua baik..\nSegala yang tlah Kau perbuat di dalam hidupku',
    lines: ['Smua baik.. Smua baik..', 'Segala yang tlah Kau perbuat di dalam hidupku'],
  },
  bridge: {
    id: 'section-preview-bridge',
    label: 'Bridge',
    sectionType: 'bridge',
    text: 'Smua baik... sungguh teramat baik\nKau jadikan hidupku berarti',
    lines: ['Smua baik... sungguh teramat baik', 'Kau jadikan hidupku berarti'],
  },
  ending: {
    id: 'section-preview-ending',
    label: 'Ending / Outro',
    sectionType: 'outro',
    text: 'Kau jadikan hidupku berarti\nSungguh teramat baik',
    lines: ['Kau jadikan hidupku berarti', 'Sungguh teramat baik'],
  },
};

/**
 * Returns true when navigating between two slides crosses into a different song section
 * (e.g. Bait 1 -> Reff, or Reff -> Bridge), enabling smooth section-aware transitions.
 */
export function detectSectionChanged(
  prevSlide?: SlideContent | null,
  nextSlide?: SlideContent | null
): boolean {
  if (!prevSlide || !nextSlide) return false;
  if (prevSlide.id === nextSlide.id) return false;
  const prevKey = detectSlideSectionKey(prevSlide);
  const nextKey = detectSlideSectionKey(nextSlide);
  if (!prevKey || !nextKey) return false;
  return prevKey !== nextKey;
}

