import type { PlaylistItem, SlideContent, TypographyConfig } from '@/src/types';
import { DEFAULT_TYPOGRAPHY } from '@/src/utils/dynamicLyrics';

export type CustomScheduleKind = 'roster' | 'prayer' | 'announcement' | 'sermon' | 'countdown';

export const SCHEDULE_DEFAULT_TYPOGRAPHY_KEY = 'gendev_schedule_default_typography_v1';

export const DEFAULT_SCHEDULE_TYPOGRAPHY: TypographyConfig = {
  ...DEFAULT_TYPOGRAPHY,
  fontFamily: 'Plus Jakarta Sans',
  fontWeight: 700,
  maxFontSize: 84,
  minFontSize: 40,
  manualFontSize: 84,
  lockFontSize: true,
  autoFitFullScreen: false,
  textScalingMode: 'fixed',
  autoFitMode: 'fixed',
  autoFitScope: 'stanza',
  maxWidthPct: 96,
  safeAreaPaddingPct: 3.5,
  textColor: '#FFFFFF',
  titleColor: '#FEF08A',
  subtitleColor: '#F1F5F9',
  textEffect: 'none',
  textGlow: false,
  textGlowIntensity: 0,
  textShadow: true,
  textOutline: true,
  backgroundOverlayOpacity: 0.38,
  titleFontSize: null,
  subtitleFontSize: null,
  bodyFontSize: null,
  scheduleRowGapPx: null,
  scheduleHeaderGapPx: null,
  scheduleOffsetY: 0,
};

export function computeRosterLongestChars(rows: Array<{ role: string; person: string }>): number {
  if (!rows || rows.length === 0) return 4;
  const maxRoleLen = Math.max(4, ...rows.map((r) => r.role.trim().length));
  const maxPersonLen = Math.max(4, ...rows.map((r) => r.person.trim().length));
  return maxRoleLen + maxPersonLen + 3;
}

export interface IndependentScheduleFontSizes {
  titlePx: number;
  subtitlePx: number;
  bodyPx: number;
  rawTitle: number;
  rawSubtitle: number;
  rawBody: number;
  actualTitleDesignPx: number;
  actualSubtitleDesignPx: number;
  actualBodyDesignPx: number;
  titleClamped: boolean;
  subtitleClamped: boolean;
  bodyClamped: boolean;
}

/**
 * Computes completely independent display pixel sizes for Schedule slides
 * (Judul, Sub Judul, Isi / Baris Petugas) so enlarging one element NEVER
 * shrinks the other elements through a shared clamp factor.
 *
 * When `bodyFontSize` is explicitly set (Canva-style editor), it is treated
 * as the literal 1920x1080 design pixel size with no hidden row-count multiplier.
 */
