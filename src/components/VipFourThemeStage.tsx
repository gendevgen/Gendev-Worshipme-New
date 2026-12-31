import React from 'react';
import type { SlideContent, TypographyConfig } from '@/src/types';
import { splitVipTwoLines, type VipFourEffect } from '@/src/utils/vipFourThemes';

interface VipFourThemeStageProps {
  effect: VipFourEffect;
  slide: SlideContent;
  typography: TypographyConfig;
  scale: number;
  designWidth?: number;
  /** Optional explicit text override for live Canva preview testing */
  overrideText?: string;
}

function clampHex(input: string | undefined, fallback: string): string {
  if (!input || typeof input !== 'string') return fallback;
  const trimmed = input.trim();
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed)
    ? trimmed
    : fallback;
}

function darkenHex(hex: string, factor = 0.62): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.slice(0, 6);
  const n = parseInt(full, 16);
  if (!Number.isFinite(n)) return '#3b0a0a';
  const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((n & 255) * factor)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function buildExtrude3dShadow(
  topColor: string,
  deepColor: string,
  scale: number,
  depthPx = 11
): string {
  const steps = Math.max(5, Math.min(14, Math.round(depthPx)));
  const layers: string[] = [];
  for (let i = 1; i <= steps; i++) {
    const pxX = Number((i * 0.85 * scale).toFixed(2));
    const pxY = Number((i * 1.15 * scale).toFixed(2));
    const useColor = i <= Math.ceil(steps * 0.45) ? topColor : deepColor;
    layers.push(`${pxX}px ${pxY}px 0px ${useColor}`);
  }
  layers.push(
    `${Number((steps * 0.9 * scale).toFixed(2))}px ${Number((steps * 1.35 * scale).toFixed(2))}px ${Number(
      Math.max(4, 22 * scale).toFixed(1)
    )}px rgba(0,0,0,0.82)`
  );
  return layers.join(', ');
}

/**
 * Dedicated pixel-faithful visual renderer for the 4 Signature VIP Themes.
 * Scales identically across Theme Gallery thumbnails, Canva Editor, Preview, Live, and Projector.
 */
