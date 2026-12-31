import { describe, expect, it } from 'vitest';
import {
  VIP_STUDIO_META,
  VIP_TEXT_EFFECT_IDS,
  VIP_THEME_IDS,
  enforceVipTypography,
  getResolvedVipCustom,
  getVipSamplePhrase,
  getVipStudioMeta,
  isVipTextEffect,
  isVipWorshipTheme,
  splitVipPhraseForPoster,
} from '../src/utils/vipPosterEngine';
import { DEFAULT_TYPOGRAPHY } from '../src/utils/dynamicLyrics';
import { BUILT_IN_WORSHIP_THEMES, TEXT_EFFECT_OPTIONS } from '../src/utils/worshipThemes';

describe('VIP Poster Engine & 16 Bespoke Studios', () => {
  it('registers all 16 unique VIP theme IDs, effects, and single-line glow-free enforcement', () => {
    expect(VIP_TEXT_EFFECT_IDS).toHaveLength(16);
    expect(VIP_THEME_IDS).toHaveLength(16);

    const registeredEffects = new Set(TEXT_EFFECT_OPTIONS.map((o) => o.id));
    for (const fx of VIP_TEXT_EFFECT_IDS) {
      expect(isVipTextEffect(fx)).toBe(true);
      expect(registeredEffects.has(fx)).toBe(true);
    }

    const vipThemes = BUILT_IN_WORSHIP_THEMES.filter((t) => isVipWorshipTheme(t));
    expect(vipThemes).toHaveLength(16);

    for (const theme of vipThemes) {
      expect(theme.typography.displayMode).toBe('single_line');
      expect(theme.typography.textGlow).toBe(false);
      expect(theme.typography.textGlowIntensity).toBe(0);
    }

    const enforced = enforceVipTypography({
      ...DEFAULT_TYPOGRAPHY,
      textEffect: 'ribbon_brush_banner',
      displayMode: 'double_line',
      textGlow: true,
      textGlowIntensity: 20,
      maxLines: 4,
    });
    expect(enforced.displayMode).toBe('single_line');
    expect(enforced.textGlow).toBe(false);
    expect(enforced.textGlowIntensity).toBe(0);
    expect(enforced.maxLines).toBe(1);
  });

  it('defines 16 distinct VIP studios with unique titles, badges, and 3 presets each', () => {
    const badges = new Set<string>();
    const titles = new Set<string>();

    for (const fx of VIP_TEXT_EFFECT_IDS) {
      const meta = VIP_STUDIO_META[fx];
      expect(meta).toBeDefined();
      expect(meta.shortBadge.length).toBeGreaterThan(3);
      expect(meta.studioTitle.length).toBeGreaterThan(5);
      expect(meta.presets).toHaveLength(3);
      badges.add(meta.shortBadge);
      titles.add(meta.studioTitle);

      const resolved = getResolvedVipCustom(fx, {
        ...DEFAULT_TYPOGRAPHY,
        textEffect: fx,
        fontFamily: 'Oswald',
        vipCustom: {
          heroScale: 1.22,
        },
      });
      expect(resolved.heroScale).toBe(1.22);
      expect(resolved.heroFontFamily).toBe('Oswald');
      expect(getVipStudioMeta(fx).effect).toBe(fx);
    }

    expect(badges.size).toBe(16);
    expect(titles.size).toBe(16);
  });

  it('splits single-line phrases according to poster anatomy and explicit phraseSplitMode', () => {
    const sample = getVipSamplePhrase('nature_dual_script');
    expect(sample.split(' ').length).toBeGreaterThanOrEqual(3);

    const threeTier = splitVipPhraseForPoster('Indah Rencana Tuhan', 'nature_dual_script', 'auto');
    expect(threeTier.top).toBe('Indah');
    expect(threeTier.hero).toBe('Rencana');
    expect(threeTier.footer).toBe('Tuhan');

    const oneWord = splitVipPhraseForPoster('Kasih Setia Selamanya', 'ribbon_brush_banner', 'one_word_hero');
    expect(oneWord.hero).toBe('Selamanya');
    expect(oneWord.sub).toBe('Kasih Setia');

    const twoWord = splitVipPhraseForPoster('Bangkit Dalam Kuasa Tuhan', 'geometric_slash_slanted', 'two_word_hero');
    expect(twoWord.hero).toBe('Kuasa Tuhan');
    expect(twoWord.sub).toBe('Bangkit Dalam');
  });
});