export function computeIndependentScheduleFontSizes(params: {
  typography: TypographyConfig;
  designWidth: number;
  designHeight: number;
  safePadPct: number;
  bottomPadPct: number;
  textScale: number;
  titleText: string;
  subtitleText: string;
  bodyLongestChars: number;
  isRoster?: boolean;
  isHeroTitleOnly?: boolean;
  rowOrLineCount: number;
  useTwoCols?: boolean;
}): IndependentScheduleFontSizes {
  const {
    typography,
    designWidth,
    designHeight,
    safePadPct,
    bottomPadPct,
    textScale,
    titleText,
    subtitleText,
    bodyLongestChars,
    isRoster = false,
    isHeroTitleOnly = false,
    rowOrLineCount,
    useTwoCols = false,
  } = params;

  const resolvedWidthPct = Math.min(100, Math.max(40, typography.maxWidthPct ?? 96));
  const boxPadSideDesign = (typography.textBackgroundOpacity ?? 0) > 0 ? 48 : 0;
  const availDesignW = Math.max(
    180,
    designWidth * Math.max(0.5, 1 - (safePadPct * 2) / 100) * (resolvedWidthPct / 100) - boxPadSideDesign
  );
  const availDesignH = Math.max(
    180,
    designHeight * Math.max(0.45, 1 - (safePadPct + bottomPadPct) / 100) -
      ((typography.textBackgroundOpacity ?? 0) > 0 ? 48 : 0)
  );

  // Fixed, body-independent auto baselines so changing Isi never shifts Auto Judul or Auto Sub Judul
  const autoBaseTitle = isRoster
    ? rowOrLineCount <= 5
      ? 88
      : rowOrLineCount <= 8
      ? 78
      : rowOrLineCount <= 11
      ? 68
      : 60
    : isHeroTitleOnly
    ? 112
    : rowOrLineCount <= 4
    ? 84
    : rowOrLineCount <= 7
    ? 74
    : 64;

  const autoBaseSubtitle = isRoster ? 36 : isHeroTitleOnly ? 44 : 38;

  const baseBody = isRoster
    ? rowOrLineCount <= 5
      ? 68
      : rowOrLineCount <= 8
      ? 58
      : rowOrLineCount <= 11
      ? 50
      : 44
    : rowOrLineCount <= 4
    ? 64
    : rowOrLineCount <= 6
    ? 54
    : rowOrLineCount <= 8
    ? 46
    : 40;

  const userTarget = typography.manualFontSize || typography.maxFontSize || 84;
  const bodyBoost = Math.max(0.42, Math.min(2.6, userTarget / 84));

  const rawTitle =
    typeof typography.titleFontSize === 'number' && typography.titleFontSize > 0
      ? Math.min(240, Math.max(20, Math.round(typography.titleFontSize)))
      : autoBaseTitle;

  const rawSubtitle =
    typeof typography.subtitleFontSize === 'number' && typography.subtitleFontSize > 0
      ? Math.min(160, Math.max(14, Math.round(typography.subtitleFontSize)))
      : autoBaseSubtitle;

  const hasExactBody = typeof typography.bodyFontSize === 'number' && typography.bodyFontSize > 0;
  const rawBody = hasExactBody
    ? Math.min(220, Math.max(16, Math.round(typography.bodyFontSize as number)))
    : Math.min(220, Math.max(24, Math.round(baseBody * bodyBoost)));

  // Per-element width safety clamp ONLY when a single element's own longest unbreakable word
  // exceeds container width — never couples title, subtitle, and body together!
  const longestTitleWord = titleText
    ? titleText.split(/\s+/).reduce((m, w) => Math.max(m, w.length), 0)
    : 0;
  const titleWordClamp =
    longestTitleWord > 0 ? Math.min(1, availDesignW / Math.max(1, longestTitleWord * rawTitle * 0.62)) : 1;

  const longestSubtitleWord = subtitleText
    ? subtitleText.split(/\s+/).reduce((m, w) => Math.max(m, w.length), 0)
    : 0;
  const subtitleWordClamp =
    longestSubtitleWord > 0
      ? Math.min(1, availDesignW / Math.max(1, longestSubtitleWord * rawSubtitle * 0.56))
      : 1;

  const colWidthLimit = useTwoCols ? availDesignW * 0.48 : availDesignW;
  const bodyWidthClamp =
    bodyLongestChars > 0
      ? Math.min(1, colWidthLimit / Math.max(1, bodyLongestChars * rawBody * (isRoster ? 0.5 : 0.56)))
      : 1;

  // Height safety per element uses generous own-box allowance so enlarging one element never shrinks the others
  const ownMaxH = availDesignH * 0.85;
  const finalTitleDesign = rawTitle * Math.min(titleWordClamp, Math.min(1, ownMaxH / Math.max(1, rawTitle * 1.15)));
  const finalSubtitleDesign =
    rawSubtitle * Math.min(subtitleWordClamp, Math.min(1, ownMaxH / Math.max(1, rawSubtitle * 1.25)));

  // Independent vertical fit budget for roster/body rows using FIXED baseline header reserve
  // so enlarging Judul NEVER shrinks Isi, and setting bodyFontSize huge (e.g. 220px) clamps ONLY body!
  let bodyHeightClamp = 1;
  if (isRoster && rowOrLineCount > 0) {
    const visibleSlots = useTwoCols ? Math.ceil(rowOrLineCount / 2) : rowOrLineCount;
    const baseRosterGap = rowOrLineCount <= 5 ? 20 : rowOrLineCount <= 8 ? 16 : rowOrLineCount <= 11 ? 12 : 9;
    const rowGapDesign = typography.scheduleRowGapPx ?? baseRosterGap;
    const headerGapDesign = titleText || subtitleText ? typography.scheduleHeaderGapPx ?? 28 : 0;
    const titleH = titleText ? autoBaseTitle * 1.12 : 0;
    const subH = subtitleText ? autoBaseSubtitle * 1.25 + 8 : 0;
    const dividerH = (titleText || subtitleText) && typography.showTitleDivider !== false ? 16 : 0;
    const headerReserve = titleH + subH + dividerH + headerGapDesign;
    const bodyBudgetH = Math.max(120, availDesignH - headerReserve - Math.max(0, visibleSlots - 1) * rowGapDesign);
    const lineMult = Math.max(1.08, typography.lineHeight || 1.22);
    const maxBodyByHeight = bodyBudgetH / Math.max(1, visibleSlots * lineMult);
    bodyHeightClamp = Math.min(1, maxBodyByHeight / Math.max(1, rawBody));
  }

  const finalBodyDesign = rawBody * Math.min(bodyWidthClamp, bodyHeightClamp);

  return {
    rawTitle,
    rawSubtitle,
    rawBody,
    actualTitleDesignPx: Math.round(finalTitleDesign),
    actualSubtitleDesignPx: Math.round(finalSubtitleDesign),
    actualBodyDesignPx: Math.round(finalBodyDesign),
    titleClamped: Math.round(finalTitleDesign) < rawTitle - 1,
    subtitleClamped: Math.round(finalSubtitleDesign) < rawSubtitle - 1,
    bodyClamped: Math.round(finalBodyDesign) < rawBody - 1,
    titlePx: Math.max(8, Math.round(finalTitleDesign * textScale)),
    subtitlePx: Math.max(6, Math.round(finalSubtitleDesign * textScale)),
    bodyPx: Math.max(6, Math.round(finalBodyDesign * textScale)),
  };
}

