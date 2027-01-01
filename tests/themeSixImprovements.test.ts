import { describe, expect, it } from 'vitest';
import {
  detectSlideSectionKey,
  resolveEffectiveTypographyForSlide,
  sanitizeSectionLayouts,
} from '../src/utils/sectionLayout';
import {
  categorizeWorshipTheme,
  getVipEffectFonts,
  matchesThemeCategoryFilter,
} from '../src/utils/themeAssetPreloader';
import { mergeThemeStyleKeepingLayout } from '../src/utils/unifiedEditorAdapter';
import { exportThemeToJson, parseImportedThemesJson } from '../src/utils/themePortability';
import { BUILT_IN_WORSHIP_THEMES } from '../src/utils/worshipThemes';
import { DEFAULT_TYPOGRAPHY } from '../src/utils/dynamicLyrics';
import type { SlideContent, WorshipTheme } from '../src/types';

describe('Theme System 6 Improvements', () => {
  it('detects song section keys accurately for Indonesian and English labels', () => {
    const mk = (label: string, sectionType: SlideContent['sectionType'] = 'verse'): SlideContent => ({
      id: label,
      label,
      text: 'Sample',
      lines: ['Sample'],
      sectionType,
    });

    expect(detectSlideSectionKey(mk('Bait 1'))).toBe('verse');
    expect(detectSlideSectionKey(mk('Verse 2'))).toBe('verse');
    expect(detectSlideSectionKey(mk('Reff / Chorus', 'chorus'))).toBe('chorus');
    expect(detectSlideSectionKey(mk('Pre-Chorus'))).toBe('pre_chorus');
    expect(detectSlideSectionKey(mk('Pre Reff'))).toBe('pre_chorus');
    expect(detectSlideSectionKey(mk('Bridge'))).toBe('bridge');
    expect(detectSlideSectionKey(mk('Intro'))).toBe('intro');
    expect(detectSlideSectionKey(mk('Ending / Outro'))).toBe('ending');
    // Scripture slides never receive song section overrides
    expect(detectSlideSectionKey(mk('Yohanes 3:16', 'scripture'))).toBeNull();
  });

  it('resolves sectionLayouts overrides without mutating base typography', () => {
    const base = {
      ...DEFAULT_TYPOGRAPHY,
      maxFontSize: 100,
      manualFontSize: 100,
      verticalAlign: 'middle' as const,
      textAlign: 'center' as const,
      sectionLayouts: {
        chorus: { fontScalePct: 120, verticalAlign: 'middle' as const, maxWidthPct: 96 },
        verse: { fontScalePct: 90, verticalAlign: 'bottom' as const, offsetY: -4 },
      },
    };

    const chorusSlide: SlideContent = { id: 'c1', label: 'Reff 1', text: 'Smua baik', lines: ['Smua baik'], sectionType: 'chorus' };
    const verseSlide: SlideContent = { id: 'v1', label: 'Bait 1', text: 'Dari semula', lines: ['Dari semula'], sectionType: 'verse' };
    const scriptureSlide: SlideContent = { id: 'b1', label: 'Mazmur 23:1', text: 'Tuhan gembalaku', lines: ['Tuhan gembalaku'], sectionType: 'scripture' };

    const chorusTyp = resolveEffectiveTypographyForSlide(base, chorusSlide);
    expect(chorusTyp.maxFontSize).toBe(120);
    expect(chorusTyp.manualFontSize).toBe(120);
    expect(chorusTyp.maxWidthPct).toBe(96);

    const verseTyp = resolveEffectiveTypographyForSlide(base, verseSlide);
    expect(verseTyp.maxFontSize).toBe(90);
    expect(verseTyp.verticalAlign).toBe('bottom');
    expect(verseTyp.offsetY).toBe(-4);

    // Scripture slide returns base unchanged
    expect(resolveEffectiveTypographyForSlide(base, scriptureSlide)).toBe(base);
    // Base remains unmutated
    expect(base.maxFontSize).toBe(100);
  });

  it('sanitizes and preserves sectionLayouts through JSON export/import', () => {
    const cleaned = sanitizeSectionLayouts({
      chorus: { fontScalePct: 999, verticalAlign: 'top', offsetY: -50 },
      invalid_key: { fontScalePct: 110 },
      verse: { textAlign: 'left', lineSpacingPx: 14 },
    });
    expect(cleaned?.chorus?.fontScalePct).toBe(160);
    expect(cleaned?.chorus?.offsetY).toBe(-30);
    expect(cleaned?.chorus?.verticalAlign).toBe('top');
    expect(cleaned?.verse?.textAlign).toBe('left');
    expect(cleaned?.verse?.lineSpacingPx).toBe(14);
    expect((cleaned as Record<string, unknown>)?.invalid_key).toBeUndefined();

    const baseTheme: WorshipTheme = {
      ...BUILT_IN_WORSHIP_THEMES[0],
      id: 'custom-section-test',
      name: 'Test Section Layout',
      isBuiltIn: false,
      typography: {
        ...BUILT_IN_WORSHIP_THEMES[0].typography,
        sectionLayouts: {
          chorus: { fontScalePct: 125, verticalAlign: 'middle' },
        },
      },
    };
    const json = exportThemeToJson(baseTheme);
    const [imported] = parseImportedThemesJson(json);
    expect(imported.typography.sectionLayouts?.chorus?.fontScalePct).toBe(125);
  });

  it('switches visual theme style while preserving operator layout geometry', () => {
    const current: WorshipTheme = {
      ...BUILT_IN_WORSHIP_THEMES[0],
      id: 'my-theme',
      name: 'Tema Ibadah Minggu',
      isBuiltIn: false,
      typography: {
        ...BUILT_IN_WORSHIP_THEMES[0].typography,
        textColor: '#FFFFFF',
        displayMode: 'progressive',
        maxWidthPct: 74,
        offsetX: -6,
        offsetY: 8,
        textAlign: 'left',
        verticalAlign: 'bottom',
        vipLine1OffsetX: -120,
        vipLine2OffsetX: 80,
        sectionLayouts: { chorus: { fontScalePct: 115 } },
      },
    };
    const nextStyle = BUILT_IN_WORSHIP_THEMES.find((t) => t.id === 'theme-vip-ribbon-brush')!;
    const merged = mergeThemeStyleKeepingLayout(current, nextStyle);

    // Keeps identity & layout geometry
    expect(merged.id).toBe('my-theme');
    expect(merged.name).toBe('Tema Ibadah Minggu');
    expect(merged.typography.displayMode).toBe('progressive');
    expect(merged.typography.maxWidthPct).toBe(74);
    expect(merged.typography.offsetX).toBe(-6);
    expect(merged.typography.offsetY).toBe(8);
    expect(merged.typography.textAlign).toBe('left');
    expect(merged.typography.verticalAlign).toBe('bottom');
    expect(merged.typography.vipLine1OffsetX).toBe(-120);
    expect(merged.typography.vipLine2OffsetX).toBe(80);
    expect(merged.typography.sectionLayouts?.chorus?.fontScalePct).toBe(115);

    // Takes visual style from target theme
    expect(merged.typography.textEffect).toBe(nextStyle.typography.textEffect);
    expect(merged.typography.fontFamily).toBe(nextStyle.typography.fontFamily);
    expect(merged.backgroundUrl).toBe(nextStyle.backgroundUrl);
    expect(merged.typography.vipBandColor).toBe(nextStyle.typography.vipBandColor);
  });

  it('categorizes themes cleanly and exposes VIP preload font pairs', () => {
    const vipTheme = BUILT_IN_WORSHIP_THEMES.find((t) => t.id === 'theme-vip-ribbon-brush')!;
    const natalTheme = BUILT_IN_WORSHIP_THEMES.find((t) => /natal/i.test(t.name))!;
    expect(categorizeWorshipTheme(vipTheme)).toBe('vip');
    expect(matchesThemeCategoryFilter(vipTheme, 'vip')).toBe(true);
    expect(matchesThemeCategoryFilter(natalTheme, 'natal')).toBe(true);

    const fonts = getVipEffectFonts('vip_ribbon_brush').map(([f]) => f);
    expect(fonts).toContain('Kaushan Script');
    expect(getVipEffectFonts('vip_cathedral_didone').map(([f]) => f)).toContain('Bodoni Moda');
  });
});
