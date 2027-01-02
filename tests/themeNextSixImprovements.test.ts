import { describe, expect, it } from 'vitest';
import {
  SECTION_LAYOUT_OPTIONS,
  SECTION_PREVIEW_SAMPLES,
  detectSectionChanged,
} from '@/src/utils/sectionLayout';
import { mergeThemeStyleKeepingLayout } from '@/src/utils/unifiedEditorAdapter';
import { exportThemeToJson, parseImportedThemesJson } from '@/src/utils/themePortability';
import { buildBackupSummary } from '@/src/utils/portableBackup';
import { DEFAULT_TYPOGRAPHY } from '@/src/utils/dynamicLyrics';
import type { SlideContent, WorshipTheme } from '@/src/types';

function makeTheme(overrides: Partial<WorshipTheme> = {}): WorshipTheme {
  return {
    id: 'test-theme-1',
    name: 'Test Theme',
    description: 'Testing theme',
    backgroundType: 'color',
    backgroundColor: '#090D1F',
    updatedAt: '2027-01-01T00:00:00.000Z',
    typography: {
      ...DEFAULT_TYPOGRAPHY,
      ...(overrides.typography || {}),
    },
    ...overrides,
  };
}

describe('Six Next Theme Improvements', () => {
  it('provides preview sample slides for all 6 song sections', () => {
    for (const opt of SECTION_LAYOUT_OPTIONS) {
      const sample = SECTION_PREVIEW_SAMPLES[opt.id];
      expect(sample).toBeDefined();
      expect(sample.text.trim().length).toBeGreaterThan(5);
      expect(sample.lines.length).toBeGreaterThan(0);
    }
  });

  it('detectSectionChanged triggers only when crossing between different song sections', () => {
    const verse1: SlideContent = { id: 's1', label: 'Bait 1', sectionType: 'verse', text: 'A', lines: ['A'] };
    const verse2: SlideContent = { id: 's2', label: 'Bait 2', sectionType: 'verse', text: 'B', lines: ['B'] };
    const chorus: SlideContent = { id: 's3', label: 'Reff', sectionType: 'chorus', text: 'C', lines: ['C'] };
    const bridge: SlideContent = { id: 's4', label: 'Bridge', sectionType: 'bridge', text: 'D', lines: ['D'] };
    const scripture: SlideContent = { id: 's5', label: 'Yohanes 3:16', sectionType: 'scripture', text: 'E', lines: ['E'] };

    expect(detectSectionChanged(verse1, verse1)).toBe(false);
    expect(detectSectionChanged(verse1, verse2)).toBe(false);
    expect(detectSectionChanged(verse1, chorus)).toBe(true);
    expect(detectSectionChanged(chorus, bridge)).toBe(true);
    expect(detectSectionChanged(verse1, scripture)).toBe(false);
  });

  it('preserves sectionTransition when switching themes in style-only mode', () => {
    const current = makeTheme({
      typography: {
        ...DEFAULT_TYPOGRAPHY,
        sectionTransition: 'slide',
        offsetY: 4,
      },
    });
    const incoming = makeTheme({
      id: 'incoming-style',
      name: 'Incoming Style',
      typography: {
        ...DEFAULT_TYPOGRAPHY,
        fontFamily: 'Playfair Display',
        textColor: '#FDE68A',
        sectionTransition: 'none',
        offsetY: 0,
      },
    });
    const merged = mergeThemeStyleKeepingLayout(current, incoming);
    expect(merged.typography.fontFamily).toBe('Playfair Display');
    expect(merged.typography.textColor).toBe('#FDE68A');
    expect(merged.typography.sectionTransition).toBe('slide');
    expect(merged.typography.offsetY).toBe(4);
  });

  it('preserves valid sectionTransition and drops invalid values during theme JSON import', () => {
    const theme = makeTheme({
      typography: {
        ...DEFAULT_TYPOGRAPHY,
        sectionTransition: 'zoom',
      },
    });
    const json = exportThemeToJson(theme);
    const parsed = parseImportedThemesJson(json);
    expect(parsed[0].typography.sectionTransition).toBe('zoom');

    const badObj = JSON.parse(json);
    badObj.themes[0].typography.sectionTransition = 'invalid_fx';
    const parsedBad = parseImportedThemesJson(JSON.stringify(badObj));
    expect(parsedBad[0].typography.sectionTransition).toBeUndefined();
  });

  it('reports hasSectionLayouts and hasSafeGuardSettings accurately in backup summary', () => {
    const summary = buildBackupSummary(
      {
        mode: 'desktop',
        songs: [],
        settings: {
          general: {
            churchName: 'Test',
            autoSaveIntervalSec: 30,
            crashRecoveryEnabled: true,
            installationProfile: 'standard',
            lowSpecMode: false,
            pausePreviewWhenLive: true,
          },
          typography: {
            ...DEFAULT_TYPOGRAPHY,
            opticalFitEnabled: true,
            autoSafeGuard: true,
            sectionLayouts: {
              chorus: { fontScalePct: 120 },
            },
          },
        },
      },
      {},
      [],
      'gendev-v2'
    );
    expect(summary.hasSectionLayouts).toBe(true);
    expect(summary.hasSafeGuardSettings).toBe(true);
  });
});
