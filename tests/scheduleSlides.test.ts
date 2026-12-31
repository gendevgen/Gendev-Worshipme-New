import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SCHEDULE_TYPOGRAPHY,
  buildCustomScheduleSlides,
  computeIndependentScheduleFontSizes,
  computeRosterLongestChars,
  computeSmartSchedulePresetSizes,
  isIndependentScheduleType,
  loadDefaultScheduleTypography,
  resetDefaultScheduleTypography,
  resolveInitialScheduleSlideSubtitle,
  resolveSavedScheduleItemSubtitle,
  saveDefaultScheduleTypography,
} from '@/src/utils/scheduleSlides';
import { normalizeStableTypography } from '@/src/stores/useWorshipStore';
import { DEFAULT_TYPOGRAPHY } from '@/src/utils/dynamicLyrics';
import { buildPushPreviewStylePatch } from '@/src/utils/safeLiveGuard';
import type { AppSettings, LiveState, PlaylistItem, PreviewState } from '@/src/types';
import { DEFAULT_SETTINGS } from '@/server/db';

describe('buildCustomScheduleSlides & schedule sizing', () => {
  it('separates slideTitle, slideSubtitle, and body points without duplicating title', () => {
    const slides = buildCustomScheduleSlides(
      'sermon',
      'POIN KHOTBAH',
      'POIN KHOTBAH\n1. Kasih Tuhan Kekal\n2. Tetap Setia',
      'test-sermon',
      { subtitle: 'Yohanes 3:16' }
    );

    expect(slides).toHaveLength(1);
    expect(slides[0].slideTitle).toBe('POIN KHOTBAH');
    expect(slides[0].slideSubtitle).toBe('Yohanes 3:16');
    expect(slides[0].lines).toEqual(['1. Kasih Tuhan Kekal', '2. Tetap Setia']);
  });

  it('produces clean Hero Title + Subtitle slide when body is empty or equals title', () => {
    const slides = buildCustomScheduleSlides(
      'sermon',
      'POIN KHOTBAH',
      'POIN KHOTBAH',
      'test-hero',
      { subtitle: 'Tema Ibadah Raya' }
    );

    expect(slides).toHaveLength(1);
    expect(slides[0].slideTitle).toBe('POIN KHOTBAH');
    expect(slides[0].slideSubtitle).toBe('Tema Ibadah Raya');
    expect(slides[0].lines).toEqual([]);
  });

  it('preserves fixed manual font sizes and custom title/subtitle typography through normalizeStableTypography', () => {
    const normalized = normalizeStableTypography({
      ...DEFAULT_TYPOGRAPHY,
      textScalingMode: 'fixed',
      autoFitMode: 'fixed',
      autoFitFullScreen: false,
      lockFontSize: true,
      manualFontSize: 132,
      maxFontSize: 132,
      titleFontSize: 148,
      subtitleFontSize: 64,
      titleColor: '#FDE047',
      subtitleColor: '#BAE6FD',
      titleUppercase: false,
      showTitleDivider: false,
    });

    expect(normalized.textScalingMode).toBe('fixed');
    expect(normalized.autoFitFullScreen).toBe(false);
    expect(normalized.manualFontSize).toBe(132);
    expect(normalized.titleFontSize).toBe(148);
    expect(normalized.subtitleFontSize).toBe(64);
    expect(normalized.titleColor).toBe('#FDE047');
    expect(normalized.subtitleColor).toBe('#BAE6FD');
    expect(normalized.titleUppercase).toBe(false);
    expect(normalized.showTitleDivider).toBe(false);
  });

  it('isolates Schedule item types and defaults from Song DEFAULT_TYPOGRAPHY and strips glow', () => {
    expect(isIndependentScheduleType('roster')).toBe(true);
    expect(isIndependentScheduleType('prayer')).toBe(true);
    expect(isIndependentScheduleType('announcement')).toBe(true);
    expect(isIndependentScheduleType('sermon')).toBe(true);
    expect(isIndependentScheduleType('countdown')).toBe(true);
    expect(isIndependentScheduleType('song')).toBe(false);
    expect(isIndependentScheduleType('bible')).toBe(false);

    expect(DEFAULT_SCHEDULE_TYPOGRAPHY.textGlow).toBe(false);
    expect(DEFAULT_SCHEDULE_TYPOGRAPHY.textGlowIntensity).toBe(0);

    const storageMap = new Map<string, string>();
    const prevWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window: unknown }).window = {
      localStorage: {
        getItem: (k: string) => storageMap.get(k) ?? null,
        setItem: (k: string, v: string) => storageMap.set(k, v),
        removeItem: (k: string) => storageMap.delete(k),
      },
    };

    try {
      const saved = saveDefaultScheduleTypography({
        fontFamily: 'Cinzel',
        maxFontSize: 120,
        manualFontSize: 120,
        titleColor: '#38BDF8',
        textGlow: true,
        textGlowIntensity: 0.9,
      });

      expect(saved.fontFamily).toBe('Cinzel');
      expect(saved.maxFontSize).toBe(120);
      expect(saved.textGlow).toBe(false);
      expect(saved.textGlowIntensity).toBe(0);
      // Song default typography must remain untouched
      expect(DEFAULT_TYPOGRAPHY.fontFamily).toBe('Plus Jakarta Sans');
      expect(DEFAULT_TYPOGRAPHY.maxFontSize).toBe(104);

      const loaded = loadDefaultScheduleTypography();
      expect(loaded.fontFamily).toBe('Cinzel');
      expect(loaded.titleColor).toBe('#38BDF8');
      expect(loaded.textGlow).toBe(false);

      const reset = resetDefaultScheduleTypography();
      expect(reset.fontFamily).toBe(DEFAULT_SCHEDULE_TYPOGRAPHY.fontFamily);
      expect(loadDefaultScheduleTypography().maxFontSize).toBe(DEFAULT_SCHEDULE_TYPOGRAPHY.maxFontSize);
    } finally {
      if (prevWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window: unknown }).window = prevWindow;
      }
    }
  });

  it('blocks buildPushPreviewStylePatch from leaking styles between Schedule items and Live Songs', () => {
    const songItem: PlaylistItem = {
      id: 'pl-song',
      type: 'song',
      title: 'Lagu Pujian',
      rawLyrics: 'Ku memuji-Mu\nSelamanya',
      slides: [{ id: 's1', label: 'Slide 1', text: 'Ku memuji-Mu', lines: ['Ku memuji-Mu'] }],
      backgroundType: 'motion',
      motionPreset: 'fire_rays',
    };
    const scheduleItem: PlaylistItem = {
      id: 'pl-sermon',
      type: 'sermon',
      title: 'Poin Khotbah',
      slides: [{ id: 'sc1', label: 'Slide 1', slideTitle: 'Poin Khotbah', text: 'Poin 1', lines: ['Poin 1'] }],
      backgroundType: 'color',
      backgroundColor: '#1E293B',
    };

    const settings: AppSettings = {
      ...DEFAULT_SETTINGS,
      typography: { ...DEFAULT_TYPOGRAPHY, fontFamily: 'Montserrat', maxFontSize: 100 },
    };

    const scheduleTyp = {
      ...DEFAULT_SCHEDULE_TYPOGRAPHY,
      fontFamily: 'Cinzel',
      maxFontSize: 140,
      manualFontSize: 140,
    };

    const previewSchedule: PreviewState = {
      item: { ...scheduleItem, customTypography: scheduleTyp },
      slideIndex: 0,
      progressiveStep: 0,
      typography: scheduleTyp,
    };
    const liveSong: LiveState = {
      item: songItem,
      slideIndex: 0,
      progressiveStep: 0,
      typography: settings.typography,
      isBlackScreen: false,
      isClearScreen: false,
      isLogoScreen: false,
      isLiveLocked: false,
      isEmergencyScreen: false,
      emergencyMessage: '',
      alertMessage: '',
      alertVisible: false,
      activeMediaUrl: null,
      activeMediaType: null,
      activeMediaTitle: null,
      mediaIsPlaying: false,
      mediaVolume: 1,
      updatedAt: new Date().toISOString(),
    };

    // Preview is Schedule, Live is Song: Live Song must keep Song Default Theme & Song backdrop!
    const crossToSong = buildPushPreviewStylePatch(previewSchedule, liveSong, settings);
    expect(crossToSong.typography?.fontFamily).toBe('Montserrat');
    expect(crossToSong.typography?.maxFontSize).toBe(100);
    expect(crossToSong.item?.backgroundType).toBe('motion');
    expect(crossToSong.item?.customTypography).toBeUndefined();

    // Preview is Song, Live is Schedule: Live Schedule must keep its own Schedule typography & backdrop!
    const previewSong: PreviewState = {
      item: songItem,
      slideIndex: 0,
      progressiveStep: 0,
      typography: { ...settings.typography, fontFamily: 'Archivo Black' },
    };
    const liveSchedule: LiveState = {
      ...liveSong,
      item: { ...scheduleItem, customTypography: scheduleTyp },
      typography: scheduleTyp,
    };
    const crossToSchedule = buildPushPreviewStylePatch(previewSong, liveSchedule, settings);
    expect(crossToSchedule.typography?.fontFamily).toBe('Cinzel');
    expect(crossToSchedule.typography?.maxFontSize).toBe(140);
    expect(crossToSchedule.item?.backgroundType).toBe('color');

    // Same-item Schedule -> Live Schedule pushes updated Schedule typography cleanly
    const sameSched = buildPushPreviewStylePatch(previewSchedule, liveSchedule, settings);
    expect(sameSched.typography?.fontFamily).toBe('Cinzel');
    expect(sameSched.typography?.maxFontSize).toBe(140);
  });

  it('keeps cleared slideSubtitle permanently empty across save and re-edit even when item.subtitle held a service name', () => {
    const slidesWithoutSubtitle = buildCustomScheduleSlides(
      'roster',
      'IBADAH RABU 30-12-2026',
      'IBADAH RABU 30-12-2026\nPDT: D.SIMAMORA\nWL: J.SIAHAAN',
      'roster-cleared',
      { subtitle: '' }
    );
    expect(slidesWithoutSubtitle[0].slideSubtitle).toBeUndefined();

    // Even if item.subtitle still carries "IBADAH MINGGU" from Worship Planner, editor must open with empty Sub Judul
    expect(
      resolveInitialScheduleSlideSubtitle({
        subtitle: 'IBADAH MINGGU',
        slides: slidesWithoutSubtitle,
      })
    ).toBe('');

    // Saving an emptied Sub Judul resets PlaylistItem.subtitle to the kind badge instead of keeping old subtitle
    expect(resolveSavedScheduleItemSubtitle('   ', 'roster')).toBe('Jadwal Pelayanan');
    expect(resolveSavedScheduleItemSubtitle('Ibadah Sesi 2', 'roster')).toBe('Ibadah Sesi 2');

    // Opening an item that genuinely has a non-empty slideSubtitle preserves it
    const slidesWithSubtitle = buildCustomScheduleSlides(
      'roster',
      'IBADAH RABU 30-12-2026',
      'IBADAH RABU 30-12-2026\nPDT: D.SIMAMORA',
      'roster-sub',
      { subtitle: 'Pukul 19.00 WIB' }
    );
    expect(
      resolveInitialScheduleSlideSubtitle({
        subtitle: 'Pukul 19.00 WIB',
        slides: slidesWithSubtitle,
      })
    ).toBe('Pukul 19.00 WIB');
  });

  it('uses exact bodyFontSize without row-count multiplier and computes smart Canva presets safely', () => {
    const exactSmall = computeIndependentScheduleFontSizes({
      typography: { ...DEFAULT_SCHEDULE_TYPOGRAPHY, bodyFontSize: 48, titleFontSize: 96, subtitleFontSize: 36 },
      designWidth: 1920,
      designHeight: 1080,
      safePadPct: 6,
      bottomPadPct: 6,
      textScale: 1,
      titleText: 'IBADAH MINGGU',
      subtitleText: 'Sesi 1',
      bodyLongestChars: 20,
      isRoster: true,
      rowOrLineCount: 8,
    });
    expect(exactSmall.rawBody).toBe(48);
    expect(exactSmall.actualBodyDesignPx).toBe(48);
    expect(exactSmall.rawTitle).toBe(96);
    expect(exactSmall.rawSubtitle).toBe(36);
    expect(exactSmall.bodyClamped).toBe(false);

    const exactLarge = computeIndependentScheduleFontSizes({
      typography: { ...DEFAULT_SCHEDULE_TYPOGRAPHY, bodyFontSize: 64, titleFontSize: 96, subtitleFontSize: 36 },
      designWidth: 1920,
      designHeight: 1080,
      safePadPct: 6,
      bottomPadPct: 6,
      textScale: 1,
      titleText: 'IBADAH MINGGU',
      subtitleText: 'Sesi 1',
      bodyLongestChars: 20,
      isRoster: true,
      rowOrLineCount: 8,
    });
    expect(exactLarge.actualBodyDesignPx).toBe(64);
    expect(exactLarge.actualTitleDesignPx).toBe(96);

    const compact = computeSmartSchedulePresetSizes({
      preset: 'compact',
      isRoster: true,
      isHeroTitleOnly: false,
      titleText: 'IBADAH MINGGU',
      subtitleText: 'Sesi Pagi',
      rowOrLineCount: 8,
      bodyLongestChars: 22,
    });
    const bold = computeSmartSchedulePresetSizes({
      preset: 'bold',
      isRoster: true,
      isHeroTitleOnly: false,
      titleText: 'IBADAH MINGGU',
      subtitleText: 'Sesi Pagi',
      rowOrLineCount: 8,
      bodyLongestChars: 22,
    });
    const autofit = computeSmartSchedulePresetSizes({
      preset: 'autofit',
      isRoster: false,
      isHeroTitleOnly: true,
      titleText: 'DOA SYAFAAT',
      subtitleText: '',
      rowOrLineCount: 1,
      bodyLongestChars: 0,
    });

    expect(bold.titleFontSize).toBeGreaterThan(compact.titleFontSize);
    expect(bold.bodyFontSize).toBeGreaterThan(compact.bodyFontSize);
    expect(autofit.titleFontSize).toBeGreaterThanOrEqual(110);
  });

  it('uses wide schedule area defaults and clamps oversized roster body independently without shrinking title', () => {
    expect(DEFAULT_SCHEDULE_TYPOGRAPHY.maxWidthPct).toBe(96);
    expect(DEFAULT_SCHEDULE_TYPOGRAPHY.safeAreaPaddingPct).toBe(3.5);
    expect(
      computeRosterLongestChars([
        { role: "DOA SYAFA'AT", person: 'SILITONGA' },
        { role: 'MULTIMEDIA', person: 'MORGAN MANALU' },
      ])
    ).toBe(12 + 13 + 3);

    const hugeBody = computeIndependentScheduleFontSizes({
      typography: {
        ...DEFAULT_SCHEDULE_TYPOGRAPHY,
        bodyFontSize: 220,
        titleFontSize: 82,
        subtitleFontSize: 36,
        maxWidthPct: 96,
      },
      designWidth: 1920,
      designHeight: 1080,
      safePadPct: 3.5,
      bottomPadPct: 3.5,
      textScale: 1,
      titleText: 'COUNTDOWN IBADAH RAYA',
      subtitleText: '',
      bodyLongestChars: 28,
      isRoster: true,
      rowOrLineCount: 8,
    });
    expect(hugeBody.actualTitleDesignPx).toBe(82);
    expect(hugeBody.bodyClamped).toBe(true);
    expect(hugeBody.actualBodyDesignPx).toBeGreaterThanOrEqual(72);
    expect(hugeBody.actualBodyDesignPx).toBeLessThanOrEqual(92);
  });
});