export function VipFourThemeStage({
  effect,
  slide,
  typography,
  scale,
  designWidth = 1920,
  overrideText,
}: VipFourThemeStageProps) {
  const sourceText = overrideText !== undefined ? overrideText : slide.text || '';
  const { line1: raw1, line2: raw2 } = splitVipTwoLines(
    sourceText,
    overrideText !== undefined ? undefined : slide.lines
  );
  if (!raw1 && !raw2) return null;

  const baseSizeDesign = Math.max(42, Math.min(220, typography.manualFontSize || typography.maxFontSize || 144));
  const l1Scale = Math.max(0.4, Math.min(2.2, typography.vipLine1Scale ?? 1));
  const l2Scale = Math.max(0.4, Math.min(2.2, typography.vipLine2Scale ?? 1));
  const offsetYPx = Math.round((typography.vipOffsetY ?? 0) * scale);

  // Responsive width safety so long worship lines never clip outside the 16:9 canvas
  const maxSafeW = designWidth * Math.min(0.98, Math.max(0.55, (typography.maxWidthPct ?? 94) / 100));
  const fitRatio = (text: string, targetDesignPx: number, charWidthFactor: number): number => {
    if (!text) return 1;
    const est = text.length * targetDesignPx * charWidthFactor;
    return est > maxSafeW ? Math.max(0.32, maxSafeW / est) : 1;
  };

  const primaryColor = clampHex(typography.textColor, '#FFFFFF');
  const secondaryColor = clampHex(
    typography.vipSecondaryColor,
    effect === 'vip_swiss_slanted' ? '#FFFFFF' : primaryColor
  );
  const accentColor = clampHex(typography.accentColor, '#FACC15');
  const bandColor = clampHex(
    typography.vipBandColor,
    effect === 'vip_ribbon_brush'
      ? '#C80E0E'
      : effect === 'vip_concert_3d_block'
      ? '#92400E'
      : '#FFFFFF'
  );

  // ──────────────────────────────────────────────────────────────────────────
  // VIP 1 — Pita Kapsul + Kuas Kontras (Ribbon Brush)
  // ──────────────────────────────────────────────────────────────────────────
  if (effect === 'vip_ribbon_brush') {
    const l1Design = baseSizeDesign * 1.48 * l1Scale;
    const l2Design = baseSizeDesign * 0.96 * l2Scale;
    const l1Px = Math.max(12, Math.round(l1Design * fitRatio(raw1, l1Design, 0.5) * scale));
    const l2Px = Math.max(9, Math.round(l2Design * fitRatio(raw2, l2Design, 0.48) * scale));
    const deepBand = darkenHex(bandColor, 0.64);
    const padX = Math.max(12, Math.round(78 * scale));
    const padY = Math.max(4, Math.round(28 * scale));

    return (
      <div
        className="relative w-full h-full flex flex-col items-center justify-center select-none pointer-events-none"
        style={{ transform: offsetYPx !== 0 ? `translateY(${offsetYPx}px)` : undefined }}
      >
        <div
          className="relative flex flex-col items-center justify-center max-w-[96%]"
          style={{ transform: 'rotate(-4deg)' }}
        >
          {/* LINE 1: Torn crimson dry-brush ribbon banner + gold edge trim + bold Kaushan Script */}
          <div
            className="relative inline-flex items-center justify-center max-w-full"
            style={{
              padding: `${padY}px ${padX}px`,
            }}
          >
            {/* Realistic torn-edge SVG brush stroke behind text */}
            <svg
              aria-hidden="true"
              viewBox="0 0 1000 220"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full overflow-visible"
              style={{
                filter: `drop-shadow(0 ${Math.max(2, Math.round(12 * scale))}px ${Math.max(
                  4,
                  Math.round(24 * scale)
                )}px rgba(0,0,0,0.62))`,
              }}
            >
              <defs>
                <linearGradient id="vip-ribbon-grad" x1="0%" y1="0%" x2="100%" y2="10%">
                  <stop offset="0%" stopColor={deepBand} />
                  <stop offset="22%" stopColor={bandColor} />
                  <stop offset="78%" stopColor={bandColor} />
                  <stop offset="100%" stopColor={deepBand} />
                </linearGradient>
              </defs>
              {/* Top golden dry-brush trim stroke */}
              <path
                d="M78,18 C280,5 640,3 935,14 L922,26 C645,17 285,18 68,30 Z"
                fill={accentColor}
                opacity="0.92"
              />
              {/* Main jagged torn crimson brush body */}
              <path
                d="M28,42 L95,31 L62,25 L940,18 L975,28 L926,44 L988,58 L938,76 L996,98 L952,118 L990,142 L932,162 L968,182 L895,194 L938,204 L118,210 L58,198 L92,182 L16,164 L54,142 L4,118 L48,96 L12,74 L60,56 Z"
                fill="url(#vip-ribbon-grad)"
              />
              {/* Bottom-left subtle golden edge trim */}
              <path
                d="M42,202 C220,210 460,214 680,206 L670,215 C450,221 215,219 36,210 Z"
                fill={accentColor}
                opacity="0.88"
              />
            </svg>

            <span
              data-vip-layer="line1"
              className="relative z-10 whitespace-nowrap leading-[1.05]"
              style={{
                fontFamily: "'Kaushan Script', 'Dancing Script', cursive",
                fontWeight: 700,
                fontSize: `${l1Px}px`,
                color: primaryColor,
                textShadow: `0 ${Math.max(2, Math.round(9 * scale))}px ${Math.max(
                  4,
                  Math.round(22 * scale)
                )}px rgba(0,0,0,0.68), 0 ${Math.max(1, Math.round(2 * scale))}px 0px rgba(0,0,0,0.55)`,
              }}
            >
              {raw1}
            </span>
          </div>

          {/* LINE 2: Matching brush script + curved golden brush underline swash */}
          {raw2 && (
            <div
              className="relative inline-flex flex-col items-center max-w-full"
              style={{ marginTop: `${Math.max(2, Math.round(18 * scale))}px` }}
            >
              <span
                data-vip-layer="line2"
                className="whitespace-nowrap leading-[1.08]"
                style={{
                  fontFamily: "'Kaushan Script', 'Dancing Script', cursive",
                  fontWeight: 700,
                  fontSize: `${l2Px}px`,
                  color: secondaryColor,
                  textShadow: `0 ${Math.max(2, Math.round(6 * scale))}px ${Math.max(
                    4,
                    Math.round(20 * scale)
                  )}px rgba(0,0,0,0.9), 0 ${Math.max(1, Math.round(2 * scale))}px ${Math.max(
                    1,
                    Math.round(4 * scale)
                  )}px rgba(0,0,0,0.95)`,
                }}
              >
                {raw2}
              </span>
              <svg
                aria-hidden="true"
                viewBox="0 0 600 32"
                preserveAspectRatio="none"
                style={{
                  width: '92%',
                  height: `${Math.max(3, Math.round(18 * scale))}px`,
                  marginTop: `${Math.max(1, Math.round(4 * scale))}px`,
                  filter: `drop-shadow(0 ${Math.max(1, Math.round(3 * scale))}px ${Math.max(
                    2,
                    Math.round(8 * scale)
                  )}px rgba(0,0,0,0.75))`,
                }}
              >
                <path
                  d="M18,22 C160,6 390,4 584,13 C555,20 380,14 148,21 C88,24 42,27 18,22 Z"
                  fill={accentColor}
                />
              </svg>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ──────────────────────────────────────────────────────────────────────────
  // VIP 2 — Diagonal Split Kinetik (Swiss Slanted)
  // ──────────────────────────────────────────────────────────────────────────
  if (effect === 'vip_swiss_slanted') {
    const l1Design = baseSizeDesign * 1.72 * l1Scale;
    const l2Design = baseSizeDesign * 1.24 * l2Scale;
    const l1Px = Math.max(12, Math.round(l1Design * fitRatio(raw1, l1Design, 0.43) * scale));
    const l2Px = Math.max(10, Math.round(l2Design * fitRatio(raw2, l2Design, 0.43) * scale));
    const barH = Math.max(2.5, Math.round(16 * scale));
    const blockW = Math.max(6, Math.round(58 * scale));
    const blockH = Math.max(6, Math.round(48 * scale));

    return (
      <div
        className="relative w-full h-full flex flex-col items-center justify-center select-none pointer-events-none"
        style={{ transform: offsetYPx !== 0 ? `translateY(${offsetYPx}px)` : undefined }}
      >
        <div
          className="flex flex-col items-center justify-center max-w-[95%]"
          style={{ transform: 'rotate(-5deg)' }}
        >
          {/* Top diagonal speed bars */}
          <div
            className="w-full flex items-center justify-between"
            style={{
              gap: `${Math.max(4, Math.round(18 * scale))}px`,
              marginBottom: `${Math.max(2, Math.round(10 * scale))}px`,
            }}
          >
            <div
              style={{
                width: '46%',
                height: `${barH}px`,
                backgroundColor: bandColor,
                transform: 'skewX(-18deg)',
                boxShadow: `0 ${Math.max(1, Math.round(4 * scale))}px ${Math.max(
                  2,
                  Math.round(12 * scale)
                )}px rgba(0,0,0,0.65)`,
              }}
            />
            <div
              style={{
                width: '28%',
                height: `${Math.max(2, Math.round(barH * 0.72))}px`,
                backgroundColor: accentColor,
                transform: 'skewX(-18deg)',
                boxShadow: `0 ${Math.max(1, Math.round(4 * scale))}px ${Math.max(
                  2,
                  Math.round(12 * scale)
                )}px rgba(0,0,0,0.65)`,
              }}
            />
          </div>

          {/* LINE 1: Massive yellow slanted condensed impact */}
          <div data-vip-layer="line1" className="inline-flex items-center justify-center max-w-full">
            <span
              className="whitespace-nowrap leading-[0.94] tracking-[0.01em]"
              style={{
                fontFamily: "'Barlow Condensed', 'Oswald', 'Anton', sans-serif",
                fontWeight: 900,
                fontStyle: 'italic',
                fontSize: `${l1Px}px`,
                color: primaryColor,
                textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(
                  4,
                  Math.round(28 * scale)
                )}px rgba(0,0,0,0.82), ${Math.max(1, Math.round(3 * scale))}px ${Math.max(
                  1,
                  Math.round(4 * scale)
                )}px 0px rgba(0,0,0,0.6)`,
              }}
            >
              {raw1}
            </span>
          </div>

          {/* LINE 2: Split white slanted line with left white bar + right dual yellow accent blocks */}
          {raw2 && (
            <div
              data-vip-layer="line2"
              className="inline-flex flex-col items-end max-w-full"
              style={{ marginTop: `${Math.max(2, Math.round(10 * scale))}px` }}
            >
              <div
                className="flex items-center"
                style={{ gap: `${Math.max(4, Math.round(20 * scale))}px` }}
              >
                <div
                  className="shrink-0"
                  style={{
                    width: `${Math.max(16, Math.round(170 * scale))}px`,
                    height: `${Math.max(2, Math.round(barH * 0.95))}px`,
                    backgroundColor: bandColor,
                    transform: 'skewX(-18deg)',
                    boxShadow: `0 ${Math.max(1, Math.round(4 * scale))}px ${Math.max(
                      2,
                      Math.round(12 * scale)
                    )}px rgba(0,0,0,0.65)`,
                  }}
                />
                <span
                  className="whitespace-nowrap leading-[0.96] tracking-[0.01em]"
                  style={{
                    fontFamily: "'Barlow Condensed', 'Oswald', 'Anton', sans-serif",
                    fontWeight: 900,
                    fontStyle: 'italic',
                    fontSize: `${l2Px}px`,
                    color: secondaryColor,
                    textShadow: `0 ${Math.max(2, Math.round(9 * scale))}px ${Math.max(
                      4,
                      Math.round(24 * scale)
                    )}px rgba(0,0,0,0.88), ${Math.max(1, Math.round(3 * scale))}px ${Math.max(
                      1,
                      Math.round(4 * scale)
                    )}px 0px rgba(0,0,0,0.62)`,
                  }}
                >
                  {raw2}
                </span>
                {/* Signature double yellow slanted blocks */}
                <div
                  aria-hidden="true"
                  className="flex items-end shrink-0"
                  style={{
                    gap: `${Math.max(2, Math.round(12 * scale))}px`,
                    marginTop: `${Math.max(1, Math.round(12 * scale))}px`,
                  }}
                >
                  {[0, 1].map((idx) => (
                    <span
                      key={idx}
                      style={{
                        display: 'inline-block',
                        width: `${blockW}px`,
                        height: `${blockH}px`,
                        backgroundColor: accentColor,
                        transform: 'skewX(-18deg)',
                        boxShadow: `0 ${Math.max(1, Math.round(5 * scale))}px ${Math.max(
                          2,
                          Math.round(14 * scale)
                        )}px rgba(0,0,0,0.7)`,
                      }}
                    />
                  ))}
                </div>
              </div>
              {/* Bottom gold hairline bar */}
              <div
                style={{
                  width: '72%',
                  height: `${Math.max(1.5, Math.round(8 * scale))}px`,
                  marginTop: `${Math.max(2, Math.round(12 * scale))}px`,
                  backgroundColor: accentColor,
                  transform: 'skewX(-18deg)',
                  boxShadow: `0 ${Math.max(1, Math.round(4 * scale))}px ${Math.max(
                    2,
                    Math.round(12 * scale)
                  )}px rgba(0,0,0,0.6)`,
                }}
              />
            </div>
          )}
        </div>
      </div>
    );
  }

  // ──────────────────────────────────────────────────────────────────────────
  // VIP 3 — Serif Kemuliaan Berlapis (Cathedral Didone)
  // ──────────────────────────────────────────────────────────────────────────
  if (effect === 'vip_cathedral_didone') {
    const l1Design = baseSizeDesign * 1.66 * l1Scale;
    const l2Design = baseSizeDesign * 0.5 * l2Scale;
    const l1Px = Math.max(14, Math.round(l1Design * fitRatio(raw1, l1Design, 0.54) * scale));
    const l2Px = Math.max(7, Math.round(l2Design * fitRatio(raw2, l2Design, 0.76) * scale));
    const pillarH = Math.max(32, Math.round(360 * scale));
    const pillarW = Math.max(1.2, Math.round(3 * scale));
    const starSize = Math.max(9, Math.round(40 * scale));
    const bottomStarSize = Math.max(7, Math.round(32 * scale));

    const DiamondStar = ({ size }: { size: number }) => (
      <svg
        aria-hidden="true"
        viewBox="0 0 36 36"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          filter: `drop-shadow(0 0 ${Math.max(2, Math.round(8 * scale))}px ${accentColor})`,
        }}
      >
        <path
          d="M18 0 L22.5 13.5 L36 18 L22.5 22.5 L18 36 L13.5 22.5 L0 18 L13.5 13.5 Z"
          fill={accentColor}
        />
      </svg>
    );

    const sidePillar = (
      <div
        aria-hidden="true"
        className="flex flex-col items-center justify-center shrink-0"
        style={{ height: `${pillarH}px` }}
      >
        <div
          style={{
            flex: 1,
            width: `${pillarW}px`,
            background: `linear-gradient(to bottom, transparent, ${accentColor})`,
          }}
        />
        <div style={{ margin: `${Math.max(1, Math.round(6 * scale))}px 0` }}>
          <DiamondStar size={starSize} />
        </div>
        <div
          style={{
            flex: 1,
            width: `${pillarW}px`,
            background: `linear-gradient(to bottom, ${accentColor}, transparent)`,
          }}
        />
      </div>
    );

    return (
      <div
        className="relative w-full h-full flex flex-col items-center justify-center select-none pointer-events-none"
        style={{ transform: offsetYPx !== 0 ? `translateY(${offsetYPx}px)` : undefined }}
      >
        {/* Subtle warm cathedral halo behind the ivory serif */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 46% 52% at 50% 44%, rgba(253, 224, 71, 0.20) 0%, rgba(245, 158, 11, 0.08) 42%, transparent 72%)',
          }}
        />

        <div
          className="relative z-10 flex items-center justify-center w-full max-w-[96%]"
          style={{ gap: `${Math.max(6, Math.round(52 * scale))}px` }}
        >
          {sidePillar}

          <div className="flex flex-col items-center justify-center min-w-0 max-w-full">
            {/* LINE 1: Tall layered Didone cathedral serif */}
            <div data-vip-layer="line1" className="inline-flex items-center justify-center max-w-full">
              <span
                className="whitespace-nowrap leading-[0.98]"
                style={{
                  fontFamily: "'Bodoni Moda', 'Playfair Display', 'Cormorant Garamond', serif",
                  fontWeight: 700,
                  fontSize: `${l1Px}px`,
                  color: primaryColor,
                  letterSpacing: '-0.015em',
                  textShadow: `0 ${Math.max(1, Math.round(4 * scale))}px 0px rgba(120, 53, 15, 0.72), 0 ${Math.max(
                    2,
                    Math.round(8 * scale)
                  )}px 0px rgba(45, 12, 4, 0.65), 0 ${Math.max(4, Math.round(18 * scale))}px ${Math.max(
                    6,
                    Math.round(32 * scale)
                  )}px rgba(0,0,0,0.78)`,
                }}
              >
                {raw1}
              </span>
            </div>

            {/* LINE 2: Wide-tracked uppercase classical serif */}
            {raw2 && (
              <div
                data-vip-layer="line2"
                className="inline-flex items-center justify-center max-w-full"
                style={{ marginTop: `${Math.max(2, Math.round(22 * scale))}px` }}
              >
                <span
                  className="whitespace-nowrap uppercase leading-[1.2]"
                  style={{
                    fontFamily: "'Cinzel', 'Cormorant Garamond', serif",
                    fontWeight: 600,
                    fontSize: `${l2Px}px`,
                    color: secondaryColor,
                    letterSpacing: '0.28em',
                    textShadow: `0 ${Math.max(1, Math.round(4 * scale))}px ${Math.max(
                      3,
                      Math.round(14 * scale)
                    )}px rgba(0,0,0,0.85)`,
                  }}
                >
                  {raw2}
                </span>
              </div>
            )}

            {/* Bottom horizontal gold diamond ornament */}
            <div
              aria-hidden="true"
              className="flex items-center justify-center w-full"
              style={{
                marginTop: `${Math.max(3, Math.round(22 * scale))}px`,
                gap: `${Math.max(3, Math.round(14 * scale))}px`,
              }}
            >
              <div
                style={{
                  width: `${Math.max(20, Math.round(190 * scale))}px`,
                  height: `${Math.max(1, Math.round(2.5 * scale))}px`,
                  background: `linear-gradient(to right, transparent, ${accentColor})`,
                }}
              />
              <DiamondStar size={bottomStarSize} />
              <div
                style={{
                  width: `${Math.max(20, Math.round(190 * scale))}px`,
                  height: `${Math.max(1, Math.round(2.5 * scale))}px`,
                  background: `linear-gradient(to left, transparent, ${accentColor})`,
                }}
              />
            </div>
          </div>

          {sidePillar}
        </div>
      </div>
    );
  }

  // ──────────────────────────────────────────────────────────────────────────
  // VIP 4 — Blok 3D Panggung Konser (Offset Solid Shadow)
  // ──────────────────────────────────────────────────────────────────────────
  const l1Design = baseSizeDesign * 1.62 * l1Scale;
  const l2Design = baseSizeDesign * 1.46 * l2Scale;
  const l1Px = Math.max(12, Math.round(l1Design * fitRatio(raw1, l1Design, 0.46) * scale));
  const l2Px = Math.max(11, Math.round(l2Design * fitRatio(raw2, l2Design, 0.46) * scale));
  const shadow3d = buildExtrude3dShadow(accentColor, bandColor, scale, 13);

  return (
    <div
      className="relative w-full h-full flex flex-col items-center justify-center select-none pointer-events-none"
      style={{ transform: offsetYPx !== 0 ? `translateY(${offsetYPx}px)` : undefined }}
    >
      <div
        className="flex flex-col items-center justify-center max-w-[96%]"
        style={{ transform: 'rotate(-2deg)' }}
      >
        {/* Top concert laser gold bar */}
        <div
          aria-hidden="true"
          style={{
            width: '78%',
            minWidth: `${Math.max(50, Math.round(320 * scale))}px`,
            height: `${Math.max(1.5, Math.round(6 * scale))}px`,
            marginBottom: `${Math.max(3, Math.round(18 * scale))}px`,
            background: `linear-gradient(to right, transparent, ${accentColor} 18%, ${accentColor} 82%, transparent)`,
            borderRadius: '999px',
            boxShadow: `0 0 ${Math.max(2, Math.round(12 * scale))}px ${accentColor}`,
          }}
        />

        {/* LINE 1: Solid extruded white 3D concert block */}
        <div data-vip-layer="line1" className="inline-flex items-center justify-center max-w-full">
          <span
            className="whitespace-nowrap uppercase leading-[0.94] tracking-[0.02em]"
            style={{
              fontFamily: "'Barlow Condensed', 'Anton', 'Archivo Black', sans-serif",
              fontWeight: 900,
              fontStyle: 'italic',
              fontSize: `${l1Px}px`,
              color: primaryColor,
              transform: 'skewX(-6deg)',
              textShadow: shadow3d,
            }}
          >
            {raw1}
          </span>
        </div>

        {/* LINE 2 */}
        {raw2 && (
          <div
            data-vip-layer="line2"
            className="inline-flex items-center justify-center max-w-full"
            style={{ marginTop: `${Math.max(2, Math.round(8 * scale))}px` }}
          >
            <span
              className="whitespace-nowrap uppercase leading-[0.96] tracking-[0.02em]"
              style={{
                fontFamily: "'Barlow Condensed', 'Anton', 'Archivo Black', sans-serif",
                fontWeight: 900,
                fontStyle: 'italic',
                fontSize: `${l2Px}px`,
                color: secondaryColor,
                transform: 'skewX(-6deg)',
                textShadow: shadow3d,
              }}
            >
              {raw2}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