export interface SmartSchedulePresetSizes {
  titleFontSize: number;
  subtitleFontSize: number;
  bodyFontSize: number;
  scheduleRowGapPx: number;
  scheduleHeaderGapPx: number;
}

/**
 * Computes balanced, readable 1920x1080 font sizes for Canva-style one-click presets
 * ('compact' | 'balanced' | 'bold' | 'autofit') taking into account exact content count
 * and longest line length so text never turns tiny or overflows the projector.
 */
export function computeSmartSchedulePresetSizes(params: {
  preset: 'compact' | 'balanced' | 'bold' | 'autofit';
  isRoster: boolean;
  isHeroTitleOnly: boolean;
  titleText: string;
  subtitleText: string;
  rowOrLineCount: number;
  bodyLongestChars: number;
  maxWidthPct?: number;
}): SmartSchedulePresetSizes {
  const {
    preset,
    isRoster,
    isHeroTitleOnly,
    titleText,
    subtitleText,
    rowOrLineCount,
    bodyLongestChars,
    maxWidthPct = 96,
  } = params;

  const availW = 1920 * 0.93 * (Math.min(100, Math.max(40, maxWidthPct)) / 100);
  const availH = 1080 * 0.91;

  const scaleFactor =
    preset === 'compact' ? 0.78 : preset === 'bold' ? 1.18 : preset === 'autofit' ? 1.0 : 1.0;

  // Estimate body capacity safely within height & width
  const count = Math.max(1, rowOrLineCount);
  const useTwoCols = isRoster && count >= 11;
  const visibleRows = useTwoCols ? Math.ceil(count / 2) : count;

  const hasTitle = titleText.trim().length > 0;
  const hasSubtitle = subtitleText.trim().length > 0;

  let baseTitle = isHeroTitleOnly ? 126 : isRoster ? 86 : 90;
  if (titleText.length > 26) baseTitle -= 14;
  if (titleText.length > 40) baseTitle -= 12;

  let baseSubtitle = isHeroTitleOnly ? 48 : 38;
  if (subtitleText.length > 44) baseSubtitle -= 6;

  // Solve ideal body size from remaining vertical budget
  const headerReserve =
    (hasTitle ? baseTitle * 1.18 : 0) +
    (hasSubtitle ? baseSubtitle * 1.35 + 10 : 0) +
    (hasTitle || hasSubtitle ? 36 : 0);
  const remainingH = Math.max(260, availH - headerReserve);
  const lineMult = isRoster ? 1.4 : 1.52;
  const heightSolvedBody = remainingH / Math.max(1, visibleRows * lineMult);

  const effectiveColsW = useTwoCols ? availW * 0.48 : availW;
  const charFactor = isRoster ? 0.5 : 0.48;
  const widthSolvedBody =
    bodyLongestChars > 0 ? effectiveColsW / Math.max(1, bodyLongestChars * charFactor) : 110;

  const optimalBody = Math.min(isHeroTitleOnly ? 80 : 120, Math.max(28, Math.min(heightSolvedBody, widthSolvedBody)));

  if (preset === 'autofit') {
    const titleFitW =
      titleText.length > 0 ? availW / Math.max(1, titleText.length * 0.58) : baseTitle;
    const fitTitle = Math.round(Math.min(180, Math.max(46, Math.min(baseTitle * 1.24, titleFitW))));
    const fitSub = Math.round(Math.min(82, Math.max(26, baseSubtitle * 1.08)));
    const fitBody = Math.round(Math.min(138, Math.max(28, optimalBody * 1.04)));
    return {
      titleFontSize: fitTitle,
      subtitleFontSize: fitSub,
      bodyFontSize: fitBody,
      scheduleRowGapPx: Math.round(Math.max(8, Math.min(26, visibleRows <= 5 ? 22 : visibleRows <= 8 ? 14 : 10))),
      scheduleHeaderGapPx: isHeroTitleOnly ? 0 : 26,
    };
  }

  return {
    titleFontSize: Math.round(Math.min(220, Math.max(36, baseTitle * scaleFactor))),
    subtitleFontSize: Math.round(Math.min(120, Math.max(20, baseSubtitle * scaleFactor))),
    bodyFontSize: Math.round(Math.min(200, Math.max(24, optimalBody * scaleFactor))),
    scheduleRowGapPx:
      preset === 'compact'
        ? Math.max(6, isRoster ? 10 : 10)
        : preset === 'bold'
        ? Math.min(34, isRoster ? 20 : 22)
        : isRoster
        ? 14
        : 16,
    scheduleHeaderGapPx: preset === 'compact' ? 16 : preset === 'bold' ? 32 : 24,
  };
}

