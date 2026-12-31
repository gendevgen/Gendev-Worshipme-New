import React from 'react';
import type { SlideContent, TypographyConfig } from '@/src/types';
import { splitVipTwoLines, type VipFourEffect } from '@/src/utils/vipFourThemes';

interface VipFourThemeStageProps {
  effect: VipFourEffect;
  slide: SlideContent;
  typography: TypographyConfig;
  scale: number;
  designWidth?: number;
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

function buildExtrude3dShadow(topColor: string, deepColor: string, scale: number, depthPx = 13): string {
  const steps = Math.max(5, Math.min(14, Math.round(depthPx)));
  const layers: string[] = [];
  for (let i = 1; i <= steps; i++) {
    const pxX = Number((i * 0.85 * scale).toFixed(2));
    const pxY = Number((i * 1.15 * scale).toFixed(2));
    layers.push(`${pxX}px ${pxY}px 0px ${i <= Math.ceil(steps * 0.45) ? topColor : deepColor}`);
  }
  layers.push(
    `${Number((steps * 0.9 * scale).toFixed(2))}px ${Number((steps * 1.35 * scale).toFixed(2))}px ${Number(
      Math.max(4, 22 * scale).toFixed(1)
    )}px rgba(0,0,0,0.82)`
  );
  return layers.join(', ');
}

function DiamondStar({ size, color, scale }: { size: number; color: string; scale: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 36 36"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        filter: `drop-shadow(0 0 ${Math.max(2, Math.round(8 * scale))}px ${color})`,
      }}
    >
      <path d="M18 0 L22.5 13.5 L36 18 L22.5 22.5 L18 36 L13.5 22.5 L0 18 L13.5 13.5 Z" fill={color} />
    </svg>
  );
}

