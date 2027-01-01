import { describe, expect, it } from 'vitest';
import { DEFAULT_TYPOGRAPHY } from '@/src/utils/dynamicLyrics';
import { BUILT_IN_WORSHIP_THEMES } from '@/src/utils/worshipThemes';
import { VIP_FOUR_BUILT_IN_THEMES } from '@/src/utils/vipFourThemes';
import {
  applyLayoutPresetToTypography,
  buildCompatibleThemePayload,
  createHistoryStack,
  findBuiltInDefaultTheme,
  getUnknownThemeProperties,
  getUnknownTypographyProperties,
  mapSmartTypographyModePatch,
  pushHistoryState,
  readSongForUnifiedEditor,
  readThemeForUnifiedEditor,
  redoHistoryState,
  resolveSmartTypographyMode,
  snapRelativeCoordinate,
  undoHistoryState,
  UNIFIED_LAYOUT_PRESETS,
} from '@/src/utils/unifiedEditorAdapter';
import { exportThemeToJson, parseImportedThemesJson } from '@/src/utils/themePortability';
import type { Song, WorshipTheme } from '@/src/types';

function makeLegacyTheme(): WorshipTheme {
  return {
    id: 'legacy-theme-1',
    name: 'Tema Ibadah Lama',
    description: 'Tema dengan properti kustom',
    isBuiltIn: false,
    backgroundType: 'image',
    backgroundUrl: '/assets/sample.jpg',
    backgroundColor: '#101628',
    updatedAt: '2026-01-01T00:00:00.000Z',
    typography: {
      ...DEFAULT_TYPOGRAPHY,
      fontFamily: 'Montserrat',
      fontWeight: 800,
      maxFontSize: 96,
      minFontSize: 42,
      textColor: '#F8FAFC',
      accentColor: '#FACC15',
      displayMode: 'double_line',
      legacyTypFlag: 'keep-me-typ',
    } as unknown as WorshipTheme['typography'],
    legacyThemeMeta: { author: 'Tim Multimedia', version: 2 },
  } as unknown as WorshipTheme;
}