export function isIndependentScheduleType(
  type?: PlaylistItem['type'] | null
): type is CustomScheduleKind {
  return (
    type === 'roster' ||
    type === 'prayer' ||
    type === 'announcement' ||
    type === 'sermon' ||
    type === 'countdown'
  );
}

export function loadDefaultScheduleTypography(): TypographyConfig {
  try {
    if (typeof window !== 'undefined') {
      const raw = window.localStorage.getItem(SCHEDULE_DEFAULT_TYPOGRAPHY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<TypographyConfig>;
        if (parsed && typeof parsed === 'object') {
          return {
            ...DEFAULT_SCHEDULE_TYPOGRAPHY,
            ...parsed,
            textGlow: false,
            textGlowIntensity: 0,
          };
        }
      }
    }
  } catch {
    // Ignore invalid stored schedule typography JSON
  }
  return { ...DEFAULT_SCHEDULE_TYPOGRAPHY };
}

export function saveDefaultScheduleTypography(patch: Partial<TypographyConfig>): TypographyConfig {
  const next: TypographyConfig = {
    ...DEFAULT_SCHEDULE_TYPOGRAPHY,
    ...patch,
    textGlow: false,
    textGlowIntensity: 0,
  };
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(SCHEDULE_DEFAULT_TYPOGRAPHY_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function resetDefaultScheduleTypography(): TypographyConfig {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(SCHEDULE_DEFAULT_TYPOGRAPHY_KEY);
    }
  } catch {
    // Ignore storage errors
  }
  return { ...DEFAULT_SCHEDULE_TYPOGRAPHY };
}

export interface RosterRow {
  role: string;
  person: string;
}

export interface ParsedRosterSlide {
  heading: string;
  rows: RosterRow[];
  extraLines: string[];
}

export const DEFAULT_ROSTER_TITLE = 'IBADAH RABU 02-12-2026';

export const DEFAULT_ROSTER_ROWS: RosterRow[] = [
  { role: 'PDT', person: 'D.SIMAMORA' },
  { role: 'WL', person: 'BUTAR-BUTAR' },
  { role: 'MUSIK', person: 'MARE-MARE' },
  { role: 'SINGER1', person: 'YOGI SILALAHI' },
  { role: 'SINGER2', person: 'BR.TAMPU' },
  { role: 'MULTIMEDIA', person: 'MORGAN MANALU' },
  { role: 'DOA PEMBUKA', person: 'TINDAON' },
  { role: "DOA SYAFA'AT", person: 'SILITONGA' },
];

export const DEFAULT_ROSTER_TEXT = formatRosterToText(DEFAULT_ROSTER_TITLE, DEFAULT_ROSTER_ROWS);