/**
 * Dedicated pixel-faithful renderer for all 16 Signature VIP Lyric Themes.
 * Identical scaling across Gallery Cards, Canva VIP Editor, Preview, Live, and Projector.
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

  const maxSafeW = designWidth * Math.min(0.98, Math.max(0.55, (typography.maxWidthPct ?? 94) / 100));
  const fitRatio = (text: string, targetDesignPx: number, charWidthFactor: number): number => {
    if (!text) return 1;
    const est = text.length * targetDesignPx * charWidthFactor;
    return est > maxSafeW ? Math.max(0.32, maxSafeW / est) : 1;
  };

  const primaryColor = clampHex(typography.textColor, '#FFFFFF');
  const secondaryColor = clampHex(typography.vipSecondaryColor, '#FFFFFF');
  const accentColor = clampHex(typography.accentColor, '#FACC15');
  const bandColor = clampHex(typography.vipBandColor, '#C80E0E');

  const wrap = (children: React.ReactNode) => (
    <div
      className="relative w-full h-full flex flex-col items-center justify-center select-none pointer-events-none"
      style={{ transform: offsetYPx !== 0 ? `translateY(${offsetYPx}px)` : undefined }}
    >
      {children}
    </div>
  );

  // ── VIP 1: Ribbon Brush ───────────────────────────────────────────────────
  if (effect === 'vip_ribbon_brush') {
    const l1D = baseSizeDesign * 1.48 * l1Scale;
    const l2D = baseSizeDesign * 0.96 * l2Scale;
    const l1Px = Math.max(12, Math.round(l1D * fitRatio(raw1, l1D, 0.5) * scale));
    const l2Px = Math.max(9, Math.round(l2D * fitRatio(raw2, l2D, 0.48) * scale));
    const deepBand = darkenHex(bandColor, 0.64);
    return wrap(
      <div className="relative flex flex-col items-center justify-center max-w-[96%]" style={{ transform: 'rotate(-4deg)' }}>
        <div className="relative inline-flex items-center justify-center max-w-full" style={{ padding: `${Math.max(4, Math.round(28 * scale))}px ${Math.max(12, Math.round(78 * scale))}px` }}>
          <svg aria-hidden="true" viewBox="0 0 1000 220" preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible" style={{ filter: `drop-shadow(0 ${Math.max(2, Math.round(12 * scale))}px ${Math.max(4, Math.round(24 * scale))}px rgba(0,0,0,0.62))` }}>
            <defs>
              <linearGradient id="vip-rib-1" x1="0%" y1="0%" x2="100%" y2="10%">
                <stop offset="0%" stopColor={deepBand} />
                <stop offset="22%" stopColor={bandColor} />
                <stop offset="78%" stopColor={bandColor} />
                <stop offset="100%" stopColor={deepBand} />
              </linearGradient>
            </defs>
            <path d="M78,18 C280,5 640,3 935,14 L922,26 C645,17 285,18 68,30 Z" fill={accentColor} opacity="0.92" />
            <path d="M28,42 L95,31 L62,25 L940,18 L975,28 L926,44 L988,58 L938,76 L996,98 L952,118 L990,142 L932,162 L968,182 L895,194 L938,204 L118,210 L58,198 L92,182 L16,164 L54,142 L4,118 L48,96 L12,74 L60,56 Z" fill="url(#vip-rib-1)" />
            <path d="M42,202 C220,210 460,214 680,206 L670,215 C450,221 215,219 36,210 Z" fill={accentColor} opacity="0.88" />
          </svg>
          <span data-vip-layer="line1" className="relative z-10 whitespace-nowrap leading-[1.05]" style={{ fontFamily: "'Kaushan Script', 'Dancing Script', cursive", fontWeight: 700, fontSize: `${l1Px}px`, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(9 * scale))}px ${Math.max(4, Math.round(22 * scale))}px rgba(0,0,0,0.68), 0 ${Math.max(1, Math.round(2 * scale))}px 0 rgba(0,0,0,0.55)` }}>{raw1}</span>
        </div>
        {raw2 && (
          <div className="relative inline-flex flex-col items-center max-w-full" style={{ marginTop: `${Math.max(2, Math.round(18 * scale))}px` }}>
            <span data-vip-layer="line2" className="whitespace-nowrap leading-[1.08]" style={{ fontFamily: "'Kaushan Script', 'Dancing Script', cursive", fontWeight: 700, fontSize: `${l2Px}px`, color: secondaryColor, textShadow: `0 ${Math.max(2, Math.round(6 * scale))}px ${Math.max(4, Math.round(20 * scale))}px rgba(0,0,0,0.9)` }}>{raw2}</span>
            <svg aria-hidden="true" viewBox="0 0 600 32" preserveAspectRatio="none" style={{ width: '92%', height: `${Math.max(3, Math.round(18 * scale))}px`, marginTop: `${Math.max(1, Math.round(4 * scale))}px` }}>
              <path d="M18,22 C160,6 390,4 584,13 C555,20 380,14 148,21 C88,24 42,27 18,22 Z" fill={accentColor} />
            </svg>
          </div>
        )}
      </div>
    );
  }

  // ── VIP 2: Swiss Slanted ──────────────────────────────────────────────────
  if (effect === 'vip_swiss_slanted') {
    const l1D = baseSizeDesign * 1.72 * l1Scale;
    const l2D = baseSizeDesign * 1.24 * l2Scale;
    const l1Px = Math.max(12, Math.round(l1D * fitRatio(raw1, l1D, 0.43) * scale));
    const l2Px = Math.max(10, Math.round(l2D * fitRatio(raw2, l2D, 0.43) * scale));
    const barH = Math.max(2.5, Math.round(16 * scale));
    return wrap(
      <div className="flex flex-col items-center justify-center max-w-[95%]" style={{ transform: 'rotate(-5deg)' }}>
        <div className="w-full flex items-center justify-between" style={{ gap: `${Math.max(4, Math.round(18 * scale))}px`, marginBottom: `${Math.max(2, Math.round(10 * scale))}px` }}>
          <div style={{ width: '46%', height: `${barH}px`, backgroundColor: bandColor, transform: 'skewX(-18deg)' }} />
          <div style={{ width: '28%', height: `${Math.max(2, Math.round(barH * 0.72))}px`, backgroundColor: accentColor, transform: 'skewX(-18deg)' }} />
        </div>
        <span data-vip-layer="line1" className="whitespace-nowrap leading-[0.94]" style={{ fontFamily: "'Barlow Condensed', 'Oswald', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l1Px}px`, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(28 * scale))}px rgba(0,0,0,0.82)` }}>{raw1}</span>
        {raw2 && (
          <div className="inline-flex flex-col items-end max-w-full" style={{ marginTop: `${Math.max(2, Math.round(10 * scale))}px` }}>
            <div className="flex items-center" style={{ gap: `${Math.max(4, Math.round(20 * scale))}px` }}>
              <div style={{ width: `${Math.max(16, Math.round(170 * scale))}px`, height: `${Math.max(2, Math.round(barH * 0.95))}px`, backgroundColor: bandColor, transform: 'skewX(-18deg)' }} />
              <span data-vip-layer="line2" className="whitespace-nowrap leading-[0.96]" style={{ fontFamily: "'Barlow Condensed', 'Oswald', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l2Px}px`, color: secondaryColor, textShadow: `0 ${Math.max(2, Math.round(9 * scale))}px ${Math.max(4, Math.round(24 * scale))}px rgba(0,0,0,0.88)` }}>{raw2}</span>
              <div aria-hidden="true" className="flex items-end shrink-0" style={{ gap: `${Math.max(2, Math.round(12 * scale))}px` }}>
                {[0, 1].map((i) => (
                  <span key={i} style={{ display: 'inline-block', width: `${Math.max(6, Math.round(58 * scale))}px`, height: `${Math.max(6, Math.round(48 * scale))}px`, backgroundColor: accentColor, transform: 'skewX(-18deg)' }} />
                ))}
              </div>
            </div>
            <div style={{ width: '72%', height: `${Math.max(1.5, Math.round(8 * scale))}px`, marginTop: `${Math.max(2, Math.round(12 * scale))}px`, backgroundColor: accentColor, transform: 'skewX(-18deg)' }} />
          </div>
        )}
      </div>
    );
  }

  // ── VIP 3: Cathedral Didone ───────────────────────────────────────────────
  if (effect === 'vip_cathedral_didone') {
    const l1D = baseSizeDesign * 1.66 * l1Scale;
    const l2D = baseSizeDesign * 0.5 * l2Scale;
    const l1Px = Math.max(14, Math.round(l1D * fitRatio(raw1, l1D, 0.54) * scale));
    const l2Px = Math.max(7, Math.round(l2D * fitRatio(raw2, l2D, 0.76) * scale));
    const pillar = (
      <div aria-hidden="true" className="flex flex-col items-center justify-center shrink-0" style={{ height: `${Math.max(32, Math.round(360 * scale))}px` }}>
        <div style={{ flex: 1, width: `${Math.max(1.2, Math.round(3 * scale))}px`, background: `linear-gradient(to bottom, transparent, ${accentColor})` }} />
        <div style={{ margin: `${Math.max(1, Math.round(6 * scale))}px 0` }}><DiamondStar size={Math.max(9, Math.round(40 * scale))} color={accentColor} scale={scale} /></div>
        <div style={{ flex: 1, width: `${Math.max(1.2, Math.round(3 * scale))}px`, background: `linear-gradient(to bottom, ${accentColor}, transparent)` }} />
      </div>
    );
    return wrap(
      <>
        <div aria-hidden="true" className="absolute inset-0" style={{ background: 'radial-gradient(ellipse 46% 52% at 50% 44%, rgba(253,224,71,0.22) 0%, rgba(245,158,11,0.08) 42%, transparent 72%)' }} />
        <div className="relative z-10 flex items-center justify-center w-full max-w-[96%]" style={{ gap: `${Math.max(6, Math.round(52 * scale))}px` }}>
          {pillar}
          <div className="flex flex-col items-center justify-center min-w-0 max-w-full">
            <span data-vip-layer="line1" className="whitespace-nowrap leading-[0.98]" style={{ fontFamily: "'Bodoni Moda', 'Playfair Display', serif", fontWeight: 700, fontSize: `${l1Px}px`, color: primaryColor, letterSpacing: '-0.015em', textShadow: `0 ${Math.max(1, Math.round(4 * scale))}px 0 rgba(120,53,15,0.72), 0 ${Math.max(2, Math.round(8 * scale))}px 0 rgba(45,12,4,0.65), 0 ${Math.max(4, Math.round(18 * scale))}px ${Math.max(6, Math.round(32 * scale))}px rgba(0,0,0,0.78)` }}>{raw1}</span>
            {raw2 && (
              <span data-vip-layer="line2" className="whitespace-nowrap uppercase leading-[1.2]" style={{ marginTop: `${Math.max(2, Math.round(22 * scale))}px`, fontFamily: "'Cinzel', 'Cormorant Garamond', serif", fontWeight: 600, fontSize: `${l2Px}px`, color: secondaryColor, letterSpacing: '0.28em', textShadow: `0 ${Math.max(1, Math.round(4 * scale))}px ${Math.max(3, Math.round(14 * scale))}px rgba(0,0,0,0.85)` }}>{raw2}</span>
            )}
            <div aria-hidden="true" className="flex items-center justify-center w-full" style={{ marginTop: `${Math.max(3, Math.round(22 * scale))}px`, gap: `${Math.max(3, Math.round(14 * scale))}px` }}>
              <div style={{ width: `${Math.max(20, Math.round(190 * scale))}px`, height: `${Math.max(1, Math.round(2.5 * scale))}px`, background: `linear-gradient(to right, transparent, ${accentColor})` }} />
              <DiamondStar size={Math.max(7, Math.round(32 * scale))} color={accentColor} scale={scale} />
              <div style={{ width: `${Math.max(20, Math.round(190 * scale))}px`, height: `${Math.max(1, Math.round(2.5 * scale))}px`, background: `linear-gradient(to left, transparent, ${accentColor})` }} />
            </div>
          </div>
          {pillar}
        </div>
      </>
    );
  }

  // ── VIP 4: Concert 3D Block ───────────────────────────────────────────────
  if (effect === 'vip_concert_3d_block') {
    const l1D = baseSizeDesign * 1.62 * l1Scale;
    const l2D = baseSizeDesign * 1.46 * l2Scale;
    const l1Px = Math.max(12, Math.round(l1D * fitRatio(raw1, l1D, 0.46) * scale));
    const l2Px = Math.max(11, Math.round(l2D * fitRatio(raw2, l2D, 0.46) * scale));
    const s3d = buildExtrude3dShadow(accentColor, bandColor, scale, 13);
    return wrap(
      <div className="flex flex-col items-center justify-center max-w-[96%]" style={{ transform: 'rotate(-2deg)' }}>
        <div aria-hidden="true" style={{ width: '78%', minWidth: `${Math.max(50, Math.round(320 * scale))}px`, height: `${Math.max(1.5, Math.round(6 * scale))}px`, marginBottom: `${Math.max(3, Math.round(18 * scale))}px`, background: `linear-gradient(to right, transparent, ${accentColor} 18%, ${accentColor} 82%, transparent)`, borderRadius: '999px', boxShadow: `0 0 ${Math.max(2, Math.round(12 * scale))}px ${accentColor}` }} />
        <span data-vip-layer="line1" className="whitespace-nowrap uppercase leading-[0.94] tracking-[0.02em]" style={{ fontFamily: "'Barlow Condensed', 'Anton', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l1Px}px`, color: primaryColor, transform: 'skewX(-6deg)', textShadow: s3d }}>{raw1}</span>
        {raw2 && (
          <span data-vip-layer="line2" className="whitespace-nowrap uppercase leading-[0.96] tracking-[0.02em]" style={{ marginTop: `${Math.max(2, Math.round(8 * scale))}px`, fontFamily: "'Barlow Condensed', 'Anton', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l2Px}px`, color: secondaryColor, transform: 'skewX(-6deg)', textShadow: s3d }}>{raw2}</span>
        )}
      </div>
    );
  }

  // ── VIP 5: Modern Minimalis Elegan ────────────────────────────────────────
  if (effect === 'vip_modern_minimalist') {
    const l1D = baseSizeDesign * 1.38 * l1Scale;
    const l2D = baseSizeDesign * 0.44 * l2Scale;
    const l1Px = Math.max(12, Math.round(l1D * fitRatio(raw1, l1D, 0.52) * scale));
    const l2Px = Math.max(7, Math.round(l2D * fitRatio(raw2, l2D, 0.72) * scale));
    const lineW = Math.max(16, Math.round(140 * scale));
    const lineH = Math.max(1, Math.round(2.5 * scale));
    return wrap(
      <div className="flex flex-col items-center justify-center max-w-[94%]">
        <span data-vip-layer="line1" className="whitespace-nowrap leading-[1.04] tracking-[-0.015em]" style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif", fontWeight: 800, fontStyle: 'italic', fontSize: `${l1Px}px`, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(28 * scale))}px rgba(0,0,0,0.58)` }}>{raw1}</span>
        {raw2 && (
          <div className="flex items-center justify-center max-w-full" style={{ marginTop: `${Math.max(3, Math.round(20 * scale))}px`, gap: `${Math.max(4, Math.round(22 * scale))}px` }}>
            <span aria-hidden="true" style={{ width: `${lineW}px`, height: `${lineH}px`, backgroundColor: accentColor, opacity: 0.85 }} />
            <span data-vip-layer="line2" className="whitespace-nowrap uppercase leading-[1.2]" style={{ fontFamily: "'Plus Jakarta Sans', 'Montserrat', sans-serif", fontWeight: 600, fontSize: `${l2Px}px`, color: secondaryColor, letterSpacing: '0.28em', textShadow: `0 ${Math.max(1, Math.round(5 * scale))}px ${Math.max(3, Math.round(16 * scale))}px rgba(0,0,0,0.75)` }}>{raw2}</span>
            <span aria-hidden="true" style={{ width: `${lineW}px`, height: `${lineH}px`, backgroundColor: accentColor, opacity: 0.85 }} />
          </div>
        )}
      </div>
    );
  }

  // ── VIP 6: Geometric Worship ──────────────────────────────────────────────
  if (effect === 'vip_geometric_worship') {
    const l1D = baseSizeDesign * 1.56 * l1Scale;
    const l2D = baseSizeDesign * 1.12 * l2Scale;
    const l1Px = Math.max(12, Math.round(l1D * fitRatio(raw1, l1D, 0.45) * scale));
    const l2Px = Math.max(9, Math.round(l2D * fitRatio(raw2, l2D, 0.46) * scale));
    const slashW = Math.max(3, Math.round(18 * scale));
    const slashH = Math.max(14, Math.round(135 * scale));
    return wrap(
      <div className="flex flex-col items-center justify-center max-w-[95%]" style={{ transform: 'rotate(-4deg)' }}>
        <span data-vip-layer="line1" className="whitespace-nowrap leading-[0.95]" style={{ fontFamily: "'Barlow Condensed', 'Oswald', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l1Px}px`, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(28 * scale))}px rgba(0,0,0,0.78)` }}>{raw1}</span>
        {raw2 && (
          <div className="flex items-center justify-center max-w-full" style={{ marginTop: `${Math.max(3, Math.round(16 * scale))}px`, gap: `${Math.max(4, Math.round(18 * scale))}px` }}>
            <div aria-hidden="true" className="flex items-center" style={{ gap: `${Math.max(2, Math.round(10 * scale))}px` }}>
              <span style={{ width: `${slashW}px`, height: `${slashH}px`, backgroundColor: accentColor, transform: 'skewX(-18deg)' }} />
              <span style={{ width: `${Math.max(2, Math.round(slashW * 0.65))}px`, height: `${slashH}px`, backgroundColor: bandColor, transform: 'skewX(-18deg)' }} />
            </div>
            <div style={{ backgroundColor: accentColor, transform: 'skewX(-12deg)', padding: `${Math.max(3, Math.round(16 * scale))}px ${Math.max(8, Math.round(48 * scale))}px`, boxShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(26 * scale))}px rgba(0,0,0,0.65)` }}>
              <span data-vip-layer="line2" className="block whitespace-nowrap leading-[0.98]" style={{ fontFamily: "'Barlow Condensed', 'Oswald', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l2Px}px`, color: secondaryColor, transform: 'skewX(4deg)' }}>{raw2}</span>
            </div>
            <div aria-hidden="true" className="flex items-center" style={{ gap: `${Math.max(2, Math.round(10 * scale))}px` }}>
              <span style={{ width: `${Math.max(2, Math.round(slashW * 0.65))}px`, height: `${slashH}px`, backgroundColor: bandColor, transform: 'skewX(-18deg)' }} />
              <span style={{ width: `${slashW}px`, height: `${slashH}px`, backgroundColor: accentColor, transform: 'skewX(-18deg)' }} />
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── VIP 7: Script Modern + Frame ──────────────────────────────────────────
  if (effect === 'vip_script_frame') {
    const l1D = baseSizeDesign * 1.66 * l1Scale;
    const l2D = baseSizeDesign * 0.44 * l2Scale;
    const l1Px = Math.max(14, Math.round(l1D * fitRatio(raw1, l1D, 0.46) * scale));
    const l2Px = Math.max(7, Math.round(l2D * fitRatio(raw2, l2D, 0.72) * scale));
    const borderW = Math.max(1.5, Math.round(5 * scale));
    return wrap(
      <>
        <div aria-hidden="true" className="absolute" style={{ inset: '-18%', background: 'radial-gradient(ellipse 52% 52% at 50% 50%, rgba(168,85,247,0.28) 0%, transparent 72%)', pointerEvents: 'none' }} />
        <div className="relative flex flex-col items-center justify-center" style={{ width: '82%', padding: `${Math.max(10, Math.round(48 * scale))}px ${Math.max(12, Math.round(64 * scale))}px ${Math.max(10, Math.round(58 * scale))}px`, border: `${borderW}px solid ${accentColor}`, borderBottom: raw2 ? 'none' : `${borderW}px solid ${accentColor}`, boxShadow: `0 0 ${Math.max(4, Math.round(24 * scale))}px rgba(245,197,66,0.38)` }}>
          {/* Golden side glow nodes */}
          <div aria-hidden="true" style={{ position: 'absolute', left: `${-Math.round(6 * scale)}px`, top: '42%', width: `${Math.max(5, Math.round(16 * scale))}px`, height: `${Math.max(5, Math.round(16 * scale))}px`, borderRadius: '999px', backgroundColor: '#FFFBEB', boxShadow: `0 0 ${Math.max(6, Math.round(28 * scale))}px ${accentColor}` }} />
          <div aria-hidden="true" style={{ position: 'absolute', right: `${-Math.round(6 * scale)}px`, top: '54%', width: `${Math.max(5, Math.round(16 * scale))}px`, height: `${Math.max(5, Math.round(16 * scale))}px`, borderRadius: '999px', backgroundColor: '#FFFBEB', boxShadow: `0 0 ${Math.max(6, Math.round(28 * scale))}px ${accentColor}` }} />
          <span data-vip-layer="line1" className="whitespace-nowrap leading-[0.98]" style={{ fontFamily: "'Kaushan Script', 'Dancing Script', cursive", fontWeight: 700, fontSize: `${l1Px}px`, color: primaryColor, transform: 'rotate(-4deg)', textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(26 * scale))}px rgba(0,0,0,0.75)` }}>{raw1}</span>
          <svg aria-hidden="true" viewBox="0 0 600 32" preserveAspectRatio="none" style={{ width: '74%', height: `${Math.max(3, Math.round(18 * scale))}px`, marginTop: `${Math.max(2, Math.round(10 * scale))}px`, transform: 'rotate(-2deg)' }}>
            <path d="M18,22 C170,6 400,4 584,14 C548,22 375,14 148,22 C88,24 42,27 18,22 Z" fill={accentColor} />
          </svg>
          {raw2 && (
            <div className="flex items-center justify-center w-full" style={{ position: 'absolute', bottom: `${-Math.max(5, Math.round(18 * scale))}px`, left: 0, right: 0, gap: `${Math.max(4, Math.round(22 * scale))}px` }}>
              <span aria-hidden="true" style={{ flex: 1, height: `${borderW}px`, backgroundColor: accentColor }} />
              <span data-vip-layer="line2" className="whitespace-nowrap uppercase leading-none" style={{ fontFamily: "'Plus Jakarta Sans', 'Montserrat', sans-serif", fontWeight: 700, fontSize: `${l2Px}px`, color: secondaryColor, letterSpacing: '0.26em', textShadow: `0 ${Math.max(1, Math.round(5 * scale))}px ${Math.max(3, Math.round(14 * scale))}px rgba(0,0,0,0.85)` }}>{raw2}</span>
              <span aria-hidden="true" style={{ flex: 1, height: `${borderW}px`, backgroundColor: accentColor }} />
            </div>
          )}
        </div>
      </>
    );
  }

  // ── VIP 8: Bold Sans Serif Impact ─────────────────────────────────────────
  if (effect === 'vip_bold_impact') {
    const l1D = baseSizeDesign * 1.72 * l1Scale;
    const l2D = baseSizeDesign * 1.12 * l2Scale;
    const l1Px = Math.max(12, Math.round(l1D * fitRatio(raw1, l1D, 0.44) * scale));
    const l2Px = Math.max(9, Math.round(l2D * fitRatio(raw2, l2D, 0.46) * scale));
    const doubleBar = (
      <div aria-hidden="true" className="flex flex-col shrink-0" style={{ gap: `${Math.max(2, Math.round(10 * scale))}px`, width: `${Math.max(14, Math.round(120 * scale))}px` }}>
        <span style={{ height: `${Math.max(1.5, Math.round(6 * scale))}px`, backgroundColor: bandColor, transform: 'skewX(-18deg)' }} />
        <span style={{ height: `${Math.max(1.5, Math.round(6 * scale))}px`, backgroundColor: bandColor, transform: 'skewX(-18deg)', opacity: 0.9 }} />
      </div>
    );
    return wrap(
      <div className="flex flex-col items-center justify-center max-w-[96%]" style={{ transform: 'rotate(-3.5deg)' }}>
        <span data-vip-layer="line1" className="whitespace-nowrap uppercase leading-[0.94] tracking-[0.01em]" style={{ fontFamily: "'Barlow Condensed', 'Anton', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l1Px}px`, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(12 * scale))}px ${Math.max(4, Math.round(28 * scale))}px rgba(0,0,0,0.68)` }}>{raw1}</span>
        {raw2 && (
          <div className="flex items-center justify-center max-w-full" style={{ marginTop: `${Math.max(3, Math.round(16 * scale))}px`, gap: `${Math.max(4, Math.round(22 * scale))}px` }}>
            {doubleBar}
            <div style={{ backgroundColor: accentColor, transform: 'skewX(-10deg)', padding: `${Math.max(3, Math.round(16 * scale))}px ${Math.max(10, Math.round(52 * scale))}px`, boxShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(26 * scale))}px rgba(0,0,0,0.52)` }}>
              <span data-vip-layer="line2" className="block whitespace-nowrap uppercase leading-[0.98]" style={{ fontFamily: "'Barlow Condensed', 'Anton', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l2Px}px`, color: secondaryColor }}>{raw2}</span>
            </div>
            {doubleBar}
          </div>
        )}
      </div>
    );
  }

  // ── VIP 9: Classic Modern Serif ───────────────────────────────────────────
  if (effect === 'vip_classic_modern_serif') {
    const l1D = baseSizeDesign * 1.48 * l1Scale;
    const l2D = baseSizeDesign * 0.48 * l2Scale;
    const l1Px = Math.max(12, Math.round(l1D * fitRatio(raw1, l1D, 0.52) * scale));
    const l2Px = Math.max(7, Math.round(l2D * fitRatio(raw2, l2D, 0.72) * scale));
    const crossH = Math.max(10, Math.round(52 * scale));
    const crossW = Math.max(2, Math.round(6 * scale));
    return wrap(
      <>
        <div aria-hidden="true" className="absolute inset-0" style={{ background: 'radial-gradient(ellipse 48% 54% at 50% 42%, rgba(251,146,60,0.22) 0%, rgba(185,28,28,0.12) 48%, transparent 78%)' }} />
        <div className="relative z-10 flex flex-col items-center justify-center max-w-[92%]">
          <span data-vip-layer="line1" className="whitespace-nowrap leading-[1.04]" style={{ fontFamily: "'Playfair Display', 'Bodoni Moda', serif", fontWeight: 700, fontSize: `${l1Px}px`, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(8 * scale))}px ${Math.max(4, Math.round(24 * scale))}px rgba(0,0,0,0.68)` }}>{raw1}</span>
          <div aria-hidden="true" className="flex items-center justify-center w-full" style={{ margin: `${Math.max(4, Math.round(18 * scale))}px 0`, gap: `${Math.max(4, Math.round(20 * scale))}px` }}>
            <span style={{ width: `${Math.max(24, Math.round(220 * scale))}px`, height: `${Math.max(1, Math.round(3 * scale))}px`, background: `linear-gradient(to right, transparent, ${accentColor})` }} />
            <svg viewBox="0 0 28 38" style={{ width: `${Math.round(crossH * 0.72)}px`, height: `${crossH}px`, filter: `drop-shadow(0 0 ${Math.max(2, Math.round(10 * scale))}px ${accentColor})` }}>
              <rect x="11" y="0" width={Math.max(4, 6)} height="38" rx="1" fill={accentColor} />
              <rect x="2" y="10" width="24" height={crossW > 0 ? 6 : 5} rx="1" fill={accentColor} />
            </svg>
            <span style={{ width: `${Math.max(24, Math.round(220 * scale))}px`, height: `${Math.max(1, Math.round(3 * scale))}px`, background: `linear-gradient(to left, transparent, ${accentColor})` }} />
          </div>
          {raw2 && (
            <span data-vip-layer="line2" className="whitespace-nowrap uppercase leading-[1.2]" style={{ fontFamily: "'Plus Jakarta Sans', 'Cinzel', sans-serif", fontWeight: 600, fontSize: `${l2Px}px`, color: secondaryColor, letterSpacing: '0.28em', textShadow: `0 ${Math.max(1, Math.round(5 * scale))}px ${Math.max(3, Math.round(16 * scale))}px rgba(0,0,0,0.78)` }}>{raw2}</span>
          )}
        </div>
      </>
    );
  }

  // ── VIP 10: Neon Clean Modern ─────────────────────────────────────────────
  if (effect === 'vip_neon_clean_modern') {
    const l1D = baseSizeDesign * 1.68 * l1Scale;
    const l2D = baseSizeDesign * 0.96 * l2Scale;
    const l1Px = Math.max(12, Math.round(l1D * fitRatio(raw1, l1D, 0.44) * scale));
    const l2Px = Math.max(9, Math.round(l2D * fitRatio(raw2, l2D, 0.46) * scale));
    return wrap(
      <div className="relative flex flex-col items-center justify-center max-w-[94%]" style={{ padding: `${Math.max(12, Math.round(64 * scale))}px ${Math.max(20, Math.round(112 * scale))}px` }}>
        {/* Signature curved golden elliptical swoosh arc framing text cleanly */}
        <svg aria-hidden="true" viewBox="0 0 1000 380" preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible">
          <defs>
            <linearGradient id="vip-arc-grad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={accentColor} />
              <stop offset="52%" stopColor={bandColor} />
              <stop offset="100%" stopColor={accentColor} stopOpacity="0.18" />
            </linearGradient>
          </defs>
          <path d="M120,310 C18,225 140,42 540,26 C855,14 985,112 938,228 C892,332 540,372 165,342" fill="none" stroke="url(#vip-arc-grad)" strokeWidth="22" strokeLinecap="round" opacity="0.94" />
        </svg>
        <span data-vip-layer="line1" className="relative z-10 whitespace-nowrap leading-[0.94]" style={{ fontFamily: "'Barlow Condensed', 'Oswald', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l1Px}px`, color: primaryColor, transform: 'rotate(-2deg)', textShadow: `0 ${Math.max(2, Math.round(12 * scale))}px ${Math.max(4, Math.round(28 * scale))}px rgba(0,0,0,0.82)` }}>{raw1}</span>
        {raw2 && (
          <span data-vip-layer="line2" className="relative z-10 whitespace-nowrap leading-[1.02]" style={{ marginTop: `${Math.max(3, Math.round(14 * scale))}px`, fontFamily: "'Barlow Condensed', 'Oswald', sans-serif", fontWeight: 800, fontStyle: 'italic', fontSize: `${l2Px}px`, color: secondaryColor, transform: 'rotate(-2deg)', textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(24 * scale))}px rgba(0,0,0,0.82)` }}>{raw2}</span>
        )}
      </div>
    );
  }

  // ── VIP 11: Worship Banner (Gold Crown + Brush Script + Yellow Brush) ─────
  if (effect === 'vip_worship_banner') {
    const l1D = baseSizeDesign * 1.48 * l1Scale;
    const l2D = baseSizeDesign * 0.72 * l2Scale;
    const l1Px = Math.max(12, Math.round(l1D * fitRatio(raw1, l1D, 0.48) * scale));
    const l2Px = Math.max(8, Math.round(l2D * fitRatio(raw2, l2D, 0.48) * scale));
    const crownW = Math.max(18, Math.round(145 * scale));
    return wrap(
      <div className="relative flex flex-col items-center justify-center max-w-[95%]" style={{ transform: 'rotate(-4deg)' }}>
        <div className="relative inline-flex items-center justify-center">
          {/* Iconic golden crown above top-left of Line 1 */}
          <svg aria-hidden="true" viewBox="0 0 120 76" style={{ position: 'absolute', top: `${-Math.round(crownW * 0.56)}px`, left: '16%', width: `${crownW}px`, height: `${Math.round(crownW * 0.63)}px`, transform: 'rotate(-10deg)', filter: `drop-shadow(0 ${Math.max(2, Math.round(8 * scale))}px ${Math.max(3, Math.round(14 * scale))}px rgba(0,0,0,0.65))` }}>
            <path d="M12,64 L4,18 L36,40 L60,8 L84,40 L116,18 L108,64 Z" fill={accentColor} stroke="#78350F" strokeWidth="3" strokeLinejoin="round" />
            <circle cx="4" cy="14" r="6" fill="#FEF08A" />
            <circle cx="60" cy="6" r="7" fill="#FEF08A" />
            <circle cx="116" cy="14" r="6" fill="#FEF08A" />
            <rect x="12" y="60" width="96" height="10" rx="4" fill="#D97706" />
          </svg>
          <span data-vip-layer="line1" className="whitespace-nowrap leading-[1.04]" style={{ fontFamily: "'Kaushan Script', 'Dancing Script', cursive", fontWeight: 700, fontSize: `${l1Px}px`, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(24 * scale))}px rgba(0,0,0,0.72)` }}>{raw1}</span>
        </div>
        {raw2 && (
          <div className="relative inline-flex items-center justify-center max-w-full" style={{ marginTop: `${Math.max(2, Math.round(10 * scale))}px`, padding: `${Math.max(3, Math.round(18 * scale))}px ${Math.max(10, Math.round(62 * scale))}px` }}>
            <svg aria-hidden="true" viewBox="0 0 900 130" preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible" style={{ filter: `drop-shadow(0 ${Math.max(2, Math.round(8 * scale))}px ${Math.max(3, Math.round(18 * scale))}px rgba(0,0,0,0.58))` }}>
              <path d="M22,26 L90,14 L856,12 L884,26 L844,44 L894,68 L852,96 L882,114 L84,120 L26,110 L62,88 L10,64 L54,42 Z" fill={bandColor} />
            </svg>
            <span data-vip-layer="line2" className="relative z-10 whitespace-nowrap leading-[1.04]" style={{ fontFamily: "'Barlow Condensed', 'Montserrat', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l2Px}px`, color: secondaryColor }}>{raw2}</span>
          </div>
        )}
      </div>
    );
  }

  // ── VIP 12: Modern Circle Glow ────────────────────────────────────────────
  if (effect === 'vip_circle_glow') {
    const l1D = baseSizeDesign * 1.48 * l1Scale;
    const l2D = baseSizeDesign * 0.44 * l2Scale;
    const l1Px = Math.max(12, Math.round(l1D * fitRatio(raw1, l1D, 0.46) * scale));
    const l2Px = Math.max(7, Math.round(l2D * fitRatio(raw2, l2D, 0.72) * scale));
    const ringSize = Math.max(82, Math.round(760 * scale));
    return wrap(
      <>
        <div aria-hidden="true" style={{ position: 'absolute', width: `${ringSize}px`, height: `${ringSize}px`, borderRadius: '999px', border: `${Math.max(2, Math.round(10 * scale))}px solid ${accentColor}`, boxShadow: `0 0 ${Math.max(10, Math.round(52 * scale))}px ${accentColor}, inset 0 0 ${Math.max(8, Math.round(44 * scale))}px rgba(253,224,71,0.32)` }} />
        <div className="relative z-10 flex flex-col items-center justify-center max-w-[95%]">
          <span data-vip-layer="line1" className="whitespace-nowrap leading-[0.98]" style={{ fontFamily: "'Barlow Condensed', 'Montserrat', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l1Px}px`, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(28 * scale))}px rgba(15,8,40,0.85)` }}>{raw1}</span>
          {raw2 && (
            <div className="flex items-center justify-center max-w-full" style={{ marginTop: `${Math.max(3, Math.round(18 * scale))}px`, gap: `${Math.max(4, Math.round(20 * scale))}px` }}>
              <span aria-hidden="true" style={{ width: `${Math.max(14, Math.round(120 * scale))}px`, height: `${Math.max(1, Math.round(2.5 * scale))}px`, backgroundColor: bandColor, opacity: 0.85 }} />
              <span data-vip-layer="line2" className="whitespace-nowrap uppercase leading-[1.2]" style={{ fontFamily: "'Plus Jakarta Sans', 'Montserrat', sans-serif", fontWeight: 700, fontSize: `${l2Px}px`, color: secondaryColor, letterSpacing: '0.26em', textShadow: `0 ${Math.max(1, Math.round(5 * scale))}px ${Math.max(3, Math.round(16 * scale))}px rgba(0,0,0,0.88)` }}>{raw2}</span>
              <span aria-hidden="true" style={{ width: `${Math.max(14, Math.round(120 * scale))}px`, height: `${Math.max(1, Math.round(2.5 * scale))}px`, backgroundColor: bandColor, opacity: 0.85 }} />
            </div>
          )}
        </div>
      </>
    );
  }

  // ── VIP 13: Elegant Flow ──────────────────────────────────────────────────
  if (effect === 'vip_elegant_flow') {
    const l1D = baseSizeDesign * 1.88 * l1Scale;
    const l2D = baseSizeDesign * 0.44 * l2Scale;
    const l1Px = Math.max(14, Math.round(l1D * fitRatio(raw1, l1D, 0.42) * scale));
    const l2Px = Math.max(7, Math.round(l2D * fitRatio(raw2, l2D, 0.78) * scale));
    return wrap(
      <div className="flex flex-col items-center justify-center max-w-[95%]">
        <span data-vip-layer="line1" className="whitespace-nowrap leading-[1.02]" style={{ fontFamily: "'Great Vibes', 'Dancing Script', cursive", fontWeight: 700, fontSize: `${l1Px}px`, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(26 * scale))}px rgba(0,0,0,0.68)` }}>{raw1}</span>
        <svg aria-hidden="true" viewBox="0 0 700 40" preserveAspectRatio="none" style={{ width: '68%', height: `${Math.max(3, Math.round(24 * scale))}px`, marginTop: `${-Math.max(1, Math.round(8 * scale))}px` }}>
          <path d="M24,32 C190,6 450,4 676,18 C620,26 420,16 168,28 C96,32 48,36 24,32 Z" fill={accentColor} />
        </svg>
        {raw2 && (
          <div className="flex items-center justify-center max-w-full" style={{ marginTop: `${Math.max(3, Math.round(18 * scale))}px`, gap: `${Math.max(4, Math.round(18 * scale))}px` }}>
            <span aria-hidden="true" style={{ width: `${Math.max(18, Math.round(160 * scale))}px`, height: `${Math.max(1, Math.round(2.5 * scale))}px`, background: `linear-gradient(to right, transparent, ${accentColor})` }} />
            <DiamondStar size={Math.max(5, Math.round(18 * scale))} color={accentColor} scale={scale} />
            <span data-vip-layer="line2" className="whitespace-nowrap uppercase leading-[1.2]" style={{ fontFamily: "'Cinzel', 'Cormorant Garamond', serif", fontWeight: 700, fontSize: `${l2Px}px`, color: secondaryColor, letterSpacing: '0.32em', textShadow: `0 ${Math.max(1, Math.round(5 * scale))}px ${Math.max(3, Math.round(14 * scale))}px rgba(0,0,0,0.82)` }}>{raw2}</span>
            <DiamondStar size={Math.max(5, Math.round(18 * scale))} color={accentColor} scale={scale} />
            <span aria-hidden="true" style={{ width: `${Math.max(18, Math.round(160 * scale))}px`, height: `${Math.max(1, Math.round(2.5 * scale))}px`, background: `linear-gradient(to left, transparent, ${accentColor})` }} />
          </div>
        )}
      </div>
    );
  }

  // ── VIP 14: Grunge Modern ─────────────────────────────────────────────────
  if (effect === 'vip_grunge_modern') {
    const l1D = baseSizeDesign * 1.62 * l1Scale;
    const l2D = baseSizeDesign * 0.94 * l2Scale;
    const l1Px = Math.max(12, Math.round(l1D * fitRatio(raw1, l1D, 0.45) * scale));
    const l2Px = Math.max(8, Math.round(l2D * fitRatio(raw2, l2D, 0.46) * scale));
    return wrap(
      <div className="flex flex-col items-center justify-center max-w-[96%]" style={{ transform: 'rotate(-3.5deg)' }}>
        <div className="relative inline-flex items-center justify-center max-w-full" style={{ padding: `${Math.max(4, Math.round(28 * scale))}px ${Math.max(12, Math.round(78 * scale))}px` }}>
          <svg aria-hidden="true" viewBox="0 0 1000 230" preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible" style={{ filter: `drop-shadow(0 ${Math.max(2, Math.round(12 * scale))}px ${Math.max(4, Math.round(22 * scale))}px rgba(0,0,0,0.82))` }}>
            <path d="M18,24 L74,10 L142,26 L218,8 L924,14 L982,22 L954,48 L996,76 L944,108 L992,142 L952,172 L980,206 L876,214 L760,202 L580,218 L118,214 L46,204 L74,174 L14,146 L52,114 L4,84 L48,54 Z" fill={bandColor} />
          </svg>
          <span data-vip-layer="line1" className="relative z-10 whitespace-nowrap uppercase leading-[0.94] tracking-[0.02em]" style={{ fontFamily: "'Barlow Condensed', 'Anton', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l1Px}px`, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(6 * scale))}px 0 rgba(0,0,0,0.45)` }}>{raw1}</span>
        </div>
        {raw2 && (
          <div className="relative inline-flex items-center justify-center max-w-full" style={{ marginTop: `${-Math.max(2, Math.round(14 * scale))}px`, padding: `${Math.max(3, Math.round(18 * scale))}px ${Math.max(10, Math.round(60 * scale))}px` }}>
            <svg aria-hidden="true" viewBox="0 0 860 130" preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible" style={{ filter: `drop-shadow(0 ${Math.max(2, Math.round(8 * scale))}px ${Math.max(3, Math.round(18 * scale))}px rgba(0,0,0,0.75))` }}>
              <path d="M14,22 L68,12 L812,14 L848,28 L822,56 L854,84 L816,114 L64,120 L18,108 L46,78 L6,50 Z" fill={accentColor} />
            </svg>
            <span data-vip-layer="line2" className="relative z-10 whitespace-nowrap uppercase leading-[0.98]" style={{ fontFamily: "'Barlow Condensed', 'Anton', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l2Px}px`, color: secondaryColor }}>{raw2}</span>
          </div>
        )}
      </div>
    );
  }

  // ── VIP 15: Futuristic Worship (Electric Blue Neon Cross + Modern Slant) ──
  if (effect === 'vip_futuristic_worship') {
    const l1D = baseSizeDesign * 1.62 * l1Scale;
    const l2D = baseSizeDesign * 0.92 * l2Scale;
    const l1Px = Math.max(12, Math.round(l1D * fitRatio(raw1, l1D, 0.45) * scale));
    const l2Px = Math.max(8, Math.round(l2D * fitRatio(raw2, l2D, 0.46) * scale));
    const crossH = Math.max(40, Math.round(390 * scale));
    return wrap(
      <>
        {/* Soft full-bleed radial neon glows & subtle horizon laser line (no rectangular clipping) */}
        <div aria-hidden="true" className="absolute" style={{ inset: '-25%', background: 'radial-gradient(ellipse 38% 58% at 28% 50%, rgba(37,99,235,0.34) 0%, transparent 68%), radial-gradient(ellipse 38% 55% at 78% 48%, rgba(168,85,247,0.28) 0%, transparent 72%)', pointerEvents: 'none' }} />
        <div aria-hidden="true" className="absolute" style={{ left: '-12%', right: '-12%', bottom: '8%', height: `${Math.max(1.5, Math.round(4 * scale))}px`, background: `linear-gradient(to right, transparent, ${accentColor} 22%, ${accentColor} 50%, #A855F7 78%, transparent)`, boxShadow: `0 0 ${Math.max(6, Math.round(24 * scale))}px ${accentColor}`, opacity: 0.78, pointerEvents: 'none' }} />
        <div className="relative z-10 flex items-center justify-center max-w-[96%]" style={{ gap: `${Math.max(8, Math.round(58 * scale))}px` }}>
          {/* Crisp electric neon cross */}
          <svg aria-hidden="true" viewBox="0 0 120 180" style={{ width: `${Math.round(crossH * 0.66)}px`, height: `${crossH}px`, flexShrink: 0, filter: `drop-shadow(0 0 ${Math.max(6, Math.round(22 * scale))}px ${accentColor})` }}>
            <path d="M46 6 H74 V50 H112 V78 H74 V174 H46 V78 H8 V50 H46 Z" fill={bandColor} fillOpacity="0.45" stroke={accentColor} strokeWidth="6" strokeLinejoin="round" />
          </svg>
          <div className="flex flex-col items-start justify-center min-w-0">
            <span data-vip-layer="line1" className="whitespace-nowrap leading-[0.94]" style={{ fontFamily: "'Barlow Condensed', 'Montserrat', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l1Px}px`, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(28 * scale))}px rgba(0,0,0,0.85), 0 ${Math.max(1, Math.round(3 * scale))}px 0 ${accentColor}` }}>{raw1}</span>
            {raw2 && (
              <span data-vip-layer="line2" className="whitespace-nowrap leading-[1.04]" style={{ marginTop: `${Math.max(2, Math.round(10 * scale))}px`, fontFamily: "'Barlow Condensed', 'Montserrat', sans-serif", fontWeight: 800, fontStyle: 'italic', fontSize: `${l2Px}px`, color: secondaryColor, textShadow: `0 ${Math.max(2, Math.round(8 * scale))}px ${Math.max(4, Math.round(22 * scale))}px rgba(0,0,0,0.88)` }}>{raw2}</span>
            )}
          </div>
        </div>
      </>
    );
  }

  // ── VIP 16: Nature Worship (White & Golden Brush Script + Underline Swash) ──
  const l1D = baseSizeDesign * 1.48 * l1Scale;
  const l2D = baseSizeDesign * 1.24 * l2Scale;
  const l1Px = Math.max(12, Math.round(l1D * fitRatio(raw1, l1D, 0.48) * scale));
  const l2Px = Math.max(10, Math.round(l2D * fitRatio(raw2, l2D, 0.48) * scale));
  return wrap(
    <div className="flex flex-col items-center justify-center max-w-[95%]" style={{ transform: 'rotate(-3deg)' }}>
      <span data-vip-layer="line1" className="whitespace-nowrap leading-[1.02]" style={{ fontFamily: "'Kaushan Script', 'Dancing Script', cursive", fontWeight: 700, fontSize: `${l1Px}px`, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(24 * scale))}px rgba(0,0,0,0.72)` }}>{raw1}</span>
      {raw2 && (
        <div className="inline-flex flex-col items-center max-w-full" style={{ marginTop: `${-Math.max(1, Math.round(8 * scale))}px` }}>
          <span data-vip-layer="line2" className="whitespace-nowrap leading-[1.04]" style={{ fontFamily: "'Kaushan Script', 'Dancing Script', cursive", fontWeight: 700, fontSize: `${l2Px}px`, color: secondaryColor, textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(24 * scale))}px rgba(0,0,0,0.78)` }}>{raw2}</span>
          <svg aria-hidden="true" viewBox="0 0 600 30" preserveAspectRatio="none" style={{ width: '92%', height: `${Math.max(3, Math.round(18 * scale))}px`, marginTop: `${Math.max(1, Math.round(4 * scale))}px` }}>
            <path d="M18,22 C168,6 402,4 584,12 C550,20 375,14 148,22 C88,24 42,27 18,22 Z" fill={accentColor} />
          </svg>
        </div>
      )}
    </div>
  );
}