describe('unifiedEditorAdapter', () => {
  it('preserves all known and unknown legacy properties on read and round-trip save', () => {
    const original = makeLegacyTheme();
    const read = readThemeForUnifiedEditor(original);

    // Non-mutating deep clone check
    expect(read).not.toBe(original);
    expect(read.typography).not.toBe(original.typography);

    // Unknown legacy property detection
    expect(getUnknownThemeProperties(original as unknown as Record<string, unknown>)).toEqual({
      legacyThemeMeta: { author: 'Tim Multimedia', version: 2 },
    });
    expect(
      getUnknownTypographyProperties(original.typography as unknown as Record<string, unknown>)
    ).toEqual({
      legacyTypFlag: 'keep-me-typ',
    });

    // Mutate copy and build compatible payload
    read.name = 'Tema Ibadah Baru';
    read.typography.maxFontSize = 72;
    read.backgroundPosition = 'top center';
    read.backgroundSize = 'contain';
    const saved = buildCompatibleThemePayload(read, {
      preserveOriginalUnknown: original,
    });

    expect(original.name).toBe('Tema Ibadah Lama');
    expect(saved.name).toBe('Tema Ibadah Baru');
    expect(saved.typography.maxFontSize).toBe(72);
    expect((saved as unknown as Record<string, unknown>).legacyThemeMeta).toEqual({
      author: 'Tim Multimedia',
      version: 2,
    });
    expect((saved.typography as unknown as Record<string, unknown>).legacyTypFlag).toBe(
      'keep-me-typ'
    );
    expect(saved.backgroundPosition).toBe('top center');
    expect(saved.backgroundSize).toBe('contain');
  });

  it('separates layout presets from theme visual identity', () => {
    const base = makeLegacyTheme().typography;
    const preset = UNIFIED_LAYOUT_PRESETS.find((p) => p.id === 'lower_third')!;
    expect(preset).toBeDefined();

    const updated = applyLayoutPresetToTypography(base, preset.id, 'progressive');
    // Layout fields updated
    expect(updated.layoutPresetId).toBe('lower_third');
    expect(updated.verticalAlign).toBe(preset.zone.verticalAlign);
    expect(updated.customLayoutZones?.progressive).toBeDefined();
    // Visual theme identity untouched
    expect(updated.fontFamily).toBe(base.fontFamily);
    expect(updated.textColor).toBe(base.textColor);
    expect(updated.accentColor).toBe(base.accentColor);
    expect(updated.fontWeight).toBe(base.fontWeight);
    expect((updated as unknown as Record<string, unknown>).legacyTypFlag).toBe('keep-me-typ');
  });

  it('maps and resolves all 8 Smart Typography modes consistently', () => {
    const base = { ...DEFAULT_TYPOGRAPHY };
    const modes = [
      'manual',
      'smart_auto',
      'fixed',
      'adaptive_slide',
      'fit_width',
      'fit_height',
      'fit_screen',
      'fit_stanza',
    ] as const;

    for (const mode of modes) {
      const patch = mapSmartTypographyModePatch(mode, base.maxFontSize);
      const merged = { ...base, ...patch };
      const resolved = resolveSmartTypographyMode(merged);
      expect(typeof resolved).toBe('string');
      if (mode === 'manual') {
        expect(merged.autoFitMode).toBe('manual');
        expect(merged.lockFontSize).toBe(false);
        expect(merged.manualFontSize).toBe(base.maxFontSize);
        expect(resolved).toBe('manual');
      } else if (mode === 'fixed') {
        expect(merged.lockFontSize).toBe(true);
        expect(merged.autoFitMode).toBe('fixed');
      } else if (mode === 'fit_screen') {
        expect(merged.autoFitFullScreen).toBe(true);
        expect(merged.textScalingMode).toBe('fill');
      } else if (mode === 'fit_width') {
        expect(merged.autoFitMode).toBe('fit_width');
      } else if (mode === 'fit_height') {
        expect(merged.autoFitMode).toBe('fit_height');
      } else if (mode === 'fit_stanza') {
        expect(merged.autoFitMode).toBe('fit_stanza');
      }
    }
  });

  it('snaps relative coordinates cleanly to guide targets', () => {
    const snappedCenter = snapRelativeCoordinate(0.8, [0, -10, 10], 1.5);
    expect(snappedCenter.snapped).toBe(0);
    expect(snappedCenter.guide).toBe(0);

    const unsnapped = snapRelativeCoordinate(12.2, [0, -10, 10], 1.5);
    expect(unsnapped.snapped).toBe(12);
    expect(unsnapped.guide).toBeNull();
  });

  it('supports pure Undo / Redo history stack transitions', () => {
    let stack = createHistoryStack({ n: 1 });
    stack = pushHistoryState(stack, { n: 2 });
    stack = pushHistoryState(stack, { n: 3 });
    expect(stack.present.n).toBe(3);

    stack = undoHistoryState(stack);
    expect(stack.present.n).toBe(2);

    stack = undoHistoryState(stack);
    expect(stack.present.n).toBe(1);

    // Extra undo at root is safe no-op
    stack = undoHistoryState(stack);
    expect(stack.present.n).toBe(1);

    stack = redoHistoryState(stack);
    expect(stack.present.n).toBe(2);

    // Branching push clears future
    stack = pushHistoryState(stack, { n: 99 });
    expect(stack.future).toHaveLength(0);
    expect(stack.present.n).toBe(99);
  });

  it('finds built-in defaults for both standard and all 16 VIP themes', () => {
    const stdFirst = BUILT_IN_WORSHIP_THEMES[0];
    expect(findBuiltInDefaultTheme(stdFirst.id)?.id).toBe(stdFirst.id);

    expect(VIP_FOUR_BUILT_IN_THEMES.length).toBe(16);
    for (const vip of VIP_FOUR_BUILT_IN_THEMES) {
      expect(findBuiltInDefaultTheme(vip.id)?.id).toBe(vip.id);
    }
    expect(findBuiltInDefaultTheme('non-existent-theme-xyz')).toBeNull();
  });

  it('deep-clones songs cleanly without mutating the source object', () => {
    const song: Song = {
      id: 'song-1',
      title: 'Kuduslah Tuhan',
      artist: 'Jemaat',
      author: 'NN',
      year: 2024,
      language: 'id',
      category: 'Pujian',
      theme: 'Pujian',
      rawLyrics: 'Kuduslah Tuhan\nSemesta alam',
      slides: [{ id: 's1', label: 'Bait 1', lines: ['Kuduslah Tuhan'], text: 'Kuduslah Tuhan' }],
      notes: '',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const cloned = readSongForUnifiedEditor(song);
    expect(cloned).not.toBeNull();
    if (!cloned) return;
    cloned.title = 'Changed';
    cloned.slides[0].text = 'Changed Slide';
    expect(song.title).toBe('Kuduslah Tuhan');
    expect(song.slides[0].text).toBe('Kuduslah Tuhan');
  });

  it('preserves Unified Editor layout and VIP fields across JSON export/import round-trip', () => {
    const theme: WorshipTheme = {
      ...VIP_FOUR_BUILT_IN_THEMES[0],
      backgroundPosition: 'bottom center',
      backgroundSize: 'contain',
      typography: {
        ...VIP_FOUR_BUILT_IN_THEMES[0].typography,
        layoutPresetId: 'lower_third',
        vipLine1Scale: 1.25,
        vipLine2Scale: 0.9,
        vipOffsetY: -6,
        vipLine1OffsetX: -200,
        vipLine1OffsetY: -80,
        vipLine2OffsetX: 180,
        vipLine2OffsetY: 90,
        vipLine1WidthPct: 68,
        vipLine2WidthPct: 74,
        vipLine1RotateDeg: -5,
        vipLine2RotateDeg: 4,
        vipHideLine1: false,
        vipHideLine2: false,
        vipSecondaryColor: '#FDE047',
        vipBandColor: '#B91C1C',
        opticalFitEnabled: false,
        autoSafeGuard: false,
        customLayoutZones: {
          double_line: {
            xPct: 0,
            yPct: 12,
            widthPct: 86,
            heightPct: 40,
            textAlign: 'center',
            verticalAlign: 'bottom',
            gapPct: 4,
            visible: true,
            locked: false,
            zIndex: 2,
          },
        },
      },
    };
    const json = exportThemeToJson(theme);
    const imported = parseImportedThemesJson(json);
    expect(imported).toHaveLength(1);
    expect(imported[0].backgroundPosition).toBe('bottom center');
    expect(imported[0].backgroundSize).toBe('contain');
    expect(imported[0].typography.layoutPresetId).toBe('lower_third');
    expect(imported[0].typography.vipLine1Scale).toBe(1.25);
    expect(imported[0].typography.vipLine2Scale).toBe(0.9);
    expect(imported[0].typography.vipOffsetY).toBe(-6);
    expect(imported[0].typography.vipLine1OffsetX).toBe(-200);
    expect(imported[0].typography.vipLine1OffsetY).toBe(-80);
    expect(imported[0].typography.vipLine2OffsetX).toBe(180);
    expect(imported[0].typography.vipLine2OffsetY).toBe(90);
    expect(imported[0].typography.vipLine1WidthPct).toBe(68);
    expect(imported[0].typography.vipLine2WidthPct).toBe(74);
    expect(imported[0].typography.vipLine1RotateDeg).toBe(-5);
    expect(imported[0].typography.vipLine2RotateDeg).toBe(4);
    expect(imported[0].typography.vipHideLine1).toBe(false);
    expect(imported[0].typography.vipHideLine2).toBe(false);
    expect(imported[0].typography.vipSecondaryColor).toBe('#FDE047');
    expect(imported[0].typography.vipBandColor).toBe('#B91C1C');
    expect(imported[0].typography.opticalFitEnabled).toBe(false);
    expect(imported[0].typography.autoSafeGuard).toBe(false);
    expect(imported[0].typography.customLayoutZones?.double_line?.widthPct).toBe(86);
  });
});