export const DEFAULT_PRAYER_TITLE = "DOA SYAFA'AT";
export const DEFAULT_PRAYER_TEXT = [
  "DOA SYAFA'AT",
  '1. Pertumbuhan Iman & Kesatuan Jemaat',
  '2. Jemaat yang Sakit & Membutuhkan Pemulihan',
  '3. Pekerjaan, Usaha & Pendidikan Anak-Anak Tuhan',
  '4. Bangsa, Negara & Pemerintah Indonesia',
].join('\n');

export const DEFAULT_ANNOUNCEMENT_TITLE = 'WARTA JEMAAT';
export const DEFAULT_ANNOUNCEMENT_TEXT = [
  'WARTA JEMAAT MINGGU INI',
  '• Ibadah Doa Rabu: Pukul 19.00 WIB di Ruang Utama',
  '• Ibadah Pemuda & Remaja: Sabtu Pukul 17.00 WIB',
  '• Ibadah Raya Minggu: Pukul 09.00 & 17.00 WIB',
].join('\n');

export function formatRosterToText(heading: string, rows: RosterRow[]): string {
  const cleanHeading = heading.trim();
  const formattedRows = rows
    .map((r) => ({ role: r.role.trim(), person: r.person.trim() }))
    .filter((r) => r.role || r.person)
    .map((r) => (r.role && r.person ? `${r.role}: ${r.person}` : r.role || r.person));

  return [cleanHeading, ...formattedRows].filter(Boolean).join('\n');
}

export function parseRosterContent(rawText: string, fallbackHeading = ''): ParsedRosterSlide {
  const lines = rawText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  let heading = fallbackHeading.trim();
  const rows: RosterRow[] = [];
  const extraLines: string[] = [];

  lines.forEach((line, index) => {
    const colonIdx = line.indexOf(':');
    const hasKeyValue = colonIdx > 0 && colonIdx <= 34 && line.slice(colonIdx + 1).trim().length > 0;

    if (index === 0 && !hasKeyValue) {
      heading = line;
      return;
    }

    if (hasKeyValue) {
      rows.push({
        role: line.slice(0, colonIdx).trim(),
        person: line.slice(colonIdx + 1).trim(),
      });
    } else {
      extraLines.push(line);
    }
  });

  return { heading, rows, extraLines };
}

export function looksLikeRosterSlide(slide?: SlideContent | null): boolean {
  if (!slide) return false;
  if (slide.sectionType === 'roster') return true;
  if (slide.sectionType === 'scripture') return false;
  const parsed = parseRosterContent(slide.text || '', slide.label || '');
  return parsed.rows.length >= 3;
}

export function isStructuredScheduleSlide(slide?: SlideContent | null): boolean {
  if (!slide) return false;
  if (looksLikeRosterSlide(slide)) return true;
  return (
    slide.sectionType === 'prayer' ||
    slide.sectionType === 'announcement' ||
    slide.sectionType === 'sermon' ||
    slide.sectionType === 'countdown'
  );
}

