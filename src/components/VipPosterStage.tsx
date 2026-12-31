import React from 'react';
import type { TextEffectStyle, TypographyConfig } from '@/src/types';
import { resolveFontStack } from '@/src/utils/dynamicLyrics';
import {
  getResolvedVipCustom,
  isVipTextEffect,
  splitVipPhraseForPoster,
  type VipPosterEffectId,
} from '@/src/utils/vipPosterEngine';

interface VipPosterStageProps {
  effect: TextEffectStyle;
  text: string;
  typography: TypographyConfig;
  textScale: number;
  animClass?: string;
  animDurationMs?: number;
  animDelayMs?: number;
}

function build3dExtrudeShadow(
  depth: number,
  direction: 'down' | 'down_right' | 'down_left',
  outlineColor: string,
  scale: number
): string {
  const steps = Math.max(2, Math.min(18, Math.round(depth)));
  const dx = direction === 'down_right' ? 1 : direction === 'down_left' ? -1 : 0;
  const parts: string[] = [];
  for (let i = 1; i <= steps; i++) {
    const px = Number((dx * i * 1.35 * scale).toFixed(2));
    const py = Number((i * 1.65 * scale).toFixed(2));
    parts.push(`${px}px ${py}px 0 ${outlineColor}`);
  }
  return parts.join(', ');
}

function formatCasing(value: string, uppercase: boolean): string {
  return uppercase ? value.toUpperCase() : value;
}