export function buildCustomScheduleSlides(
  kind: CustomScheduleKind,
  title: string,
  rawContent: string,
  idPrefix = `custom-${Date.now()}`,
  options?: { subtitle?: string }
): SlideContent[] {
  const cleaned = rawContent.replace(/\r\n/g, '\n').trim();
  const safeTitle = title.trim() || (kind === 'roster' ? DEFAULT_ROSTER_TITLE : 'Slide Ibadah');
  const safeSubtitle = options?.subtitle?.trim() || undefined;

  if (kind === 'roster') {
    // Allow optional `---` to split multiple roster slides (e.g. Ibadah Rabu + Ibadah Minggu)
    const blocks = cleaned
      ? cleaned
          .split(/\n\s*---+\s*\n/)
          .map((b) => b.trim())
          .filter(Boolean)
      : [safeTitle];

    return blocks.map((block, idx) => {
      const lines = block
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      const parsed = parseRosterContent(block, safeTitle);
      return {
        id: `${idPrefix}-roster-${idx}`,
        label: parsed.heading || safeTitle,
        sectionType: 'roster',
        slideTitle: parsed.heading || safeTitle,
        slideSubtitle: safeSubtitle,
        text: block,
        lines,
      };
    });
  }

  // Hero Title + Subtitle-only slide when body is empty or just repeats the title
  if (!cleaned || cleaned.toLowerCase() === safeTitle.toLowerCase()) {
    return [
      {
        id: `${idPrefix}-${kind}-0`,
        label: safeTitle,
        sectionType: kind,
        slideTitle: safeTitle,
        slideSubtitle: safeSubtitle,
        text: safeSubtitle ? `${safeTitle}\n${safeSubtitle}` : safeTitle,
        lines: [],
      },
    ];
  }

  // For Prayer, Announcement, Sermon, Countdown: keep lines within the same paragraph together on 1 clean slide;
  // blank line separates slides.
  const blocks = cleaned
    .split(/\n\s*\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  const sectionLabelMap: Record<Exclude<CustomScheduleKind, 'roster'>, string> = {
    prayer: 'Doa',
    announcement: 'Pengumuman',
    sermon: 'Khotbah',
    countdown: 'Countdown',
  };

  return blocks.map((block, idx) => {
    const rawLines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    let slideTitle = safeTitle;
    let bodyLines = rawLines;

    if (rawLines.length > 0 && rawLines[0].toLowerCase() === safeTitle.toLowerCase()) {
      bodyLines = rawLines.slice(1);
    } else if (blocks.length > 1 && idx > 0 && rawLines.length >= 2 && rawLines[0].length <= 64) {
      slideTitle = rawLines[0];
      bodyLines = rawLines.slice(1);
    }

    return {
      id: `${idPrefix}-${kind}-${idx}`,
      label: blocks.length > 1 ? `${slideTitle} (${idx + 1}/${blocks.length})` : slideTitle || sectionLabelMap[kind],
      sectionType: kind,
      slideTitle,
      slideSubtitle: safeSubtitle,
      text: bodyLines.length > 0 ? `${slideTitle}\n${bodyLines.join('\n')}` : slideTitle,
      lines: bodyLines,
    };
  });
}

export function getDefaultBackgroundForScheduleKind(kind: CustomScheduleKind): string {
  switch (kind) {
    case 'roster':
      return '/src/assets/images/bg_worship_light_rays_1795844114752.jpg';
    case 'prayer':
      return '/src/assets/images/bg_worship_ocean_calm_1795844116168.jpg';
    case 'sermon':
      return '/src/assets/images/bg_worship_golden_sky_1795844115592.jpg';
    default:
      return '/src/assets/images/bg_worship_abstract_waves_1795844117461.jpg';
  }
}

export function getScheduleKindBadge(type: PlaylistItem['type']): string {
  switch (type) {
    case 'roster':
      return 'Jadwal Pelayanan';
    case 'prayer':
      return 'Doa-Doa';
    case 'song':
      return 'Lagu';
    case 'bible':
      return 'Alkitab';
    case 'sermon':
      return 'Khotbah';
    case 'countdown':
      return 'Countdown';
    case 'media':
      return 'Media';
    default:
      return 'Pengumuman';
  }
}

const GENERIC_SCHEDULE_LIST_BADGES = new Set([
  'Jadwal Pelayanan',
  'Doa-Doa',
  'Pengumuman',
  'Khotbah',
  'Countdown',
  'Media',
  'Lagu',
  'Alkitab',
]);

/**
 * Resolves the editable slide subtitle when opening an existing schedule PlaylistItem.
 * Strictly reads `slide.slideSubtitle` from built slides so clearing Sub Judul NEVER
 * resurrects old service names or playlist row subtitles (e.g. "IBADAH MINGGU").
 */
export function resolveInitialScheduleSlideSubtitle(
  editingItem?: Pick<PlaylistItem, 'subtitle' | 'slides'> | null
): string {
  if (!editingItem) return '';
  const existingSlideSub = editingItem.slides
    ?.find((s) => typeof s.slideSubtitle === 'string' && s.slideSubtitle.trim().length > 0)
    ?.slideSubtitle?.trim();
  if (existingSlideSub) return existingSlideSub;

  // When slides are already built and none carry slideSubtitle, the subtitle is intentionally empty.
  if (Array.isArray(editingItem.slides) && editingItem.slides.length > 0) {
    return '';
  }

  const rawItemSub = editingItem.subtitle?.trim() || '';
  return rawItemSub && !GENERIC_SCHEDULE_LIST_BADGES.has(rawItemSub) ? rawItemSub : '';
}

/**
 * Computes the PlaylistItem.subtitle stored on save: uses explicit Sub Judul when present,
 * otherwise resets to the kind badge so cleared subtitles never remain cached in item.subtitle.
 */
export function resolveSavedScheduleItemSubtitle(
  slideSubtitle: string,
  kind: CustomScheduleKind
): string {
  const cleaned = slideSubtitle.trim();
  return cleaned || getScheduleKindBadge(kind);
}