export const VipPosterStage: React.FC<VipPosterStageProps> = ({
  effect,
  text,
  typography,
  textScale,
  animClass = '',
  animDurationMs = 520,
  animDelayMs = 0,
}) => {
  const vipEffect: VipPosterEffectId = isVipTextEffect(effect)
    ? effect
    : 'ribbon_brush_banner';

  const vc = getResolvedVipCustom(vipEffect, typography);
  const parts = splitVipPhraseForPoster(text, vipEffect, vc.phraseSplitMode);

  const mainColor = typography.textColor || '#FFFFFF';
  const accentColor = typography.accentColor || '#FACC15';
  const outlineColor = typography.outlineColor || '#0F172A';
  const secondaryColor = vc.secondaryColor || '#38BDF8';

  const baseSizePx = Math.max(
    18,
    (typography.manualFontSize || typography.maxFontSize || 96) * textScale
  );

  const heroFontCss = resolveFontStack(vc.heroFontFamily);
  const subFontCss = resolveFontStack(vc.subFontFamily);

  const heroSize = baseSizePx * vc.heroScale;
  const subSize = Math.max(10, heroSize * 0.27 * vc.subScale);
  const footerSize = Math.max(10, heroSize * 0.24 * vc.footerScale);
  const gapPx = Math.max(4, 10 * textScale * vc.lineGapScale);
  const strokePx = Math.max(1, 2.2 * textScale * vc.strokeScale);
  const ornScale = vc.ornamentScale;
  const spread = vc.brushSpread;

  const animStyle: React.CSSProperties = {
    animationDuration: `${animDurationMs}ms`,
    animationDelay: `${animDelayMs}ms`,
  };

  const crispInkShadow = `0 ${Math.max(1.5, 3 * textScale).toFixed(1)}px 0 ${outlineColor}`;

  const renderPoster = (): React.ReactNode => {
    switch (vipEffect) {
      case 'ribbon_brush_banner': {
        return (
          <div className="relative inline-flex flex-col items-center justify-center max-w-[92%] select-none">
            {vc.showSecondaryDecor && parts.sub && (
              <div
                style={{
                  fontFamily: subFontCss,
                  fontSize: `${subSize}px`,
                  letterSpacing: `${vc.subTrackingEm}em`,
                  color: mainColor,
                  marginBottom: `${gapPx * 0.8}px`,
                }}
                className="font-extrabold uppercase opacity-95 text-center leading-tight"
              >
                {parts.sub}
              </div>
            )}
            <div
              className="relative inline-flex items-center justify-center"
              style={{ transform: `rotate(${vc.tiltDeg}deg)` }}
            >
              {vc.showPrimaryDecor && (
                <svg
                  viewBox="0 0 560 150"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 w-full h-full"
                  style={{
                    transform: `scaleX(${(1.22 * spread).toFixed(2)}) scaleY(${(1.18 * ornScale).toFixed(2)})`,
                  }}
                >
                  <path
                    d="M16,58 C120,24 390,14 544,44 C530,68 552,92 522,118 C390,136 140,128 24,112 C42,88 8,74 16,58 Z"
                    fill={accentColor}
                  />
                  <path
                    d="M50,118 C175,134 370,138 510,120"
                    stroke={secondaryColor}
                    strokeWidth="6"
                    strokeLinecap="round"
                    fill="none"
                    opacity="0.9"
                  />
                </svg>
              )}
              <span
                className="relative z-10 px-6 py-1 text-center leading-[1.04]"
                style={{
                  fontFamily: heroFontCss,
                  fontWeight: vc.heroFontWeight,
                  fontSize: `${heroSize}px`,
                  color: mainColor,
                  textShadow: crispInkShadow,
                }}
              >
                {formatCasing(parts.hero || parts.full, vc.heroUppercase)}
              </span>
            </div>
          </div>
        );
      }

      case 'swiss_diagonal_slanted': {
        return (
          <div
            className="inline-flex flex-col items-center justify-center max-w-[92%] select-none"
            style={{ transform: `skewX(${vc.skewDeg}deg)`, gap: `${gapPx}px` }}
          >
            {parts.sub && (
              <div className="inline-flex items-center gap-3">
                {vc.showPrimaryDecor && (
                  <span
                    style={{
                      width: `${Math.round(44 * textScale * ornScale)}px`,
                      height: `${Math.max(2, 4 * strokePx)}px`,
                      backgroundColor: accentColor,
                    }}
                  />
                )}
                <span
                  style={{
                    fontFamily: subFontCss,
                    fontSize: `${subSize * 1.15}px`,
                    letterSpacing: `${vc.subTrackingEm}em`,
                    color: mainColor,
                  }}
                  className="font-bold uppercase leading-none"
                >
                  {parts.sub}
                </span>
                {vc.showSecondaryDecor && (
                  <span
                    style={{
                      width: `${Math.round(44 * textScale * ornScale)}px`,
                      height: `${Math.max(2, 4 * strokePx)}px`,
                      backgroundColor: secondaryColor,
                    }}
                  />
                )}
              </div>
            )}
            <div className="inline-flex items-center gap-4">
              <span
                className="text-center leading-[1.02]"
                style={{
                  fontFamily: heroFontCss,
                  fontWeight: vc.heroFontWeight,
                  fontSize: `${heroSize}px`,
                  color: mainColor,
                  textShadow: crispInkShadow,
                }}
              >
                {formatCasing(parts.hero || parts.full, vc.heroUppercase)}
              </span>
              {vc.showSecondaryDecor && (
                <span
                  aria-hidden="true"
                  style={{
                    width: `${Math.max(6, 12 * textScale * ornScale)}px`,
                    height: `${Math.max(24, heroSize * 0.72)}px`,
                    background: `linear-gradient(180deg, ${accentColor} 0%, ${secondaryColor} 100%)`,
                  }}
                />
              )}
            </div>
          </div>
        );
      }

      case 'cathedral_didone_crest': {
        return (
          <div className="inline-flex flex-col items-center justify-center max-w-[92%] select-none" style={{ gap: `${gapPx}px` }}>
            {vc.showPrimaryDecor && (
              <div className="flex items-center gap-3">
                <span style={{ width: `${56 * textScale * ornScale}px`, height: `${Math.max(1, strokePx * 0.8)}px`, backgroundColor: accentColor }} />
                <span
                  style={{
                    width: `${10 * textScale * ornScale}px`,
                    height: `${10 * textScale * ornScale}px`,
                    backgroundColor: accentColor,
                    transform: 'rotate(45deg)',
                  }}
                />
                <span style={{ width: `${56 * textScale * ornScale}px`, height: `${Math.max(1, strokePx * 0.8)}px`, backgroundColor: accentColor }} />
              </div>
            )}
            {parts.top && (
              <div
                style={{
                  fontFamily: subFontCss,
                  fontSize: `${subSize}px`,
                  letterSpacing: `${vc.subTrackingEm}em`,
                  color: accentColor,
                }}
                className="font-semibold uppercase text-center leading-tight"
              >
                {parts.top}
              </div>
            )}
            <div className="inline-flex items-center justify-center gap-4">
              {vc.showPrimaryDecor && (
                <span style={{ width: `${Math.max(2, strokePx)}px`, height: `${heroSize * 0.78}px`, backgroundColor: accentColor }} />
              )}
              <span
                className="text-center leading-[1.04]"
                style={{
                  fontFamily: heroFontCss,
                  fontWeight: vc.heroFontWeight,
                  fontSize: `${heroSize}px`,
                  color: mainColor,
                  textShadow: crispInkShadow,
                }}
              >
                {formatCasing(parts.hero || parts.full, vc.heroUppercase)}
              </span>
              {vc.showPrimaryDecor && (
                <span style={{ width: `${Math.max(2, strokePx)}px`, height: `${heroSize * 0.78}px`, backgroundColor: accentColor }} />
              )}
            </div>
            {vc.showSecondaryDecor && parts.footer && (
              <div
                style={{
                  fontFamily: subFontCss,
                  fontSize: `${footerSize}px`,
                  letterSpacing: `${vc.subTrackingEm}em`,
                  color: mainColor,
                }}
                className="uppercase opacity-90 text-center"
              >
                {parts.footer}
              </div>
            )}
          </div>
        );
      }

      case 'concert_3d_extrude': {
        const extrudeCss = build3dExtrudeShadow(vc.extrudeDepth, vc.extrudeDirection, outlineColor, textScale);
        return (
          <div
            className="inline-flex flex-col items-center justify-center max-w-[92%] select-none"
            style={{ transform: `rotate(${vc.tiltDeg}deg)`, gap: `${gapPx}px` }}
          >
            {parts.sub && (
              <div
                style={{
                  fontFamily: subFontCss,
                  fontSize: `${subSize * 1.05}px`,
                  letterSpacing: `${vc.subTrackingEm}em`,
                  backgroundColor: accentColor,
                  color: outlineColor,
                  padding: `${Math.max(3, 5 * textScale)}px ${Math.max(10, 18 * textScale)}px`,
                }}
                className="font-black uppercase leading-none"
              >
                {parts.sub}
              </div>
            )}
            <span
              className="text-center leading-[0.98]"
              style={{
                fontFamily: heroFontCss,
                fontWeight: vc.heroFontWeight,
                fontSize: `${heroSize}px`,
                color: mainColor,
                textShadow: extrudeCss,
                WebkitTextStroke: `${Math.max(1, 1.4 * textScale * vc.strokeScale)}px ${outlineColor}`,
              }}
            >
              {formatCasing(parts.hero || parts.full, vc.heroUppercase)}
            </span>
          </div>
        );
      }

      case 'minimalis_elegan_horizon': {
        const bLen = `${Math.round(18 * textScale * ornScale)}px`;
        const bThick = `${Math.max(1.5, strokePx)}px`;
        return (
          <div
            className="relative inline-flex flex-col items-center justify-center max-w-[90%] select-none"
            style={{
              padding: `${18 * textScale}px ${28 * textScale}px`,
              transform: `skewX(${vc.skewDeg}deg)`,
              gap: `${gapPx * 0.85}px`,
            }}
          >
            {vc.showCornerBracket && (
              <>
                <span aria-hidden="true" className="absolute top-0 left-0" style={{ width: bLen, height: bLen, borderTop: `${bThick} solid ${accentColor}`, borderLeft: `${bThick} solid ${accentColor}` }} />
                <span aria-hidden="true" className="absolute top-0 right-0" style={{ width: bLen, height: bLen, borderTop: `${bThick} solid ${accentColor}`, borderRight: `${bThick} solid ${accentColor}` }} />
                <span aria-hidden="true" className="absolute bottom-0 left-0" style={{ width: bLen, height: bLen, borderBottom: `${bThick} solid ${accentColor}`, borderLeft: `${bThick} solid ${accentColor}` }} />
                <span aria-hidden="true" className="absolute bottom-0 right-0" style={{ width: bLen, height: bLen, borderBottom: `${bThick} solid ${accentColor}`, borderRight: `${bThick} solid ${accentColor}` }} />
              </>
            )}
            <span
              className="text-center leading-[1.06]"
              style={{
                fontFamily: heroFontCss,
                fontWeight: vc.heroFontWeight,
                fontSize: `${heroSize}px`,
                color: mainColor,
              }}
            >
              {formatCasing(parts.hero || parts.full, vc.heroUppercase)}
            </span>
            {vc.showPrimaryDecor && (
              <div className="flex items-center gap-3 w-full justify-center">
                <span style={{ width: `${64 * textScale * ornScale}px`, height: '1px', backgroundColor: accentColor, opacity: 0.7 }} />
                {parts.sub && (
                  <span
                    style={{
                      fontFamily: subFontCss,
                      fontSize: `${subSize * 0.92}px`,
                      letterSpacing: `${vc.subTrackingEm}em`,
                      color: accentColor,
                    }}
                    className="uppercase font-medium whitespace-nowrap"
                  >
                    {parts.sub}
                  </span>
                )}
                <span style={{ width: `${64 * textScale * ornScale}px`, height: '1px', backgroundColor: accentColor, opacity: 0.7 }} />
              </div>
            )}
          </div>
        );
      }

      case 'geometric_slash_slanted': {
        return (
          <div
            className="inline-flex flex-col items-center justify-center max-w-[92%] select-none"
            style={{ transform: `skewX(${vc.skewDeg}deg)`, gap: `${gapPx}px` }}
          >
            <div className="inline-flex items-center gap-4">
              {vc.showPrimaryDecor && (
                <div className="inline-flex items-center gap-1.5" aria-hidden="true">
                  <span style={{ width: `${Math.max(4, 9 * textScale * ornScale)}px`, height: `${heroSize * 0.72}px`, backgroundColor: accentColor }} />
                  <span style={{ width: `${Math.max(3, 6 * textScale * ornScale)}px`, height: `${heroSize * 0.72}px`, backgroundColor: secondaryColor }} />
                </div>
              )}
              <span
                className="text-center leading-[1.02]"
                style={{
                  fontFamily: heroFontCss,
                  fontWeight: vc.heroFontWeight,
                  fontSize: `${heroSize}px`,
                  color: mainColor,
                  textShadow: crispInkShadow,
                }}
              >
                {formatCasing(parts.hero || parts.full, vc.heroUppercase)}
              </span>
            </div>
            {vc.showSecondaryDecor && parts.sub && (
              <div
                style={{
                  fontFamily: subFontCss,
                  fontSize: `${subSize}px`,
                  letterSpacing: `${vc.subTrackingEm}em`,
                  backgroundColor: accentColor,
                  color: outlineColor,
                  padding: `${Math.max(3, 5 * textScale)}px ${Math.max(12, 20 * textScale)}px`,
                }}
                className="font-extrabold uppercase leading-none"
              >
                {parts.sub}
              </div>
            )}
          </div>
        );
      }

      case 'script_frame_gold': {
        return (
          <div
            className="inline-flex flex-col items-center justify-center max-w-[90%] select-none"
            style={{
              border: vc.showPrimaryDecor ? `${Math.max(1.5, strokePx * 1.1)}px solid ${accentColor}` : 'none',
              borderRadius: `${Math.round(vc.frameRadiusPx * textScale)}px`,
              padding: `${Math.round(18 * textScale)}px ${Math.round(34 * textScale)}px`,
              gap: `${gapPx * 0.8}px`,
            }}
          >
            {parts.sub && (
              <span
                style={{
                  fontFamily: subFontCss,
                  fontSize: `${subSize * 0.95}px`,
                  letterSpacing: `${vc.subTrackingEm}em`,
                  color: accentColor,
                }}
                className="font-semibold uppercase text-center"
              >
                {parts.sub}
              </span>
            )}
            <span
              className="text-center leading-[1.08]"
              style={{
                fontFamily: heroFontCss,
                fontWeight: vc.heroFontWeight,
                fontSize: `${heroSize}px`,
                color: mainColor,
                textShadow: crispInkShadow,
              }}
            >
              {formatCasing(parts.hero || parts.full, vc.heroUppercase)}
            </span>
          </div>
        );
      }

      case 'bold_impact_split_band': {
        return (
          <div className="inline-flex flex-col items-center justify-center max-w-[92%] select-none" style={{ gap: `${gapPx * 0.85}px` }}>
            <div className="inline-flex items-center gap-4">
              {vc.showPrimaryDecor && (
                <span style={{ width: `${Math.round(52 * textScale * spread)}px`, height: `${Math.max(3, strokePx * 1.8)}px`, backgroundColor: accentColor }} />
              )}
              <span
                className="text-center leading-[0.95]"
                style={{
                  fontFamily: heroFontCss,
                  fontWeight: vc.heroFontWeight,
                  fontSize: `${heroSize}px`,
                  color: mainColor,
                  letterSpacing: '0.02em',
                  textShadow: crispInkShadow,
                }}
              >
                {formatCasing(parts.hero || parts.full, vc.heroUppercase)}
              </span>
              {vc.showPrimaryDecor && (
                <span style={{ width: `${Math.round(52 * textScale * spread)}px`, height: `${Math.max(3, strokePx * 1.8)}px`, backgroundColor: accentColor }} />
              )}
            </div>
            {vc.showSecondaryDecor && parts.sub && (
              <div
                style={{
                  fontFamily: subFontCss,
                  fontSize: `${subSize}px`,
                  letterSpacing: `${vc.subTrackingEm}em`,
                  backgroundColor: accentColor,
                  color: outlineColor,
                  padding: `${Math.max(3, 5 * textScale)}px ${Math.max(14, 24 * textScale)}px`,
                }}
                className="font-black uppercase leading-none"
              >
                {parts.sub}
              </div>
            )}
          </div>
        );
      }

      case 'classic_serif_cross': {
        const iconSize = Math.round(20 * textScale * ornScale);
        return (
          <div className="inline-flex flex-col items-center justify-center max-w-[90%] select-none" style={{ gap: `${gapPx}px` }}>
            {parts.sub && (
              <span
                style={{
                  fontFamily: subFontCss,
                  fontSize: `${subSize * 1.05}px`,
                  letterSpacing: `${vc.subTrackingEm}em`,
                  color: mainColor,
                }}
                className="uppercase font-semibold opacity-95 text-center"
              >
                {parts.sub}
              </span>
            )}
            {vc.showPrimaryDecor && (
              <div className="flex items-center gap-3">
                <span style={{ width: `${Math.round(64 * textScale * ornScale)}px`, height: `${Math.max(1, strokePx * 0.7)}px`, backgroundColor: accentColor }} />
                {vc.dividerIcon === 'cross' && (
                  <svg width={iconSize} height={iconSize} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M12 2V22M6 8.5H18" stroke={accentColor} strokeWidth="2.4" strokeLinecap="round" />
                  </svg>
                )}
                {vc.dividerIcon === 'diamond' && (
                  <span
                    style={{
                      width: `${Math.round(10 * textScale * ornScale)}px`,
                      height: `${Math.round(10 * textScale * ornScale)}px`,
                      backgroundColor: accentColor,
                      transform: 'rotate(45deg)',
                    }}
                  />
                )}
                <span style={{ width: `${Math.round(64 * textScale * ornScale)}px`, height: `${Math.max(1, strokePx * 0.7)}px`, backgroundColor: accentColor }} />
              </div>
            )}
            <span
              className="text-center leading-[1.06]"
              style={{
                fontFamily: heroFontCss,
                fontWeight: vc.heroFontWeight,
                fontSize: `${heroSize}px`,
                color: accentColor,
                textShadow: crispInkShadow,
              }}
            >
              {formatCasing(parts.hero || parts.full, vc.heroUppercase)}
            </span>
          </div>
        );
      }

      case 'orbit_swoosh_clean': {
        return (
          <div className="relative inline-flex flex-col items-center justify-center max-w-[92%] select-none py-4 px-8">
            {vc.showPrimaryDecor && (
              <svg
                viewBox="0 0 560 200"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 w-full h-full"
                style={{
                  transform: `rotate(${vc.orbitRotateDeg}deg) scale(${ornScale.toFixed(2)})`,
                }}
              >
                <ellipse
                  cx="280"
                  cy="100"
                  rx="258"
                  ry="74"
                  fill="none"
                  stroke={accentColor}
                  strokeWidth={Math.max(2, 3.2 * vc.strokeScale)}
                />
                <circle cx="496" cy="54" r="6" fill={secondaryColor} />
              </svg>
            )}
            <span
              className="relative z-10 text-center leading-[1.02]"
              style={{
                fontFamily: heroFontCss,
                fontWeight: vc.heroFontWeight,
                fontSize: `${heroSize}px`,
                color: mainColor,
                textShadow: crispInkShadow,
              }}
            >
              {formatCasing(parts.hero || parts.full, vc.heroUppercase)}
            </span>
            {vc.showSecondaryDecor && parts.sub && (
              <span
                className="relative z-10 mt-2 rounded-full font-bold uppercase leading-none"
                style={{
                  fontFamily: subFontCss,
                  fontSize: `${subSize * 0.92}px`,
                  letterSpacing: `${vc.subTrackingEm}em`,
                  backgroundColor: accentColor,
                  color: outlineColor,
                  padding: `${Math.max(3, 5 * textScale)}px ${Math.max(12, 18 * textScale)}px`,
                }}
              >
                {parts.sub}
              </span>
            )}
          </div>
        );
      }

      case 'worship_crown_banner': {
        const crownEl = vc.showPrimaryDecor ? (
          <svg
            width={Math.round(44 * textScale * ornScale)}
            height={Math.round(32 * textScale * ornScale)}
            viewBox="0 0 48 34"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <path
              d="M4 28L8 10L17 19L24 5L31 19L40 10L44 28H4Z"
              fill={accentColor}
            />
            <rect x="4" y="30" width="40" height="3" rx="1.5" fill={accentColor} />
          </svg>
        ) : null;

        return (
          <div className="inline-flex flex-col items-center justify-center max-w-[92%] select-none" style={{ gap: `${gapPx * 0.85}px` }}>
            {vc.crownPosition === 'center' && crownEl}
            <div className="inline-flex items-center justify-center gap-3">
              {vc.crownPosition === 'left' && crownEl}
              <span
                className="text-center leading-[1.03]"
                style={{
                  fontFamily: heroFontCss,
                  fontWeight: vc.heroFontWeight,
                  fontSize: `${heroSize}px`,
                  color: mainColor,
                  textShadow: crispInkShadow,
                }}
              >
                {formatCasing(parts.hero || parts.full, vc.heroUppercase)}
              </span>
              {vc.crownPosition === 'right' && crownEl}
            </div>
            {vc.showSecondaryDecor && parts.sub && (
              <div
                style={{
                  fontFamily: subFontCss,
                  fontSize: `${subSize}px`,
                  letterSpacing: `${vc.subTrackingEm}em`,
                  backgroundColor: accentColor,
                  color: outlineColor,
                  padding: `${Math.max(3, 5 * textScale)}px ${Math.max(14, 24 * textScale)}px`,
                }}
                className="font-bold uppercase leading-none"
              >
                {parts.sub}
              </div>
            )}
          </div>
        );
      }

      case 'circle_crest_modern': {
        const ringPad = Math.round(28 * textScale * ornScale);
        return (
          <div
            className="relative inline-flex flex-col items-center justify-center select-none text-center"
            style={{
              minWidth: `${Math.round(290 * textScale * ornScale)}px`,
              padding: `${ringPad}px ${Math.round(36 * textScale * ornScale)}px`,
              borderRadius: '9999px',
              border: vc.showPrimaryDecor ? `${Math.max(1.5, strokePx * 1.1)}px solid ${accentColor}` : 'none',
              outline: vc.showSecondaryDecor ? `${Math.max(1, strokePx * 0.6)}px solid ${accentColor}` : 'none',
              outlineOffset: `${Math.max(4, 6 * textScale)}px`,
              gap: `${gapPx * 0.65}px`,
            }}
          >
            {vc.showPrimaryDecor && (
              <svg width={Math.round(20 * textScale * ornScale)} height={Math.round(20 * textScale * ornScale)} viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 2V22M6 8.5H18" stroke={accentColor} strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            )}
            {parts.top && (
              <span
                style={{
                  fontFamily: subFontCss,
                  fontSize: `${subSize * 0.9}px`,
                  letterSpacing: `${vc.subTrackingEm}em`,
                  color: accentColor,
                }}
                className="font-bold uppercase leading-none"
              >
                {parts.top}
              </span>
            )}
            <span
              className="leading-[1.02]"
              style={{
                fontFamily: heroFontCss,
                fontWeight: vc.heroFontWeight,
                fontSize: `${heroSize * 0.92}px`,
                color: mainColor,
                textShadow: crispInkShadow,
              }}
            >
              {formatCasing(parts.hero || parts.full, vc.heroUppercase)}
            </span>
            {parts.footer && (
              <span
                style={{
                  fontFamily: subFontCss,
                  fontSize: `${footerSize * 0.92}px`,
                  letterSpacing: `${vc.subTrackingEm}em`,
                  color: mainColor,
                }}
                className="uppercase opacity-90 leading-none"
              >
                {parts.footer}
              </span>
            )}
          </div>
        );
      }

      case 'elegant_script_diamond': {
        const dSize = `${Math.round(12 * textScale * ornScale)}px`;
        return (
          <div className="inline-flex flex-col items-center justify-center max-w-[92%] select-none" style={{ gap: `${gapPx * 0.75}px` }}>
            {parts.sub && (
              <span
                style={{
                  fontFamily: subFontCss,
                  fontSize: `${subSize * 0.9}px`,
                  letterSpacing: `${vc.subTrackingEm}em`,
                  color: accentColor,
                }}
                className="uppercase font-semibold text-center"
              >
                {parts.sub}
              </span>
            )}
            <div className="inline-flex items-center justify-center gap-4">
              {vc.showPrimaryDecor && (
                <div className="inline-flex items-center gap-2" aria-hidden="true">
                  <span style={{ width: `${Math.round(42 * textScale * ornScale)}px`, height: '1px', backgroundColor: accentColor }} />
                  <span style={{ width: dSize, height: dSize, backgroundColor: accentColor, transform: 'rotate(45deg)' }} />
                </div>
              )}
              <span
                className="text-center leading-[1.08]"
                style={{
                  fontFamily: heroFontCss,
                  fontWeight: vc.heroFontWeight,
                  fontSize: `${heroSize}px`,
                  color: mainColor,
                  textShadow: crispInkShadow,
                }}
              >
                {formatCasing(parts.hero || parts.full, vc.heroUppercase)}
              </span>
              {vc.showPrimaryDecor && (
                <div className="inline-flex items-center gap-2" aria-hidden="true">
                  <span style={{ width: dSize, height: dSize, backgroundColor: accentColor, transform: 'rotate(45deg)' }} />
                  <span style={{ width: `${Math.round(42 * textScale * ornScale)}px`, height: '1px', backgroundColor: accentColor }} />
                </div>
              )}
            </div>
          </div>
        );
      }

      case 'grunge_brush_double': {
        return (
          <div
            className="inline-flex flex-col items-center justify-center max-w-[92%] select-none"
            style={{ transform: `rotate(${vc.tiltDeg}deg)`, gap: `${gapPx * 0.85}px` }}
          >
            {parts.sub && (
              <div
                className="px-6 py-1.5 font-extrabold uppercase leading-none"
                style={{
                  fontFamily: subFontCss,
                  fontSize: `${subSize * 1.05}px`,
                  letterSpacing: `${vc.subTrackingEm}em`,
                  backgroundColor: secondaryColor,
                  color: mainColor,
                  clipPath: 'polygon(2% 8%, 98% 0%, 100% 90%, 0% 100%)',
                }}
              >
                {parts.sub}
              </div>
            )}
            <div
              className="px-8 py-2"
              style={{
                backgroundColor: vc.showPrimaryDecor ? accentColor : 'transparent',
                clipPath: vc.showPrimaryDecor
                  ? 'polygon(0% 10%, 99% 0%, 97% 92%, 2% 100%)'
                  : undefined,
                transform: `scaleX(${Math.max(0.95, spread * 0.96).toFixed(2)})`,
              }}
            >
              <span
                className="text-center leading-[1.02] block"
                style={{
                  fontFamily: heroFontCss,
                  fontWeight: vc.heroFontWeight,
                  fontSize: `${heroSize * 0.95}px`,
                  color: vc.showPrimaryDecor ? outlineColor : mainColor,
                }}
              >
                {formatCasing(parts.hero || parts.full, vc.heroUppercase)}
              </span>
            </div>
          </div>
        );
      }

      case 'futuristic_clean_horizon': {
        const lineW = `${Math.round(92 * textScale * ornScale)}px`;
        return (
          <div className="inline-flex flex-col items-center justify-center max-w-[92%] select-none" style={{ gap: `${gapPx}px` }}>
            {vc.showPrimaryDecor && (
              <div className="flex items-center justify-center gap-3">
                <span
                  style={{
                    width: lineW,
                    height: `${Math.max(1.5, strokePx * 0.9)}px`,
                    background: `linear-gradient(90deg, transparent, ${accentColor})`,
                  }}
                />
                <svg
                  width={Math.round(28 * textScale * ornScale)}
                  height={Math.round(28 * textScale * ornScale)}
                  viewBox="0 0 28 28"
                  fill="none"
                  aria-hidden="true"
                  style={{
                    filter: vc.crossGlowPx > 0 ? `drop-shadow(0 0 ${Math.round(vc.crossGlowPx * 0.5)}px ${accentColor})` : undefined,
                  }}
                >
                  <path d="M14 2V26M6 10H22" stroke={accentColor} strokeWidth="2.4" strokeLinecap="round" />
                </svg>
                <span
                  style={{
                    width: lineW,
                    height: `${Math.max(1.5, strokePx * 0.9)}px`,
                    background: `linear-gradient(90deg, ${accentColor}, transparent)`,
                  }}
                />
              </div>
            )}
            <span
              className="text-center leading-[1.03]"
              style={{
                fontFamily: heroFontCss,
                fontWeight: vc.heroFontWeight,
                fontSize: `${heroSize}px`,
                color: mainColor,
                letterSpacing: '0.04em',
                textShadow: crispInkShadow,
              }}
            >
              {formatCasing(parts.hero || parts.full, vc.heroUppercase)}
            </span>
            {vc.showSecondaryDecor && parts.sub && (
              <div className="flex items-center gap-3">
                <span style={{ width: `${Math.round(32 * textScale * ornScale)}px`, height: '2px', backgroundColor: secondaryColor }} />
                <span
                  style={{
                    fontFamily: subFontCss,
                    fontSize: `${subSize * 0.95}px`,
                    letterSpacing: `${vc.subTrackingEm}em`,
                    color: accentColor,
                  }}
                  className="uppercase font-semibold"
                >
                  {parts.sub}
                </span>
                <span style={{ width: `${Math.round(32 * textScale * ornScale)}px`, height: '2px', backgroundColor: secondaryColor }} />
              </div>
            )}
          </div>
        );
      }

      case 'nature_dual_script': {
        return (
          <div className="inline-flex flex-col items-center justify-center max-w-[92%] select-none" style={{ gap: `${gapPx * 0.8}px` }}>
            {parts.top && (
              <span
                style={{
                  fontFamily: heroFontCss,
                  fontWeight: vc.heroFontWeight,
                  fontSize: `${heroSize * 0.62}px`,
                  color: mainColor,
                  letterSpacing: '0.08em',
                  textShadow: crispInkShadow,
                }}
                className="uppercase text-center leading-none"
              >
                {formatCasing(parts.top, vc.heroUppercase)}
              </span>
            )}
            <span
              className="text-center leading-[1.04]"
              style={{
                fontFamily: subFontCss,
                fontSize: `${heroSize * 1.05 * vc.subScale}px`,
                color: accentColor,
                textShadow: crispInkShadow,
              }}
            >
              {parts.hero || parts.full}
            </span>
            {vc.showPrimaryDecor && parts.footer && (
              <span
                className="rounded-full font-bold uppercase leading-none"
                style={{
                  fontFamily: heroFontCss,
                  fontSize: `${footerSize * 1.02}px`,
                  letterSpacing: `${vc.subTrackingEm}em`,
                  backgroundColor: secondaryColor,
                  color: outlineColor,
                  padding: `${Math.max(4, 6 * textScale)}px ${Math.max(16, 26 * textScale)}px`,
                }}
              >
                {parts.footer}
              </span>
            )}
          </div>
        );
      }
    }
  };

  return (
    <div
      data-vip-effect={vipEffect}
      className={`w-full flex items-center justify-center ${animClass}`}
      style={animStyle}
    >
      {renderPoster()}
    </div>
  );
};
