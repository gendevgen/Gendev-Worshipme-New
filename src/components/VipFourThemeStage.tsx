import React, { useLayoutEffect, useRef, useState } from 'react';
import type { SlideContent, TypographyConfig } from '@/src/types';
import { splitVipTwoLines, type VipFourEffect } from '@/src/utils/vipFourThemes';

interface VipFourThemeStageProps {
  effect: VipFourEffect;
  slide: SlideContent;
  typography: TypographyConfig;
  scale: number;
  designWidth?: number;
  overrideText?: string;
  progressiveMode?: boolean;
  progressiveActiveText?: string;
  progressivePreviewText?: string;
}

const VipProgressiveContext = React.createContext<{ active: boolean; line2PushYPx: number }>({
  active: false,
  line2PushYPx: 0,
});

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

/**
 * Splits a long lyric line into balanced sub-lines at word boundaries without
 * leaving ugly single-word orphan tails so fonts render tall, bold, and Canva-like.
 */
function splitBalancedSubLines(text: string, maxChars: number): string[] {
  const clean = (text || '').trim();
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length <= 1) return [clean];

  const findBalancedIdx = (ws: string[]): number => {
    let bestIdx = 1;
    let bestScore = Infinity;
    for (let i = 1; i < ws.length; i++) {
      const leftLen = ws.slice(0, i).join(' ').length;
      const rightLen = ws.slice(i).join(' ').length;
      // Penalize leaving a single orphan word on the second half when 4+ words exist
      const orphanPenalty = ws.length >= 4 && ws.length - i === 1 ? 12 : 0;
      const score = Math.max(leftLen, rightLen) + Math.abs(leftLen - rightLen) * 0.25 + orphanPenalty;
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    return bestIdx;
  };

  const bestIdx = findBalancedIdx(words);
  const lineA = words.slice(0, bestIdx).join(' ');
  const lineB = words.slice(bestIdx).join(' ');
  const result: string[] = [];
  for (const part of [lineA, lineB]) {
    if (part.length > Math.round(maxChars * 1.4)) {
      const pw = part.split(/\s+/).filter(Boolean);
      if (pw.length >= 3) {
        const b2 = findBalancedIdx(pw);
        result.push(pw.slice(0, b2).join(' '), pw.slice(b2).join(' '));
        continue;
      }
    }
    result.push(part);
  }
  // Final orphan pull-down guard across multi-line list
  if (result.length >= 2) {
    const lastW = result[result.length - 1].split(/\s+/).filter(Boolean);
    const prevW = result[result.length - 2].split(/\s+/).filter(Boolean);
    if (lastW.length === 1 && prevW.length >= 3) {
      const moved = prevW.pop()!;
      result[result.length - 2] = prevW.join(' ');
      result[result.length - 1] = `${moved} ${lastW[0]}`;
    }
  }
  return result;
}

function longestLine(lines: string[]): string {
  return lines.reduce((best, cur) => (cur.length > best.length ? cur : best), '');
}

function renderBalancedText(lines: string[]) {
  return lines.map((ln, idx) => (
    <React.Fragment key={idx}>
      {idx > 0 && <br />}
      {ln}
    </React.Fragment>
  ));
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
 * Real-DOM margin guard: measures the exact rendered bounding box (including
 * loaded webfonts, SVG brush ribbons, flanking bars/crosses, rotations, and
 * letter-spacing) and scales the composition down smoothly ONLY when it would
 * otherwise exceed the slide's safe horizontal or vertical margins.
 */
function VipAutoFitBox({
  signature,
  offsetYPx,
  disableAutoShrink = false,
  progressiveMode = false,
  minProgressiveGapPx = 14,
  backdrop,
  children,
}: {
  signature: string;
  offsetYPx: number;
  disableAutoShrink?: boolean;
  progressiveMode?: boolean;
  minProgressiveGapPx?: number;
  backdrop?: React.ReactNode;
  children: React.ReactNode;
}) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [fitScale, setFitScale] = useState(1);
  const [line2PushYPx, setLine2PushYPx] = useState(0);
  const appliedScaleRef = useRef(1);
  const appliedPushRef = useRef(0);

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const measure = () => {
      const oRect = outer.getBoundingClientRect();
      if (oRect.width <= 0 || oRect.height <= 0) return;

      const curScale = Math.max(0.1, appliedScaleRef.current);

      // Progressive anti-overlap guard: measure real rendered bottom of line1 vs unpushed top of line2.
      // Read the exact push committed to the DOM attribute so measurement never drifts or snowballs.
      let nextPush = 0;
      let committedDomPush = 0;
      if (progressiveMode) {
        const el1 = inner.querySelector<HTMLElement>('[data-vip-item="line1"]');
        const el2 = inner.querySelector<HTMLElement>('[data-vip-item="line2"]');
        if (el1 && el2) {
          const r1 = el1.getBoundingClientRect();
          const r2 = el2.getBoundingClientRect();
          committedDomPush = Number(el2.getAttribute('data-vip-progressive-push') || '0') || 0;
          if (r1.height > 2 && r2.height > 2) {
            const r2BaseTop = r2.top - committedDomPush * curScale;
            const rawGapUnscaled = (r2BaseTop - r1.bottom) / curScale;
            if (rawGapUnscaled < minProgressiveGapPx) {
              nextPush = Math.min(200, Math.max(0, Math.ceil(minProgressiveGapPx - rawGapUnscaled)));
            }
          }
        }
      }

      if (Math.abs(nextPush - appliedPushRef.current) > 1) {
        appliedPushRef.current = nextPush;
        setLine2PushYPx(nextPush);
      }

      if (disableAutoShrink) {
        if (appliedScaleRef.current !== 1) {
          appliedScaleRef.current = 1;
          setFitScale(1);
        }
        return;
      }

      const iRect = inner.getBoundingClientRect();
      let minL = iRect.left;
      let maxR = iRect.right;
      let minT = iRect.top;
      let maxB = iRect.bottom;

      const probeEls = inner.querySelectorAll<HTMLElement | SVGElement>(
        '[data-vip-layer], [data-vip-bounds], [data-vip-item]'
      );
      probeEls.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width <= 0 && r.height <= 0) return;
        let top = r.top;
        let bottom = r.bottom;
        if (progressiveMode && el.getAttribute('data-vip-item') === 'line2') {
          const pendingDeltaPx = (nextPush - committedDomPush) * curScale;
          if (pendingDeltaPx !== 0) {
            top += pendingDeltaPx;
            bottom += pendingDeltaPx;
          }
        }
        if (r.left < minL) minL = r.left;
        if (r.right > maxR) maxR = r.right;
        if (top < minT) minT = top;
        if (bottom > maxB) maxB = bottom;
      });

      const unscaledW = Math.max(1, (maxR - minL) / curScale);
      const centerX = (oRect.left + oRect.right) / 2;
      const centerY = (oRect.top + oRect.bottom) / 2;
      // Measure symmetric extent around the stage center so downward progressive push
      // shrinks the composition before line2 can clip below the bottom safe margin.
      const unscaledSymW = Math.max(unscaledW, (2 * Math.max(centerX - minL, maxR - centerX)) / curScale);
      const unscaledSymH = Math.max(
        1,
        Math.max(
          (maxB - minT) / curScale,
          (2 * Math.max(centerY - minT, maxB - centerY)) / curScale
        )
      );

      // Reserve clean breathing margin inside SlideCanvas's safe area box.
      const availW = oRect.width * 0.96;
      const availH = oRect.height * (progressiveMode ? 0.9 : 0.93);

      const rawFit = Math.min(1, availW / unscaledSymW, availH / unscaledSymH);
      const next = Math.max(0.16, Math.min(1, Math.floor(rawFit * 200) / 200));

      if (Math.abs(next - appliedScaleRef.current) > 0.008) {
        appliedScaleRef.current = next;
        setFitScale(next);
      }
    };

    measure();
    const raf = requestAnimationFrame(measure);
    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!cancelled) measure();
      });
    }

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measure());
      ro.observe(outer);
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
    };
  }, [signature, disableAutoShrink, progressiveMode, minProgressiveGapPx, line2PushYPx]);

  const progressiveCtxValue = React.useMemo(
    () => ({ active: progressiveMode, line2PushYPx }),
    [progressiveMode, line2PushYPx]
  );

  return (
    <VipProgressiveContext.Provider value={progressiveCtxValue}>
      <div
        ref={outerRef}
        data-vip-stage="true"
        className="relative w-full h-full flex flex-col items-center justify-center select-none pointer-events-none"
      >
        {backdrop}
        <div
          className="relative z-10 flex flex-col items-center justify-center w-full"
          style={{ transform: offsetYPx !== 0 ? `translateY(${offsetYPx}px)` : undefined }}
        >
          <div
            ref={innerRef}
            className="flex flex-col items-center justify-center shrink-0"
            style={{
              transform: fitScale < 0.998 ? `scale(${fitScale})` : undefined,
              transformOrigin: 'center center',
            }}
          >
            {children}
          </div>
        </div>
      </div>
    </VipProgressiveContext.Provider>
  );
}

/**
 * Per-item Real-DOM Optical Fit + Safe Margin Guard for all 16 VIP Themes:
 * Keeps Baris 1 & Baris 2 font height tall via subtle optical scaleX condense (down to 0.84)
 * when wide, and gently guards/clamps separated or manually scaled items so text & SVG badges
 * never clip outside the projector safe margin.
 */
function VipItemSafeGuard({
  itemId,
  signature,
  outerClassName = 'inline-flex flex-col items-center',
  outerStyle,
  innerClassName = 'inline-flex flex-col items-center',
  innerStyle,
  widthPct = 94,
  opticalFitEnabled = true,
  autoSafeGuard = true,
  fullWidthOuter = false,
  children,
}: {
  itemId: 'line1' | 'line2';
  signature: string;
  outerClassName?: string;
  outerStyle?: React.CSSProperties;
  innerClassName?: string;
  innerStyle?: React.CSSProperties;
  widthPct?: number;
  opticalFitEnabled?: boolean;
  autoSafeGuard?: boolean;
  fullWidthOuter?: boolean;
  children: React.ReactNode;
}) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const progCtx = React.useContext(VipProgressiveContext);
  const isProgressiveDimmed = progCtx.active && itemId === 'line2';
  const progressivePushYPx = isProgressiveDimmed ? progCtx.line2PushYPx : 0;
  const [guard, setGuard] = useState({ scale: 1, scaleX: 1, nudgeX: 0, nudgeY: 0, clamped: false });
  const appliedRef = useRef({ scale: 1, scaleX: 1, nudgeX: 0, nudgeY: 0 });

  useLayoutEffect(() => {
    if (!opticalFitEnabled && !autoSafeGuard) {
      appliedRef.current = { scale: 1, scaleX: 1, nudgeX: 0, nudgeY: 0 };
      setGuard((prev) =>
        prev.scale === 1 && prev.scaleX === 1 && prev.nudgeX === 0 && prev.nudgeY === 0 && !prev.clamped
          ? prev
          : { scale: 1, scaleX: 1, nudgeX: 0, nudgeY: 0, clamped: false }
      );
      return;
    }

    const outer = outerRef.current;
    const inner = innerRef.current;
    const stageEl = outer?.closest<HTMLElement>('[data-vip-stage="true"]');
    if (!outer || !inner || !stageEl) return;

    const measure = () => {
      const sRect = stageEl.getBoundingClientRect();
      if (sRect.width <= 12 || sRect.height <= 12) return;

      const cur = appliedRef.current;
      const curTotalX = Math.max(0.1, cur.scale * cur.scaleX);
      const curScale = Math.max(0.1, cur.scale);

      const bRect = inner.getBoundingClientRect();
      let minL = bRect.left;
      let maxR = bRect.right;
      let minT = bRect.top;
      let maxB = bRect.bottom;

      inner.querySelectorAll<HTMLElement | SVGElement>('[data-vip-layer], [data-vip-bounds], svg').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width <= 0 && r.height <= 0) return;
        if (r.left < minL) minL = r.left;
        if (r.right > maxR) maxR = r.right;
        if (r.top < minT) minT = r.top;
        if (r.bottom > maxB) maxB = r.bottom;
      });

      const rawW = Math.max(1, (maxR - minL) / curTotalX);
      const rawH = Math.max(1, (maxB - minT) / curScale);
      const maxAllowedW = sRect.width * Math.min(0.98, Math.max(0.25, widthPct / 100));
      const maxAllowedH = sRect.height * 0.94;

      let nextScaleX = 1;
      let nextScale = 1;
      if (rawW > maxAllowedW) {
        if (opticalFitEnabled) {
          nextScaleX = Math.max(0.84, Math.floor((maxAllowedW / rawW) * 200) / 200);
        }
        const remainingW = rawW * nextScaleX;
        if (autoSafeGuard && remainingW > maxAllowedW) {
          nextScale = Math.min(nextScale, Math.max(0.2, Math.floor((maxAllowedW / remainingW) * 200) / 200));
        }
      }
      if (autoSafeGuard && rawH * nextScale > maxAllowedH) {
        nextScale = Math.min(nextScale, Math.max(0.2, Math.floor((maxAllowedH / rawH) * 200) / 200));
      }

      // Compute viewport-space nudge ONLY if autoSafeGuard is ON and bounding box (after new scale) exceeds safe edges
      let nextNudgeX = 0;
      let nextNudgeY = 0;
      if (autoSafeGuard) {
        const cx = (minL + maxR) / 2 - cur.nudgeX;
        const cy = (minT + maxB) / 2 - cur.nudgeY;
        const halfW = (rawW * nextScale * nextScaleX) / 2;
        const halfH = (rawH * nextScale) / 2;
        const projL = cx - halfW;
        const projR = cx + halfW;
        const projT = cy - halfH;
        const projB = cy + halfH;
        const safeL = sRect.left + 2;
        const safeR = sRect.right - 2;
        const safeT = sRect.top + 2;
        const safeB = sRect.bottom - 2;

        if (projR - projL <= safeR - safeL) {
          if (projL < safeL) nextNudgeX = Math.round(safeL - projL);
          else if (projR > safeR) nextNudgeX = Math.round(safeR - projR);
        }
        if (!progCtx.active && projB - projT <= safeB - safeT) {
          if (projT < safeT) nextNudgeY = Math.round(safeT - projT);
          else if (projB > safeB) nextNudgeY = Math.round(safeB - projB);
        }
      }

      const clamped = nextScale < 0.985 || Math.abs(nextNudgeX) > 3 || Math.abs(nextNudgeY) > 3;
      if (
        Math.abs(nextScale - cur.scale) > 0.01 ||
        Math.abs(nextScaleX - cur.scaleX) > 0.01 ||
        Math.abs(nextNudgeX - cur.nudgeX) > 2 ||
        Math.abs(nextNudgeY - cur.nudgeY) > 2 ||
        clamped !== (cur.scale < 0.985 || Math.abs(cur.nudgeX) > 3 || Math.abs(cur.nudgeY) > 3)
      ) {
        appliedRef.current = { scale: nextScale, scaleX: nextScaleX, nudgeX: nextNudgeX, nudgeY: nextNudgeY };
        setGuard({ scale: nextScale, scaleX: nextScaleX, nudgeX: nextNudgeX, nudgeY: nextNudgeY, clamped });
      }
    };

    measure();
    const raf = requestAnimationFrame(measure);
    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!cancelled) measure();
      });
    }
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measure());
      ro.observe(stageEl);
    }
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [signature, widthPct, opticalFitEnabled, autoSafeGuard, progCtx.active]);

  const userTransform = outerStyle?.transform;
  const pushStr = progressivePushYPx !== 0 ? `translateY(${progressivePushYPx}px)` : '';
  const nudgeStr =
    guard.nudgeX !== 0 || guard.nudgeY !== 0 ? `translate(${guard.nudgeX}px, ${guard.nudgeY}px)` : '';
  const combinedOuterTransform = [pushStr, nudgeStr, userTransform].filter(Boolean).join(' ') || undefined;

  const fitTransforms: string[] = [];
  if (guard.scale < 0.996) fitTransforms.push(`scale(${guard.scale})`);
  if (guard.scaleX < 0.996) fitTransforms.push(`scaleX(${guard.scaleX})`);
  const combinedInnerTransform =
    [fitTransforms.join(' '), innerStyle?.transform].filter(Boolean).join(' ') || undefined;

  return (
    <div
      ref={outerRef}
      data-vip-item={itemId}
      data-vip-clamped={guard.clamped ? 'true' : undefined}
      data-vip-progressive-dim={isProgressiveDimmed ? 'true' : undefined}
      data-vip-progressive-push={progressivePushYPx > 0 ? String(progressivePushYPx) : undefined}
      className={`${fullWidthOuter ? 'flex w-full' : 'inline-flex'} items-center justify-center ${outerClassName}`}
      style={{
        ...outerStyle,
        transform: combinedOuterTransform,
        transformOrigin: outerStyle?.transformOrigin || 'center center',
        opacity: isProgressiveDimmed ? 0.44 : outerStyle?.opacity,
        filter: isProgressiveDimmed ? 'saturate(0.72)' : outerStyle?.filter,
        transition: isProgressiveDimmed
          ? 'opacity 320ms ease, filter 320ms ease'
          : outerStyle?.transition,
      }}
    >
      <div
        ref={innerRef}
        className={innerClassName}
        style={{
          ...innerStyle,
          transform: combinedInnerTransform,
          transformOrigin: innerStyle?.transformOrigin || 'center center',
        }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Dedicated pixel-faithful renderer for all 16 Signature VIP Lyric Themes.
 * Combines balanced Canva-style wrapping for long 1-bait lyrics, taller
 * expressive font presence, and strict real-DOM margin containment across
 * Gallery Cards, Canva VIP Editor, Preview, Live, and Projector.
 */
export function VipFourThemeStage({
  effect,
  slide,
  typography,
  scale,
  designWidth = 1920,
  overrideText,
  progressiveMode = false,
  progressiveActiveText,
  progressivePreviewText,
}: VipFourThemeStageProps) {
  const sourceText = overrideText !== undefined ? overrideText : slide.text || '';
  const fallbackSplit = splitVipTwoLines(
    sourceText,
    overrideText !== undefined ? undefined : slide.lines
  );
  const raw1 = progressiveMode
    ? (progressiveActiveText ?? fallbackSplit.line1).trim()
    : fallbackSplit.line1;
  const raw2 = progressiveMode
    ? (progressivePreviewText ?? fallbackSplit.line2).trim()
    : fallbackSplit.line2;
  if (!raw1 && !raw2) return null;

  const isCondensed =
    effect === 'vip_swiss_slanted' ||
    effect === 'vip_concert_3d_block' ||
    effect === 'vip_geometric_worship' ||
    effect === 'vip_bold_impact' ||
    effect === 'vip_neon_clean_modern' ||
    effect === 'vip_circle_glow' ||
    effect === 'vip_grunge_modern' ||
    effect === 'vip_futuristic_worship';

  const opticalFitEnabled = typography.opticalFitEnabled !== false;
  const autoSafeGuard = typography.autoSafeGuard !== false;
  const isManualSizing = typography.autoFitMode === 'manual';
  const sharedWidthPct = Math.max(30, Math.min(100, Number(typography.maxWidthPct ?? 94)));
  const widthPct1 = Math.max(25, Math.min(100, Number(typography.vipLine1WidthPct ?? sharedWidthPct)));
  const widthPct2 = Math.max(25, Math.min(100, Number(typography.vipLine2WidthPct ?? sharedWidthPct)));
  const widthRatio1 = widthPct1 / 94;
  const widthRatio2 = widthPct2 / 94;

  const l1Scale = Math.max(0.4, Math.min(4.0, typography.vipLine1Scale ?? 1));
  const l2Scale = Math.max(0.4, Math.min(4.0, typography.vipLine2Scale ?? 1));

  // Slightly taller expressive poster font height (Canva-like), safely bounded in auto modes and free in manual mode.
  const baseFontRaw = Math.max(32, Math.min(360, typography.manualFontSize || typography.maxFontSize || 144));
  const baseMaxChars1 = isCondensed ? 25 : 22;
  const baseMaxChars2 = isCondensed ? 26 : 24;
  // Factor in actual scale or tightened wrap when text is enlarged or box is narrowed
  const wrapScale1 = isManualSizing || widthPct1 < 90 ? Math.max(0.6, (baseFontRaw / 150) * l1Scale) : 1;
  const wrapScale2 = isManualSizing || widthPct2 < 90 ? Math.max(0.6, (baseFontRaw / 150) * l2Scale) : 1;
  const maxChars1 = Math.max(5, Math.round((baseMaxChars1 * widthRatio1) / wrapScale1));
  const maxChars2 = Math.max(5, Math.round((baseMaxChars2 * widthRatio2) / wrapScale2));
  const l1Lines = typography.vipHideLine1 ? [] : splitBalancedSubLines(raw1, maxChars1);
  const l2Lines = typography.vipHideLine2 ? [] : splitBalancedSubLines(raw2, maxChars2);
  const showLine1 = l1Lines.length > 0;
  const showLine2 = l2Lines.length > 0;
  const longest1 = longestLine(l1Lines);
  const longest2 = longestLine(l2Lines);
  const l1Multi = l1Lines.length > 1;
  const l2Multi = l2Lines.length > 1;

  const heightBoost = l1Multi || l2Multi ? 1.08 : 1.05;
  const baseSizeDesign = baseFontRaw * heightBoost;
  const offsetYPx = Math.round((typography.vipOffsetY ?? 0) * scale);

  // Per-item independent offsets (design px scaled to viewport) + optional tilt override
  const l1OffX = Math.round((typography.vipLine1OffsetX ?? 0) * scale);
  const l1OffY = Math.round((typography.vipLine1OffsetY ?? 0) * scale);
  const l2OffX = Math.round((typography.vipLine2OffsetX ?? 0) * scale);
  const l2OffY = Math.round((typography.vipLine2OffsetY ?? 0) * scale);
  const l1Rot = Number(typography.vipLine1RotateDeg ?? 0);
  const l2Rot = Number(typography.vipLine2RotateDeg ?? 0);
  const hasPerItemTransform =
    l1OffX !== 0 || l1OffY !== 0 || l2OffX !== 0 || l2OffY !== 0 || l1Rot !== 0 || l2Rot !== 0;

  const buildItemStyle = (offX: number, offY: number, rotDeg: number): React.CSSProperties | undefined => {
    const parts: string[] = [];
    if (offX !== 0 || offY !== 0) parts.push(`translate(${offX}px, ${offY}px)`);
    if (rotDeg !== 0) parts.push(`rotate(${rotDeg}deg)`);
    if (parts.length === 0) return undefined;
    return { transform: parts.join(' '), transformOrigin: 'center center' };
  };
  const l1ItemStyle = buildItemStyle(l1OffX, l1OffY, l1Rot);
  const l2ItemStyle = buildItemStyle(l2OffX, l2OffY, l2Rot);

  const sidePadPct = Math.max(2, Math.min(18, Number(typography.safeAreaPaddingPct ?? 4)));
  const safeWidthFor = (pct: number) =>
    isManualSizing
      ? designWidth * (pct / 100)
      : designWidth *
        Math.min(
          Math.max(0.3, (100 - sidePadPct * 2 - 2) / 100),
          Math.max(0.25, (pct - sidePadPct * 2) / 100)
        );
  const maxSafeW1 = safeWidthFor(widthPct1);
  const maxSafeW2 = safeWidthFor(widthPct2);

  const fitRatio = (
    text: string,
    targetDesignPx: number,
    charWidthFactor: number,
    extraReservedDesignPx = 0,
    letterSpacingEm = 0,
    rotationPadFactor = 1.03,
    lineIndex: 1 | 2 = 1
  ): number => {
    if (!text) return 1;
    // In Manual mode, honor operator's exact dragged font size and let VipItemSafeGuard enforce optical condense / margin safety.
    if (isManualSizing) {
      return 1;
    }
    const maxSafeW = lineIndex === 2 ? maxSafeW2 : maxSafeW1;
    const avail = Math.max(180, maxSafeW - extraReservedDesignPx) / rotationPadFactor;
    const effectiveCharW = charWidthFactor + Math.max(0, letterSpacingEm * 0.92);
    const est = text.length * targetDesignPx * effectiveCharW;
    // When Optical Fit is enabled, allow fontSize to remain up to ~12% taller horizontally because VipItemSafeGuard condenses scaleX cleanly (0.84..1.0)
    const opticalSlack = opticalFitEnabled ? 1.12 : 1.0;
    return est > avail * opticalSlack ? Math.max(0.2, (avail * opticalSlack) / est) : 1;
  };

  // Gently damp font size only when there are 3+ total stacked lines so vertical height stays lush & balanced
  const totalLines = l1Lines.length + l2Lines.length;
  const stackDamp = isManualSizing
    ? 1
    : totalLines >= 6
    ? 0.68
    : totalLines === 5
    ? 0.76
    : totalLines === 4
    ? 0.84
    : totalLines === 3
    ? 0.92
    : 1;

  const primaryColor = clampHex(typography.textColor, '#FFFFFF');
  const secondaryColor = clampHex(typography.vipSecondaryColor, '#FFFFFF');
  const accentColor = clampHex(typography.accentColor, '#FACC15');
  const bandColor = clampHex(typography.vipBandColor, '#C80E0E');

  const fitSignature = [
    effect,
    l1Lines.join('/'),
    l2Lines.join('/'),
    Math.round(baseSizeDesign),
    l1Scale,
    l2Scale,
    scale.toFixed(4),
    designWidth,
    widthPct1,
    widthPct2,
    l1OffX,
    l1OffY,
    l2OffX,
    l2OffY,
    l1Rot,
    l2Rot,
    typography.safeAreaPaddingPct ?? 4,
    isManualSizing ? 'manual' : 'auto',
    opticalFitEnabled ? 'opt1' : 'opt0',
    autoSafeGuard ? 'sg1' : 'sg0',
  ].join('|');

  const disableGlobalAutoShrink = isManualSizing || hasPerItemTransform || !autoSafeGuard;

  const minProgGapPx = Math.max(10, Math.round(22 * scale));
  const wrap = (children: React.ReactNode, backdrop?: React.ReactNode) => (
    <VipAutoFitBox
      signature={`${fitSignature}|${progressiveMode ? 'prog1' : 'prog0'}`}
      offsetYPx={offsetYPx}
      disableAutoShrink={disableGlobalAutoShrink}
      progressiveMode={Boolean(progressiveMode)}
      minProgressiveGapPx={minProgGapPx}
      backdrop={backdrop}
    >
      {children}
    </VipAutoFitBox>
  );

  // ── VIP 1: Ribbon Brush ───────────────────────────────────────────────────
  if (effect === 'vip_ribbon_brush') {
    const l1D = baseSizeDesign * 1.48 * l1Scale * stackDamp;
    const l2D = baseSizeDesign * 0.98 * l2Scale * stackDamp;
    const l1Px = Math.max(6, Math.round(l1D * fitRatio(longest1, l1D, 0.56, 190, 0, 1.06, 1) * scale));
    const l2Px = Math.max(5, Math.round(l2D * fitRatio(longest2, l2D, 0.52, 90, 0, 1.06, 2) * scale));
    const deepBand = darkenHex(bandColor, 0.64);
    return wrap(
      <div data-vip-bounds="true" className="relative flex flex-col items-center justify-center" style={{ transform: hasPerItemTransform ? undefined : 'rotate(-4deg)' }}>
        {showLine1 && (
          <VipItemSafeGuard
            itemId="line1"
            signature={fitSignature}
            widthPct={widthPct1}
            opticalFitEnabled={opticalFitEnabled}
            autoSafeGuard={autoSafeGuard}
            outerClassName="inline-flex items-center justify-center"
            outerStyle={{
              transform: l1ItemStyle?.transform
                ? `${hasPerItemTransform ? 'rotate(-4deg) ' : ''}${l1ItemStyle.transform}`
                : undefined,
            }}
            innerClassName="relative inline-flex items-center justify-center"
            innerStyle={{
              padding: `${Math.max(5, Math.round((l1Multi ? 36 : 30) * scale))}px ${Math.max(10, Math.round(76 * scale))}px`,
            }}
          >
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
            <span
              data-vip-layer="line1"
              className="relative z-10 whitespace-nowrap text-center"
              style={{
                fontFamily: "'Kaushan Script', 'Dancing Script', cursive",
                fontWeight: 700,
                fontSize: `${l1Px}px`,
                lineHeight: l1Multi ? 1.06 : 1.04,
                color: primaryColor,
                textShadow: `0 ${Math.max(2, Math.round(9 * scale))}px ${Math.max(4, Math.round(22 * scale))}px rgba(0,0,0,0.68), 0 ${Math.max(1, Math.round(2 * scale))}px 0 rgba(0,0,0,0.55)`,
              }}
            >
              {renderBalancedText(l1Lines)}
            </span>
          </VipItemSafeGuard>
        )}
        {showLine2 && (
          <VipItemSafeGuard
            itemId="line2"
            signature={fitSignature}
            widthPct={widthPct2}
            opticalFitEnabled={opticalFitEnabled}
            autoSafeGuard={autoSafeGuard}
            outerClassName="inline-flex flex-col items-center"
            outerStyle={{
              marginTop: `${Math.max(2, Math.round(18 * scale))}px`,
              transform: l2ItemStyle?.transform
                ? `${hasPerItemTransform ? 'rotate(-4deg) ' : ''}${l2ItemStyle.transform}`
                : hasPerItemTransform
                ? 'rotate(-4deg)'
                : undefined,
            }}
            innerClassName="relative inline-flex flex-col items-center"
          >
            <span
              data-vip-layer="line2"
              className="whitespace-nowrap text-center"
              style={{
                fontFamily: "'Kaushan Script', 'Dancing Script', cursive",
                fontWeight: 700,
                fontSize: `${l2Px}px`,
                lineHeight: l2Multi ? 1.08 : 1.06,
                color: secondaryColor,
                textShadow: `0 ${Math.max(2, Math.round(6 * scale))}px ${Math.max(4, Math.round(20 * scale))}px rgba(0,0,0,0.9)`,
              }}
            >
              {renderBalancedText(l2Lines)}
            </span>
            <svg aria-hidden="true" viewBox="0 0 600 32" preserveAspectRatio="none" style={{ width: '92%', height: `${Math.max(3, Math.round(18 * scale))}px`, marginTop: `${Math.max(1, Math.round(4 * scale))}px` }}>
              <path d="M18,22 C160,6 390,4 584,13 C555,20 380,14 148,21 C88,24 42,27 18,22 Z" fill={accentColor} />
            </svg>
          </VipItemSafeGuard>
        )}
      </div>
    );
  }

  // Helper to combine a group base transform with an item's independent offset/rotation
  const itemTransform = (base: string | undefined, item: React.CSSProperties | undefined): string | undefined => {
    const t = [hasPerItemTransform && base ? base : '', item?.transform || ''].filter(Boolean).join(' ');
    return t || undefined;
  };

  // ── VIP 2: Swiss Slanted ──────────────────────────────────────────────────
  if (effect === 'vip_swiss_slanted') {
    const l1D = baseSizeDesign * 1.72 * l1Scale * stackDamp;
    const l2D = baseSizeDesign * 1.24 * l2Scale * stackDamp;
    const l1Px = Math.max(6, Math.round(l1D * fitRatio(longest1, l1D, 0.49, 80, 0, 1.07, 1) * scale));
    const l2Px = Math.max(5, Math.round(l2D * fitRatio(longest2, l2D, 0.49, 360, 0, 1.07, 2) * scale));
    const barH = Math.max(2.5, Math.round(16 * scale));
    const baseRot = 'rotate(-5deg)';
    return wrap(
      <div data-vip-bounds="true" className="flex flex-col items-center justify-center" style={{ transform: hasPerItemTransform ? undefined : baseRot }}>
        {showLine1 && (
          <VipItemSafeGuard
            itemId="line1"
            signature={fitSignature}
            widthPct={widthPct1}
            opticalFitEnabled={opticalFitEnabled}
            autoSafeGuard={autoSafeGuard}
            outerClassName="flex flex-col items-center"
            outerStyle={{ transform: itemTransform(baseRot, l1ItemStyle), transformOrigin: 'center center' }}
            innerClassName="flex flex-col items-center"
          >
            <div className="w-full flex items-center justify-between" style={{ gap: `${Math.max(4, Math.round(18 * scale))}px`, marginBottom: `${Math.max(2, Math.round(10 * scale))}px` }}>
              <div style={{ width: '46%', height: `${barH}px`, backgroundColor: bandColor, transform: 'skewX(-18deg)' }} />
              <div style={{ width: '28%', height: `${Math.max(2, Math.round(barH * 0.72))}px`, backgroundColor: accentColor, transform: 'skewX(-18deg)' }} />
            </div>
            <span data-vip-layer="line1" className="whitespace-nowrap text-center" style={{ fontFamily: "'Barlow Condensed', 'Oswald', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l1Px}px`, lineHeight: l1Multi ? 1.0 : 0.96, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(28 * scale))}px rgba(0,0,0,0.82)` }}>{renderBalancedText(l1Lines)}</span>
          </VipItemSafeGuard>
        )}
        {showLine2 && (
          <VipItemSafeGuard
            itemId="line2"
            signature={fitSignature}
            widthPct={widthPct2}
            opticalFitEnabled={opticalFitEnabled}
            autoSafeGuard={autoSafeGuard}
            outerClassName="inline-flex flex-col items-end"
            outerStyle={{ marginTop: `${Math.max(2, Math.round(10 * scale))}px`, transform: itemTransform(baseRot, l2ItemStyle), transformOrigin: 'center center' }}
            innerClassName="inline-flex flex-col items-end"
          >
            <div className="flex items-center" style={{ gap: `${Math.max(4, Math.round(20 * scale))}px` }}>
              <div className="shrink-0" style={{ width: `${Math.max(12, Math.round(145 * scale))}px`, height: `${Math.max(2, Math.round(barH * 0.95))}px`, backgroundColor: bandColor, transform: 'skewX(-18deg)' }} />
              <span data-vip-layer="line2" className="whitespace-nowrap text-center" style={{ fontFamily: "'Barlow Condensed', 'Oswald', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l2Px}px`, lineHeight: l2Multi ? 1.02 : 0.98, color: secondaryColor, textShadow: `0 ${Math.max(2, Math.round(9 * scale))}px ${Math.max(4, Math.round(24 * scale))}px rgba(0,0,0,0.88)` }}>{renderBalancedText(l2Lines)}</span>
              <div aria-hidden="true" className="flex items-end shrink-0" style={{ gap: `${Math.max(2, Math.round(12 * scale))}px` }}>
                {[0, 1].map((i) => (
                  <span key={i} style={{ display: 'inline-block', width: `${Math.max(5, Math.round(52 * scale))}px`, height: `${Math.max(5, Math.round(44 * scale))}px`, backgroundColor: accentColor, transform: 'skewX(-18deg)' }} />
                ))}
              </div>
            </div>
            <div style={{ width: '72%', height: `${Math.max(1.5, Math.round(8 * scale))}px`, marginTop: `${Math.max(2, Math.round(12 * scale))}px`, backgroundColor: accentColor, transform: 'skewX(-18deg)' }} />
          </VipItemSafeGuard>
        )}
      </div>
    );
  }

  // ── VIP 3: Cathedral Didone ───────────────────────────────────────────────
  if (effect === 'vip_cathedral_didone') {
    const l1D = baseSizeDesign * 1.66 * l1Scale * stackDamp;
    const l2D = baseSizeDesign * 0.52 * l2Scale * stackDamp;
    const l1Px = Math.max(6, Math.round(l1D * fitRatio(longest1, l1D, 0.58, 220, 0, 1.02, 1) * scale));
    const l2Px = Math.max(5, Math.round(l2D * fitRatio(longest2, l2D, 0.68, 220, 0.28, 1.02, 2) * scale));
    const pillar = (
      <div aria-hidden="true" className="flex flex-col items-center justify-center shrink-0" style={{ height: `${Math.max(32, Math.round(360 * scale))}px` }}>
        <div style={{ flex: 1, width: `${Math.max(1.2, Math.round(3 * scale))}px`, background: `linear-gradient(to bottom, transparent, ${accentColor})` }} />
        <div style={{ margin: `${Math.max(1, Math.round(6 * scale))}px 0` }}><DiamondStar size={Math.max(9, Math.round(40 * scale))} color={accentColor} scale={scale} /></div>
        <div style={{ flex: 1, width: `${Math.max(1.2, Math.round(3 * scale))}px`, background: `linear-gradient(to bottom, ${accentColor}, transparent)` }} />
      </div>
    );
    return wrap(
      <div data-vip-bounds="true" className="relative z-10 flex items-center justify-center" style={{ gap: `${Math.max(6, Math.round(48 * scale))}px` }}>
        {pillar}
        <div className="flex flex-col items-center justify-center">
          {showLine1 && (
            <VipItemSafeGuard itemId="line1" signature={fitSignature} widthPct={widthPct1} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerStyle={l1ItemStyle}>
              <span data-vip-layer="line1" className="whitespace-nowrap text-center" style={{ fontFamily: "'Bodoni Moda', 'Playfair Display', serif", fontWeight: 700, fontSize: `${l1Px}px`, lineHeight: l1Multi ? 1.04 : 1.0, color: primaryColor, letterSpacing: '-0.015em', textShadow: `0 ${Math.max(1, Math.round(4 * scale))}px 0 rgba(120,53,15,0.72), 0 ${Math.max(2, Math.round(8 * scale))}px 0 rgba(45,12,4,0.65), 0 ${Math.max(4, Math.round(18 * scale))}px ${Math.max(6, Math.round(32 * scale))}px rgba(0,0,0,0.78)` }}>{renderBalancedText(l1Lines)}</span>
            </VipItemSafeGuard>
          )}
          {showLine2 && (
            <VipItemSafeGuard itemId="line2" signature={fitSignature} widthPct={widthPct2} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerStyle={l2ItemStyle}>
              <span data-vip-layer="line2" className="whitespace-nowrap text-center uppercase" style={{ marginTop: `${Math.max(2, Math.round(22 * scale))}px`, fontFamily: "'Cinzel', 'Cormorant Garamond', serif", fontWeight: 600, fontSize: `${l2Px}px`, lineHeight: l2Multi ? 1.24 : 1.2, color: secondaryColor, letterSpacing: '0.26em', textShadow: `0 ${Math.max(1, Math.round(4 * scale))}px ${Math.max(3, Math.round(14 * scale))}px rgba(0,0,0,0.85)` }}>{renderBalancedText(l2Lines)}</span>
              <div aria-hidden="true" className="flex items-center justify-center" style={{ marginTop: `${Math.max(3, Math.round(22 * scale))}px`, gap: `${Math.max(3, Math.round(14 * scale))}px` }}>
                <div style={{ width: `${Math.max(18, Math.round(180 * scale))}px`, height: `${Math.max(1, Math.round(2.5 * scale))}px`, background: `linear-gradient(to right, transparent, ${accentColor})` }} />
                <DiamondStar size={Math.max(7, Math.round(32 * scale))} color={accentColor} scale={scale} />
                <div style={{ width: `${Math.max(18, Math.round(180 * scale))}px`, height: `${Math.max(1, Math.round(2.5 * scale))}px`, background: `linear-gradient(to left, transparent, ${accentColor})` }} />
              </div>
            </VipItemSafeGuard>
          )}
        </div>
        {pillar}
      </div>,
      <div aria-hidden="true" className="absolute" style={{ inset: '-22%', background: 'radial-gradient(ellipse 46% 52% at 50% 44%, rgba(253,224,71,0.22) 0%, rgba(245,158,11,0.08) 42%, transparent 72%)', pointerEvents: 'none' }} />
    );
  }

  // ── VIP 4: Concert 3D Block ───────────────────────────────────────────────
  if (effect === 'vip_concert_3d_block') {
    const l1D = baseSizeDesign * 1.62 * l1Scale * stackDamp;
    const l2D = baseSizeDesign * 1.46 * l2Scale * stackDamp;
    const l1Px = Math.max(6, Math.round(l1D * fitRatio(longest1, l1D, 0.52, 80, 0.02, 1.06, 1) * scale));
    const l2Px = Math.max(6, Math.round(l2D * fitRatio(longest2, l2D, 0.52, 80, 0.02, 1.06, 2) * scale));
    const s3d = buildExtrude3dShadow(accentColor, bandColor, scale, 13);
    const baseRot = 'rotate(-2deg)';
    return wrap(
      <div data-vip-bounds="true" className="flex flex-col items-center justify-center" style={{ transform: hasPerItemTransform ? undefined : baseRot }}>
        {showLine1 && (
          <VipItemSafeGuard itemId="line1" signature={fitSignature} widthPct={widthPct1} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerClassName="flex flex-col items-center" outerStyle={{ transform: itemTransform(baseRot, l1ItemStyle), transformOrigin: 'center center' }} innerClassName="flex flex-col items-center">
            <div aria-hidden="true" style={{ width: '78%', minWidth: `${Math.max(40, Math.round(280 * scale))}px`, height: `${Math.max(1.5, Math.round(6 * scale))}px`, marginBottom: `${Math.max(3, Math.round(18 * scale))}px`, background: `linear-gradient(to right, transparent, ${accentColor} 18%, ${accentColor} 82%, transparent)`, borderRadius: '999px', boxShadow: `0 0 ${Math.max(2, Math.round(12 * scale))}px ${accentColor}` }} />
            <span data-vip-layer="line1" className="whitespace-nowrap text-center uppercase tracking-[0.02em]" style={{ fontFamily: "'Barlow Condensed', 'Anton', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l1Px}px`, lineHeight: l1Multi ? 1.0 : 0.96, color: primaryColor, transform: 'skewX(-6deg)', textShadow: s3d }}>{renderBalancedText(l1Lines)}</span>
          </VipItemSafeGuard>
        )}
        {showLine2 && (
          <VipItemSafeGuard itemId="line2" signature={fitSignature} widthPct={widthPct2} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerClassName="flex flex-col items-center" outerStyle={{ marginTop: `${Math.max(2, Math.round(10 * scale))}px`, transform: itemTransform(baseRot, l2ItemStyle), transformOrigin: 'center center' }} innerClassName="flex flex-col items-center">
            <span data-vip-layer="line2" className="whitespace-nowrap text-center uppercase tracking-[0.02em]" style={{ fontFamily: "'Barlow Condensed', 'Anton', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l2Px}px`, lineHeight: l2Multi ? 1.0 : 0.98, color: secondaryColor, transform: 'skewX(-6deg)', textShadow: s3d }}>{renderBalancedText(l2Lines)}</span>
          </VipItemSafeGuard>
        )}
      </div>
    );
  }

  // ── VIP 5: Modern Minimalis Elegan ────────────────────────────────────────
  if (effect === 'vip_modern_minimalist') {
    const l1D = baseSizeDesign * 1.42 * l1Scale * stackDamp;
    const l2D = baseSizeDesign * 0.48 * l2Scale * stackDamp;
    const l1Px = Math.max(6, Math.round(l1D * fitRatio(longest1, l1D, 0.58, 60, 0, 1.03, 1) * scale));
    const l2Px = Math.max(5, Math.round(l2D * fitRatio(longest2, l2D, 0.66, 360, 0.28, 1.03, 2) * scale));
    const lineW = Math.max(12, Math.round(130 * scale));
    const lineH = Math.max(1, Math.round(2.5 * scale));
    return wrap(
      <div data-vip-bounds="true" className="flex flex-col items-center justify-center">
        {showLine1 && (
          <VipItemSafeGuard itemId="line1" signature={fitSignature} widthPct={widthPct1} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerStyle={l1ItemStyle}>
            <span data-vip-layer="line1" className="whitespace-nowrap text-center tracking-[-0.015em]" style={{ fontFamily: "'Outfit', 'Plus Jakarta Sans', sans-serif", fontWeight: 800, fontStyle: 'italic', fontSize: `${l1Px}px`, lineHeight: l1Multi ? 1.06 : 1.04, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(28 * scale))}px rgba(0,0,0,0.58)` }}>{renderBalancedText(l1Lines)}</span>
          </VipItemSafeGuard>
        )}
        {showLine2 && (
          <VipItemSafeGuard itemId="line2" signature={fitSignature} widthPct={widthPct2} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerClassName="flex items-center justify-center" outerStyle={{ marginTop: `${Math.max(3, Math.round(20 * scale))}px`, ...l2ItemStyle }} innerClassName="flex items-center justify-center" innerStyle={{ gap: `${Math.max(4, Math.round(22 * scale))}px` }}>
            <span aria-hidden="true" className="shrink-0" style={{ width: `${lineW}px`, height: `${lineH}px`, backgroundColor: accentColor, opacity: 0.85 }} />
            <span data-vip-layer="line2" className="whitespace-nowrap text-center uppercase" style={{ fontFamily: "'Plus Jakarta Sans', 'Montserrat', sans-serif", fontWeight: 600, fontSize: `${l2Px}px`, lineHeight: l2Multi ? 1.24 : 1.2, color: secondaryColor, letterSpacing: '0.26em', textShadow: `0 ${Math.max(1, Math.round(5 * scale))}px ${Math.max(3, Math.round(16 * scale))}px rgba(0,0,0,0.75)` }}>{renderBalancedText(l2Lines)}</span>
            <span aria-hidden="true" className="shrink-0" style={{ width: `${lineW}px`, height: `${lineH}px`, backgroundColor: accentColor, opacity: 0.85 }} />
          </VipItemSafeGuard>
        )}
      </div>
    );
  }

  // ── VIP 6: Geometric Worship ──────────────────────────────────────────────
  if (effect === 'vip_geometric_worship') {
    const l1D = baseSizeDesign * 1.56 * l1Scale * stackDamp;
    const l2D = baseSizeDesign * 1.12 * l2Scale * stackDamp;
    const l1Px = Math.max(6, Math.round(l1D * fitRatio(longest1, l1D, 0.5, 60, 0, 1.06, 1) * scale));
    const l2Px = Math.max(5, Math.round(l2D * fitRatio(longest2, l2D, 0.52, 260, 0, 1.06, 2) * scale));
    const slashW = Math.max(3, Math.round(18 * scale));
    const slashH = Math.max(14, Math.round(135 * scale));
    const baseRot = 'rotate(-4deg)';
    return wrap(
      <div data-vip-bounds="true" className="flex flex-col items-center justify-center" style={{ transform: hasPerItemTransform ? undefined : baseRot }}>
        {showLine1 && (
          <VipItemSafeGuard itemId="line1" signature={fitSignature} widthPct={widthPct1} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerStyle={{ transform: itemTransform(baseRot, l1ItemStyle), transformOrigin: 'center center' }}>
            <span data-vip-layer="line1" className="whitespace-nowrap text-center" style={{ fontFamily: "'Barlow Condensed', 'Oswald', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l1Px}px`, lineHeight: l1Multi ? 1.0 : 0.96, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(28 * scale))}px rgba(0,0,0,0.78)` }}>{renderBalancedText(l1Lines)}</span>
          </VipItemSafeGuard>
        )}
        {showLine2 && (
          <VipItemSafeGuard itemId="line2" signature={fitSignature} widthPct={widthPct2} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerClassName="flex items-center justify-center" outerStyle={{ marginTop: `${Math.max(3, Math.round(16 * scale))}px`, transform: itemTransform(baseRot, l2ItemStyle), transformOrigin: 'center center' }} innerClassName="flex items-center justify-center" innerStyle={{ gap: `${Math.max(4, Math.round(18 * scale))}px` }}>
            <div aria-hidden="true" className="flex items-center shrink-0" style={{ gap: `${Math.max(2, Math.round(10 * scale))}px` }}>
              <span style={{ width: `${slashW}px`, height: `${slashH}px`, backgroundColor: accentColor, transform: 'skewX(-18deg)' }} />
              <span style={{ width: `${Math.max(2, Math.round(slashW * 0.65))}px`, height: `${slashH}px`, backgroundColor: bandColor, transform: 'skewX(-18deg)' }} />
            </div>
            <div style={{ backgroundColor: accentColor, transform: 'skewX(-12deg)', padding: `${Math.max(4, Math.round((l2Multi ? 22 : 16) * scale))}px ${Math.max(8, Math.round(48 * scale))}px`, boxShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(26 * scale))}px rgba(0,0,0,0.65)` }}>
              <span data-vip-layer="line2" className="block whitespace-nowrap text-center" style={{ fontFamily: "'Barlow Condensed', 'Oswald', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l2Px}px`, lineHeight: l2Multi ? 1.02 : 0.98, color: secondaryColor, transform: 'skewX(4deg)' }}>{renderBalancedText(l2Lines)}</span>
            </div>
            <div aria-hidden="true" className="flex items-center shrink-0" style={{ gap: `${Math.max(2, Math.round(10 * scale))}px` }}>
              <span style={{ width: `${Math.max(2, Math.round(slashW * 0.65))}px`, height: `${slashH}px`, backgroundColor: bandColor, transform: 'skewX(-18deg)' }} />
              <span style={{ width: `${slashW}px`, height: `${slashH}px`, backgroundColor: accentColor, transform: 'skewX(-18deg)' }} />
            </div>
          </VipItemSafeGuard>
        )}
      </div>
    );
  }

  // ── VIP 7: Script Modern + Frame ──────────────────────────────────────────
  if (effect === 'vip_script_frame') {
    const l1D = baseSizeDesign * 1.66 * l1Scale * stackDamp;
    const l2D = baseSizeDesign * 0.48 * l2Scale * stackDamp;
    const l1Px = Math.max(6, Math.round(l1D * fitRatio(longest1, l1D, 0.54, 170, 0, 1.06, 1) * scale));
    const l2Px = Math.max(5, Math.round(l2D * fitRatio(longest2, l2D, 0.66, 200, 0.26, 1.02, 2) * scale));
    const borderW = Math.max(1.5, Math.round(5 * scale));
    const borderStroke = `${borderW}px solid ${accentColor}`;
    return wrap(
      <div
        data-vip-bounds="true"
        className="relative flex flex-col items-center justify-center"
        style={{
          minWidth: hasPerItemTransform ? undefined : `${Math.max(120, Math.round(1120 * scale))}px`,
          padding: `${Math.max(10, Math.round(50 * scale))}px ${Math.max(14, Math.round(76 * scale))}px ${Math.max(12, Math.round((l2Multi ? 36 : 64) * scale))}px`,
          borderTop: hasPerItemTransform ? undefined : borderStroke,
          borderLeft: hasPerItemTransform ? undefined : borderStroke,
          borderRight: hasPerItemTransform ? undefined : borderStroke,
          borderBottom: hasPerItemTransform ? undefined : (showLine2 && !l2Multi ? 'none' : borderStroke),
          boxShadow: hasPerItemTransform ? undefined : `0 0 ${Math.max(4, Math.round(24 * scale))}px rgba(245,197,66,0.38)`,
        }}
      >
        {!hasPerItemTransform && (
          <>
            <div aria-hidden="true" style={{ position: 'absolute', left: `${-Math.round(6 * scale)}px`, top: '42%', width: `${Math.max(5, Math.round(16 * scale))}px`, height: `${Math.max(5, Math.round(16 * scale))}px`, borderRadius: '999px', backgroundColor: '#FFFBEB', boxShadow: `0 0 ${Math.max(6, Math.round(28 * scale))}px ${accentColor}` }} />
            <div aria-hidden="true" style={{ position: 'absolute', right: `${-Math.round(6 * scale)}px`, top: '54%', width: `${Math.max(5, Math.round(16 * scale))}px`, height: `${Math.max(5, Math.round(16 * scale))}px`, borderRadius: '999px', backgroundColor: '#FFFBEB', boxShadow: `0 0 ${Math.max(6, Math.round(28 * scale))}px ${accentColor}` }} />
          </>
        )}
        {showLine1 && (
          <VipItemSafeGuard itemId="line1" signature={fitSignature} widthPct={widthPct1} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerStyle={l1ItemStyle}>
            <span data-vip-layer="line1" className="whitespace-nowrap text-center" style={{ fontFamily: "'Kaushan Script', 'Dancing Script', cursive", fontWeight: 700, fontSize: `${l1Px}px`, lineHeight: l1Multi ? 1.06 : 1.0, color: primaryColor, transform: 'rotate(-4deg)', textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(26 * scale))}px rgba(0,0,0,0.75)` }}>{renderBalancedText(l1Lines)}</span>
            <svg aria-hidden="true" viewBox="0 0 600 32" preserveAspectRatio="none" style={{ width: '74%', height: `${Math.max(3, Math.round(18 * scale))}px`, marginTop: `${Math.max(2, Math.round(12 * scale))}px`, transform: 'rotate(-2deg)' }}>
              <path d="M18,22 C170,6 400,4 584,14 C548,22 375,14 148,22 C88,24 42,27 18,22 Z" fill={accentColor} />
            </svg>
          </VipItemSafeGuard>
        )}
        {showLine2 && !l2Multi && !hasPerItemTransform && (
          <VipItemSafeGuard
            itemId="line2"
            signature={fitSignature}
            widthPct={widthPct2}
            opticalFitEnabled={opticalFitEnabled}
            autoSafeGuard={autoSafeGuard}
            fullWidthOuter
            outerClassName="items-center justify-center"
            outerStyle={{ position: 'absolute', bottom: `${-Math.max(5, Math.round(18 * scale))}px`, left: 0, right: 0 }}
            innerClassName="flex items-center justify-center w-full"
            innerStyle={{ gap: `${Math.max(4, Math.round(22 * scale))}px` }}
          >
            <span aria-hidden="true" style={{ flex: 1, height: `${borderW}px`, backgroundColor: accentColor }} />
            <span data-vip-layer="line2" className="whitespace-nowrap text-center uppercase" style={{ fontFamily: "'Plus Jakarta Sans', 'Montserrat', sans-serif", fontWeight: 700, fontSize: `${l2Px}px`, lineHeight: 1.05, color: secondaryColor, letterSpacing: '0.24em', textShadow: `0 ${Math.max(1, Math.round(5 * scale))}px ${Math.max(3, Math.round(14 * scale))}px rgba(0,0,0,0.85)` }}>{renderBalancedText(l2Lines)}</span>
            <span aria-hidden="true" style={{ flex: 1, height: `${borderW}px`, backgroundColor: accentColor }} />
          </VipItemSafeGuard>
        )}
        {showLine2 && (l2Multi || hasPerItemTransform) && (
          <VipItemSafeGuard
            itemId="line2"
            signature={fitSignature}
            widthPct={widthPct2}
            opticalFitEnabled={opticalFitEnabled}
            autoSafeGuard={autoSafeGuard}
            outerClassName="relative z-10 flex items-center justify-center"
            outerStyle={{ marginTop: `${Math.max(6, Math.round(26 * scale))}px`, ...l2ItemStyle }}
            innerClassName="relative z-10 flex items-center justify-center"
          >
            <span data-vip-layer="line2" className="whitespace-nowrap text-center uppercase" style={{ fontFamily: "'Plus Jakarta Sans', 'Montserrat', sans-serif", fontWeight: 700, fontSize: `${l2Px}px`, lineHeight: 1.22, color: secondaryColor, letterSpacing: '0.2em', textShadow: `0 ${Math.max(1, Math.round(5 * scale))}px ${Math.max(3, Math.round(14 * scale))}px rgba(0,0,0,0.85)` }}>{renderBalancedText(l2Lines)}</span>
          </VipItemSafeGuard>
        )}
      </div>,
      <div aria-hidden="true" className="absolute" style={{ inset: '-22%', background: 'radial-gradient(ellipse 52% 52% at 50% 50%, rgba(168,85,247,0.28) 0%, transparent 72%)', pointerEvents: 'none' }} />
    );
  }

  // ── VIP 8: Bold Sans Serif Impact ─────────────────────────────────────────
  if (effect === 'vip_bold_impact') {
    const l1D = baseSizeDesign * 1.72 * l1Scale * stackDamp;
    const l2D = baseSizeDesign * 1.12 * l2Scale * stackDamp;
    const l1Px = Math.max(6, Math.round(l1D * fitRatio(longest1, l1D, 0.5, 60, 0.01, 1.06, 1) * scale));
    const l2Px = Math.max(5, Math.round(l2D * fitRatio(longest2, l2D, 0.52, 410, 0, 1.06, 2) * scale));
    const doubleBar = (
      <div aria-hidden="true" className="flex flex-col shrink-0" style={{ gap: `${Math.max(2, Math.round(10 * scale))}px`, width: `${Math.max(12, Math.round(115 * scale))}px` }}>
        <span style={{ height: `${Math.max(1.5, Math.round(6 * scale))}px`, backgroundColor: bandColor, transform: 'skewX(-18deg)' }} />
        <span style={{ height: `${Math.max(1.5, Math.round(6 * scale))}px`, backgroundColor: bandColor, transform: 'skewX(-18deg)', opacity: 0.9 }} />
      </div>
    );
    const baseRot = 'rotate(-3.5deg)';
    return wrap(
      <div data-vip-bounds="true" className="flex flex-col items-center justify-center" style={{ transform: hasPerItemTransform ? undefined : baseRot }}>
        {showLine1 && (
          <VipItemSafeGuard itemId="line1" signature={fitSignature} widthPct={widthPct1} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerStyle={{ transform: itemTransform(baseRot, l1ItemStyle), transformOrigin: 'center center' }}>
            <span data-vip-layer="line1" className="whitespace-nowrap text-center uppercase tracking-[0.01em]" style={{ fontFamily: "'Barlow Condensed', 'Anton', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l1Px}px`, lineHeight: l1Multi ? 1.0 : 0.96, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(12 * scale))}px ${Math.max(4, Math.round(28 * scale))}px rgba(0,0,0,0.68)` }}>{renderBalancedText(l1Lines)}</span>
          </VipItemSafeGuard>
        )}
        {showLine2 && (
          <VipItemSafeGuard itemId="line2" signature={fitSignature} widthPct={widthPct2} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerClassName="flex items-center justify-center" outerStyle={{ marginTop: `${Math.max(3, Math.round(16 * scale))}px`, transform: itemTransform(baseRot, l2ItemStyle), transformOrigin: 'center center' }} innerClassName="flex items-center justify-center" innerStyle={{ gap: `${Math.max(4, Math.round(22 * scale))}px` }}>
            {doubleBar}
            <div style={{ backgroundColor: accentColor, transform: 'skewX(-10deg)', padding: `${Math.max(4, Math.round((l2Multi ? 22 : 16) * scale))}px ${Math.max(10, Math.round(52 * scale))}px`, boxShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(26 * scale))}px rgba(0,0,0,0.52)` }}>
              <span data-vip-layer="line2" className="block whitespace-nowrap text-center uppercase" style={{ fontFamily: "'Barlow Condensed', 'Anton', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l2Px}px`, lineHeight: l2Multi ? 1.02 : 0.98, color: secondaryColor }}>{renderBalancedText(l2Lines)}</span>
            </div>
            {doubleBar}
          </VipItemSafeGuard>
        )}
      </div>
    );
  }

  // ── VIP 9: Classic Modern Serif ───────────────────────────────────────────
  if (effect === 'vip_classic_modern_serif') {
    const l1D = baseSizeDesign * 1.52 * l1Scale * stackDamp;
    const l2D = baseSizeDesign * 0.52 * l2Scale * stackDamp;
    const l1Px = Math.max(6, Math.round(l1D * fitRatio(longest1, l1D, 0.56, 60, 0, 1.02, 1) * scale));
    const l2Px = Math.max(5, Math.round(l2D * fitRatio(longest2, l2D, 0.66, 80, 0.28, 1.02, 2) * scale));
    const crossH = Math.max(10, Math.round(52 * scale));
    const crossW = Math.max(2, Math.round(6 * scale));
    return wrap(
      <div data-vip-bounds="true" className="relative z-10 flex flex-col items-center justify-center">
        {showLine1 && (
          <VipItemSafeGuard itemId="line1" signature={fitSignature} widthPct={widthPct1} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerClassName="flex flex-col items-center" outerStyle={l1ItemStyle} innerClassName="flex flex-col items-center">
            <span data-vip-layer="line1" className="whitespace-nowrap text-center" style={{ fontFamily: "'Playfair Display', 'Bodoni Moda', serif", fontWeight: 700, fontSize: `${l1Px}px`, lineHeight: l1Multi ? 1.06 : 1.04, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(8 * scale))}px ${Math.max(4, Math.round(24 * scale))}px rgba(0,0,0,0.68)` }}>{renderBalancedText(l1Lines)}</span>
            <div aria-hidden="true" className="flex items-center justify-center" style={{ margin: `${Math.max(4, Math.round(18 * scale))}px 0`, gap: `${Math.max(4, Math.round(20 * scale))}px` }}>
              <span style={{ width: `${Math.max(24, Math.round(220 * scale))}px`, height: `${Math.max(1, Math.round(3 * scale))}px`, background: `linear-gradient(to right, transparent, ${accentColor})` }} />
              <svg viewBox="0 0 28 38" style={{ width: `${Math.round(crossH * 0.72)}px`, height: `${crossH}px`, filter: `drop-shadow(0 0 ${Math.max(2, Math.round(10 * scale))}px ${accentColor})` }}>
                <rect x="11" y="0" width={Math.max(4, 6)} height="38" rx="1" fill={accentColor} />
                <rect x="2" y="10" width="24" height={crossW > 0 ? 6 : 5} rx="1" fill={accentColor} />
              </svg>
              <span style={{ width: `${Math.max(24, Math.round(220 * scale))}px`, height: `${Math.max(1, Math.round(3 * scale))}px`, background: `linear-gradient(to left, transparent, ${accentColor})` }} />
            </div>
          </VipItemSafeGuard>
        )}
        {showLine2 && (
          <VipItemSafeGuard itemId="line2" signature={fitSignature} widthPct={widthPct2} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerStyle={l2ItemStyle}>
            <span data-vip-layer="line2" className="whitespace-nowrap text-center uppercase" style={{ fontFamily: "'Plus Jakarta Sans', 'Cinzel', sans-serif", fontWeight: 600, fontSize: `${l2Px}px`, lineHeight: l2Multi ? 1.24 : 1.2, color: secondaryColor, letterSpacing: '0.26em', textShadow: `0 ${Math.max(1, Math.round(5 * scale))}px ${Math.max(3, Math.round(16 * scale))}px rgba(0,0,0,0.78)` }}>{renderBalancedText(l2Lines)}</span>
          </VipItemSafeGuard>
        )}
      </div>,
      <div aria-hidden="true" className="absolute" style={{ inset: '-22%', background: 'radial-gradient(ellipse 48% 54% at 50% 42%, rgba(251,146,60,0.22) 0%, rgba(185,28,28,0.12) 48%, transparent 78%)', pointerEvents: 'none' }} />
    );
  }

  // ── VIP 10: Neon Clean Modern ─────────────────────────────────────────────
  if (effect === 'vip_neon_clean_modern') {
    const l1D = baseSizeDesign * 1.68 * l1Scale * stackDamp;
    const l2D = baseSizeDesign * 0.98 * l2Scale * stackDamp;
    const l1Px = Math.max(6, Math.round(l1D * fitRatio(longest1, l1D, 0.5, 250, 0, 1.04, 1) * scale));
    const l2Px = Math.max(5, Math.round(l2D * fitRatio(longest2, l2D, 0.5, 250, 0, 1.04, 2) * scale));
    return wrap(
      <div data-vip-bounds="true" className="relative flex flex-col items-center justify-center" style={{ padding: `${Math.max(12, Math.round(64 * scale))}px ${Math.max(18, Math.round(108 * scale))}px` }}>
        {!hasPerItemTransform && (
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
        )}
        {showLine1 && (
          <VipItemSafeGuard itemId="line1" signature={fitSignature} widthPct={widthPct1} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerClassName="relative z-10 inline-flex flex-col items-center" outerStyle={l1ItemStyle}>
            <span data-vip-layer="line1" className="whitespace-nowrap text-center" style={{ fontFamily: "'Barlow Condensed', 'Oswald', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l1Px}px`, lineHeight: l1Multi ? 1.0 : 0.96, color: primaryColor, transform: 'rotate(-2deg)', textShadow: `0 ${Math.max(2, Math.round(12 * scale))}px ${Math.max(4, Math.round(28 * scale))}px rgba(0,0,0,0.82)` }}>{renderBalancedText(l1Lines)}</span>
          </VipItemSafeGuard>
        )}
        {showLine2 && (
          <VipItemSafeGuard itemId="line2" signature={fitSignature} widthPct={widthPct2} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerClassName="relative z-10 inline-flex flex-col items-center" outerStyle={{ marginTop: `${Math.max(3, Math.round(14 * scale))}px`, ...l2ItemStyle }}>
            <span data-vip-layer="line2" className="whitespace-nowrap text-center" style={{ fontFamily: "'Barlow Condensed', 'Oswald', sans-serif", fontWeight: 800, fontStyle: 'italic', fontSize: `${l2Px}px`, lineHeight: l2Multi ? 1.04 : 1.02, color: secondaryColor, transform: 'rotate(-2deg)', textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(24 * scale))}px rgba(0,0,0,0.82)` }}>{renderBalancedText(l2Lines)}</span>
          </VipItemSafeGuard>
        )}
      </div>
    );
  }

  // ── VIP 11: Worship Banner (Gold Crown + Brush Script + Yellow Brush) ─────
  if (effect === 'vip_worship_banner') {
    const l1D = baseSizeDesign * 1.48 * l1Scale * stackDamp;
    const l2D = baseSizeDesign * 0.78 * l2Scale * stackDamp;
    const l1Px = Math.max(6, Math.round(l1D * fitRatio(longest1, l1D, 0.56, 80, 0, 1.06, 1) * scale));
    const l2Px = Math.max(5, Math.round(l2D * fitRatio(longest2, l2D, 0.52, 170, 0, 1.06, 2) * scale));
    const crownW = Math.max(18, Math.round(145 * scale));
    const baseRot = 'rotate(-4deg)';
    return wrap(
      <div data-vip-bounds="true" className="relative flex flex-col items-center justify-center" style={{ transform: hasPerItemTransform ? undefined : baseRot }}>
        {showLine1 && (
          <VipItemSafeGuard
            itemId="line1"
            signature={fitSignature}
            widthPct={widthPct1}
            opticalFitEnabled={opticalFitEnabled}
            autoSafeGuard={autoSafeGuard}
            outerClassName="inline-flex items-center justify-center"
            outerStyle={{ transform: itemTransform(baseRot, l1ItemStyle), transformOrigin: 'center center' }}
            innerClassName="relative inline-flex items-center justify-center"
          >
            {/* Iconic golden crown moves WITH Baris 1 */}
            <svg aria-hidden="true" data-vip-bounds="true" viewBox="0 0 120 76" style={{ position: 'absolute', top: `${-Math.round(crownW * 0.56)}px`, left: '16%', width: `${crownW}px`, height: `${Math.round(crownW * 0.63)}px`, transform: 'rotate(-10deg)', filter: `drop-shadow(0 ${Math.max(2, Math.round(8 * scale))}px ${Math.max(3, Math.round(14 * scale))}px rgba(0,0,0,0.65))` }}>
              <path d="M12,64 L4,18 L36,40 L60,8 L84,40 L116,18 L108,64 Z" fill={accentColor} stroke="#78350F" strokeWidth="3" strokeLinejoin="round" />
              <circle cx="4" cy="14" r="6" fill="#FEF08A" />
              <circle cx="60" cy="6" r="7" fill="#FEF08A" />
              <circle cx="116" cy="14" r="6" fill="#FEF08A" />
              <rect x="12" y="60" width="96" height="10" rx="4" fill="#D97706" />
            </svg>
            <span data-vip-layer="line1" className="whitespace-nowrap text-center" style={{ fontFamily: "'Kaushan Script', 'Dancing Script', cursive", fontWeight: 700, fontSize: `${l1Px}px`, lineHeight: l1Multi ? 1.06 : 1.04, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(24 * scale))}px rgba(0,0,0,0.72)` }}>{renderBalancedText(l1Lines)}</span>
          </VipItemSafeGuard>
        )}
        {showLine2 && (
          <VipItemSafeGuard
            itemId="line2"
            signature={fitSignature}
            widthPct={widthPct2}
            opticalFitEnabled={opticalFitEnabled}
            autoSafeGuard={autoSafeGuard}
            outerClassName="inline-flex items-center justify-center"
            outerStyle={{ marginTop: `${Math.max(2, Math.round(10 * scale))}px`, transform: itemTransform(baseRot, l2ItemStyle), transformOrigin: 'center center' }}
            innerClassName="relative inline-flex items-center justify-center"
            innerStyle={{ padding: `${Math.max(4, Math.round((l2Multi ? 24 : 18) * scale))}px ${Math.max(10, Math.round(62 * scale))}px` }}
          >
            {/* Yellow brush banner moves WITH Baris 2 */}
            <svg aria-hidden="true" viewBox="0 0 900 130" preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible" style={{ filter: `drop-shadow(0 ${Math.max(2, Math.round(8 * scale))}px ${Math.max(3, Math.round(18 * scale))}px rgba(0,0,0,0.58))` }}>
              <path d="M22,26 L90,14 L856,12 L884,26 L844,44 L894,68 L852,96 L882,114 L84,120 L26,110 L62,88 L10,64 L54,42 Z" fill={bandColor} />
            </svg>
            <span data-vip-layer="line2" className="relative z-10 whitespace-nowrap text-center" style={{ fontFamily: "'Barlow Condensed', 'Montserrat', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l2Px}px`, lineHeight: l2Multi ? 1.04 : 1.02, color: secondaryColor }}>{renderBalancedText(l2Lines)}</span>
          </VipItemSafeGuard>
        )}
      </div>
    );
  }

  // ── VIP 12: Modern Circle Glow ────────────────────────────────────────────
  if (effect === 'vip_circle_glow') {
    const l1D = baseSizeDesign * 1.48 * l1Scale * stackDamp;
    const l2D = baseSizeDesign * 0.48 * l2Scale * stackDamp;
    const l1Px = Math.max(6, Math.round(l1D * fitRatio(longest1, l1D, 0.52, 60, 0, 1.02, 1) * scale));
    const l2Px = Math.max(5, Math.round(l2D * fitRatio(longest2, l2D, 0.66, 330, 0.26, 1.02, 2) * scale));
    const ringSize = Math.max(82, Math.round(760 * scale));
    return wrap(
      <div data-vip-bounds="true" className="relative flex items-center justify-center">
        {!hasPerItemTransform && (
          <div aria-hidden="true" data-vip-bounds="true" style={{ position: 'absolute', width: `${ringSize}px`, height: `${ringSize}px`, borderRadius: '999px', border: `${Math.max(2, Math.round(10 * scale))}px solid ${accentColor}`, boxShadow: `0 0 ${Math.max(10, Math.round(52 * scale))}px ${accentColor}, inset 0 0 ${Math.max(8, Math.round(44 * scale))}px rgba(253,224,71,0.32)` }} />
        )}
        <div className="relative z-10 flex flex-col items-center justify-center">
          {showLine1 && (
            <VipItemSafeGuard itemId="line1" signature={fitSignature} widthPct={widthPct1} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerStyle={l1ItemStyle}>
              <span data-vip-layer="line1" className="whitespace-nowrap text-center" style={{ fontFamily: "'Barlow Condensed', 'Montserrat', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l1Px}px`, lineHeight: l1Multi ? 1.02 : 0.98, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(28 * scale))}px rgba(15,8,40,0.85)` }}>{renderBalancedText(l1Lines)}</span>
            </VipItemSafeGuard>
          )}
          {showLine2 && (
            <VipItemSafeGuard itemId="line2" signature={fitSignature} widthPct={widthPct2} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerClassName="flex items-center justify-center" outerStyle={{ marginTop: `${Math.max(3, Math.round(18 * scale))}px`, ...l2ItemStyle }} innerClassName="flex items-center justify-center" innerStyle={{ gap: `${Math.max(4, Math.round(20 * scale))}px` }}>
              <span aria-hidden="true" className="shrink-0" style={{ width: `${Math.max(12, Math.round(115 * scale))}px`, height: `${Math.max(1, Math.round(2.5 * scale))}px`, backgroundColor: bandColor, opacity: 0.85 }} />
              <span data-vip-layer="line2" className="whitespace-nowrap text-center uppercase" style={{ fontFamily: "'Plus Jakarta Sans', 'Montserrat', sans-serif", fontWeight: 700, fontSize: `${l2Px}px`, lineHeight: l2Multi ? 1.24 : 1.2, color: secondaryColor, letterSpacing: '0.24em', textShadow: `0 ${Math.max(1, Math.round(5 * scale))}px ${Math.max(3, Math.round(16 * scale))}px rgba(0,0,0,0.88)` }}>{renderBalancedText(l2Lines)}</span>
              <span aria-hidden="true" className="shrink-0" style={{ width: `${Math.max(12, Math.round(115 * scale))}px`, height: `${Math.max(1, Math.round(2.5 * scale))}px`, backgroundColor: bandColor, opacity: 0.85 }} />
            </VipItemSafeGuard>
          )}
        </div>
      </div>
    );
  }

  // ── VIP 13: Elegant Flow ──────────────────────────────────────────────────
  if (effect === 'vip_elegant_flow') {
    const l1D = baseSizeDesign * 1.88 * l1Scale * stackDamp;
    const l2D = baseSizeDesign * 0.48 * l2Scale * stackDamp;
    const l1Px = Math.max(6, Math.round(l1D * fitRatio(longest1, l1D, 0.48, 80, 0, 1.03, 1) * scale));
    const l2Px = Math.max(5, Math.round(l2D * fitRatio(longest2, l2D, 0.68, 430, 0.32, 1.02, 2) * scale));
    return wrap(
      <div data-vip-bounds="true" className="flex flex-col items-center justify-center">
        {showLine1 && (
          <VipItemSafeGuard itemId="line1" signature={fitSignature} widthPct={widthPct1} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerClassName="flex flex-col items-center" outerStyle={l1ItemStyle} innerClassName="flex flex-col items-center">
            <span data-vip-layer="line1" className="whitespace-nowrap text-center" style={{ fontFamily: "'Great Vibes', 'Dancing Script', cursive", fontWeight: 700, fontSize: `${l1Px}px`, lineHeight: l1Multi ? 1.06 : 1.02, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(26 * scale))}px rgba(0,0,0,0.68)` }}>{renderBalancedText(l1Lines)}</span>
            <svg aria-hidden="true" viewBox="0 0 700 40" preserveAspectRatio="none" style={{ width: '68%', height: `${Math.max(3, Math.round(24 * scale))}px`, marginTop: `${-Math.max(1, Math.round(6 * scale))}px` }}>
              <path d="M24,32 C190,6 450,4 676,18 C620,26 420,16 168,28 C96,32 48,36 24,32 Z" fill={accentColor} />
            </svg>
          </VipItemSafeGuard>
        )}
        {showLine2 && (
          <VipItemSafeGuard itemId="line2" signature={fitSignature} widthPct={widthPct2} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerClassName="flex items-center justify-center" outerStyle={{ marginTop: `${Math.max(3, Math.round(18 * scale))}px`, ...l2ItemStyle }} innerClassName="flex items-center justify-center" innerStyle={{ gap: `${Math.max(4, Math.round(18 * scale))}px` }}>
            <span aria-hidden="true" className="shrink-0" style={{ width: `${Math.max(14, Math.round(145 * scale))}px`, height: `${Math.max(1, Math.round(2.5 * scale))}px`, background: `linear-gradient(to right, transparent, ${accentColor})` }} />
            <DiamondStar size={Math.max(5, Math.round(18 * scale))} color={accentColor} scale={scale} />
            <span data-vip-layer="line2" className="whitespace-nowrap text-center uppercase" style={{ fontFamily: "'Cinzel', 'Cormorant Garamond', serif", fontWeight: 700, fontSize: `${l2Px}px`, lineHeight: l2Multi ? 1.24 : 1.2, color: secondaryColor, letterSpacing: '0.28em', textShadow: `0 ${Math.max(1, Math.round(5 * scale))}px ${Math.max(3, Math.round(14 * scale))}px rgba(0,0,0,0.82)` }}>{renderBalancedText(l2Lines)}</span>
            <DiamondStar size={Math.max(5, Math.round(18 * scale))} color={accentColor} scale={scale} />
            <span aria-hidden="true" className="shrink-0" style={{ width: `${Math.max(14, Math.round(145 * scale))}px`, height: `${Math.max(1, Math.round(2.5 * scale))}px`, background: `linear-gradient(to left, transparent, ${accentColor})` }} />
          </VipItemSafeGuard>
        )}
      </div>
    );
  }

  // ── VIP 14: Grunge Modern ─────────────────────────────────────────────────
  if (effect === 'vip_grunge_modern') {
    const l1D = baseSizeDesign * 1.62 * l1Scale * stackDamp;
    const l2D = baseSizeDesign * 0.96 * l2Scale * stackDamp;
    const l1Px = Math.max(6, Math.round(l1D * fitRatio(longest1, l1D, 0.52, 190, 0.02, 1.06, 1) * scale));
    const l2Px = Math.max(5, Math.round(l2D * fitRatio(longest2, l2D, 0.52, 150, 0, 1.06, 2) * scale));
    const baseRot = 'rotate(-3.5deg)';
    return wrap(
      <div data-vip-bounds="true" className="flex flex-col items-center justify-center" style={{ transform: hasPerItemTransform ? undefined : baseRot }}>
        {showLine1 && (
          <VipItemSafeGuard
            itemId="line1"
            signature={fitSignature}
            widthPct={widthPct1}
            opticalFitEnabled={opticalFitEnabled}
            autoSafeGuard={autoSafeGuard}
            outerClassName="inline-flex items-center justify-center"
            outerStyle={{ transform: itemTransform(baseRot, l1ItemStyle), transformOrigin: 'center center' }}
            innerClassName="relative inline-flex items-center justify-center"
            innerStyle={{ padding: `${Math.max(5, Math.round((l1Multi ? 36 : 28) * scale))}px ${Math.max(12, Math.round(78 * scale))}px` }}
          >
            <svg aria-hidden="true" viewBox="0 0 1000 230" preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible" style={{ filter: `drop-shadow(0 ${Math.max(2, Math.round(12 * scale))}px ${Math.max(4, Math.round(22 * scale))}px rgba(0,0,0,0.82))` }}>
              <path d="M18,24 L74,10 L142,26 L218,8 L924,14 L982,22 L954,48 L996,76 L944,108 L992,142 L952,172 L980,206 L876,214 L760,202 L580,218 L118,214 L46,204 L74,174 L14,146 L52,114 L4,84 L48,54 Z" fill={bandColor} />
            </svg>
            <span data-vip-layer="line1" className="relative z-10 whitespace-nowrap text-center uppercase tracking-[0.02em]" style={{ fontFamily: "'Barlow Condensed', 'Anton', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l1Px}px`, lineHeight: l1Multi ? 1.0 : 0.96, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(6 * scale))}px 0 rgba(0,0,0,0.45)` }}>{renderBalancedText(l1Lines)}</span>
          </VipItemSafeGuard>
        )}
        {showLine2 && (
          <VipItemSafeGuard
            itemId="line2"
            signature={fitSignature}
            widthPct={widthPct2}
            opticalFitEnabled={opticalFitEnabled}
            autoSafeGuard={autoSafeGuard}
            outerClassName="inline-flex items-center justify-center"
            outerStyle={{ marginTop: `${-Math.max(2, Math.round(14 * scale))}px`, transform: itemTransform(baseRot, l2ItemStyle), transformOrigin: 'center center' }}
            innerClassName="relative inline-flex items-center justify-center"
            innerStyle={{ padding: `${Math.max(4, Math.round((l2Multi ? 24 : 18) * scale))}px ${Math.max(10, Math.round(60 * scale))}px` }}
          >
            <svg aria-hidden="true" viewBox="0 0 860 130" preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible" style={{ filter: `drop-shadow(0 ${Math.max(2, Math.round(8 * scale))}px ${Math.max(3, Math.round(18 * scale))}px rgba(0,0,0,0.75))` }}>
              <path d="M14,22 L68,12 L812,14 L848,28 L822,56 L854,84 L816,114 L64,120 L18,108 L46,78 L6,50 Z" fill={accentColor} />
            </svg>
            <span data-vip-layer="line2" className="relative z-10 whitespace-nowrap text-center uppercase" style={{ fontFamily: "'Barlow Condensed', 'Anton', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l2Px}px`, lineHeight: l2Multi ? 1.02 : 0.98, color: secondaryColor }}>{renderBalancedText(l2Lines)}</span>
          </VipItemSafeGuard>
        )}
      </div>
    );
  }

  // ── VIP 15: Futuristic Worship (Electric Blue Neon Cross + Modern Slant) ──
  if (effect === 'vip_futuristic_worship') {
    const l1D = baseSizeDesign * 1.62 * l1Scale * stackDamp;
    const l2D = baseSizeDesign * 0.96 * l2Scale * stackDamp;
    const crossHDesign = 390;
    const crossWDesign = Math.round(crossHDesign * 0.66);
    const gapDesign = 58;
    const reserved = crossWDesign + gapDesign + 40;
    const l1Px = Math.max(6, Math.round(l1D * fitRatio(longest1, l1D, 0.52, reserved, 0, 1.03, 1) * scale));
    const l2Px = Math.max(5, Math.round(l2D * fitRatio(longest2, l2D, 0.52, reserved, 0, 1.03, 2) * scale));
    const crossH = Math.max(36, Math.round(crossHDesign * scale));
    return wrap(
      <div data-vip-bounds="true" className="relative z-10 flex items-center justify-center" style={{ gap: `${Math.max(8, Math.round(gapDesign * scale))}px` }}>
        <svg aria-hidden="true" viewBox="0 0 120 180" style={{ width: `${Math.round(crossH * 0.66)}px`, height: `${crossH}px`, flexShrink: 0, filter: `drop-shadow(0 0 ${Math.max(6, Math.round(22 * scale))}px ${accentColor})` }}>
          <path d="M46 6 H74 V50 H112 V78 H74 V174 H46 V78 H8 V50 H46 Z" fill={bandColor} fillOpacity="0.45" stroke={accentColor} strokeWidth="6" strokeLinejoin="round" />
        </svg>
        <div className="flex flex-col items-start justify-center min-w-0">
          {showLine1 && (
            <VipItemSafeGuard itemId="line1" signature={fitSignature} widthPct={widthPct1} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerClassName="inline-flex flex-col items-start" outerStyle={l1ItemStyle} innerClassName="inline-flex flex-col items-start">
              <span data-vip-layer="line1" className="whitespace-nowrap text-left" style={{ fontFamily: "'Barlow Condensed', 'Montserrat', sans-serif", fontWeight: 900, fontStyle: 'italic', fontSize: `${l1Px}px`, lineHeight: l1Multi ? 1.0 : 0.96, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(28 * scale))}px rgba(0,0,0,0.85), 0 ${Math.max(1, Math.round(3 * scale))}px 0 ${accentColor}` }}>{renderBalancedText(l1Lines)}</span>
            </VipItemSafeGuard>
          )}
          {showLine2 && (
            <VipItemSafeGuard itemId="line2" signature={fitSignature} widthPct={widthPct2} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerClassName="inline-flex flex-col items-start" outerStyle={{ marginTop: `${Math.max(2, Math.round(10 * scale))}px`, ...l2ItemStyle }} innerClassName="inline-flex flex-col items-start">
              <span data-vip-layer="line2" className="whitespace-nowrap text-left" style={{ fontFamily: "'Barlow Condensed', 'Montserrat', sans-serif", fontWeight: 800, fontStyle: 'italic', fontSize: `${l2Px}px`, lineHeight: l2Multi ? 1.04 : 1.02, color: secondaryColor, textShadow: `0 ${Math.max(2, Math.round(8 * scale))}px ${Math.max(4, Math.round(22 * scale))}px rgba(0,0,0,0.88)` }}>{renderBalancedText(l2Lines)}</span>
            </VipItemSafeGuard>
          )}
        </div>
      </div>,
      <>
        <div aria-hidden="true" className="absolute" style={{ inset: '-25%', background: 'radial-gradient(ellipse 38% 58% at 28% 50%, rgba(37,99,235,0.34) 0%, transparent 68%), radial-gradient(ellipse 38% 55% at 78% 48%, rgba(168,85,247,0.28) 0%, transparent 72%)', pointerEvents: 'none' }} />
        <div aria-hidden="true" className="absolute" style={{ left: '-12%', right: '-12%', bottom: '8%', height: `${Math.max(1.5, Math.round(4 * scale))}px`, background: `linear-gradient(to right, transparent, ${accentColor} 22%, ${accentColor} 50%, #A855F7 78%, transparent)`, boxShadow: `0 0 ${Math.max(6, Math.round(24 * scale))}px ${accentColor}`, opacity: 0.78, pointerEvents: 'none' }} />
      </>
    );
  }

  // ── VIP 16: Nature Worship (White & Golden Brush Script + Underline Swash) ──
  const l1D = baseSizeDesign * 1.48 * l1Scale * stackDamp;
  const l2D = baseSizeDesign * 1.24 * l2Scale * stackDamp;
  const l1Px = Math.max(6, Math.round(l1D * fitRatio(longest1, l1D, 0.56, 80, 0, 1.06, 1) * scale));
  const l2Px = Math.max(5, Math.round(l2D * fitRatio(longest2, l2D, 0.56, 80, 0, 1.06, 2) * scale));
  const baseRot = 'rotate(-3deg)';
  return wrap(
    <div data-vip-bounds="true" className="flex flex-col items-center justify-center" style={{ transform: hasPerItemTransform ? undefined : baseRot }}>
      {showLine1 && (
        <VipItemSafeGuard itemId="line1" signature={fitSignature} widthPct={widthPct1} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerStyle={{ transform: itemTransform(baseRot, l1ItemStyle), transformOrigin: 'center center' }}>
          <span data-vip-layer="line1" className="whitespace-nowrap text-center" style={{ fontFamily: "'Kaushan Script', 'Dancing Script', cursive", fontWeight: 700, fontSize: `${l1Px}px`, lineHeight: l1Multi ? 1.06 : 1.02, color: primaryColor, textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(24 * scale))}px rgba(0,0,0,0.72)` }}>{renderBalancedText(l1Lines)}</span>
        </VipItemSafeGuard>
      )}
      {showLine2 && (
        <VipItemSafeGuard itemId="line2" signature={fitSignature} widthPct={widthPct2} opticalFitEnabled={opticalFitEnabled} autoSafeGuard={autoSafeGuard} outerStyle={{ marginTop: `${-Math.max(1, Math.round(6 * scale))}px`, transform: itemTransform(baseRot, l2ItemStyle), transformOrigin: 'center center' }}>
          <span data-vip-layer="line2" className="whitespace-nowrap text-center" style={{ fontFamily: "'Kaushan Script', 'Dancing Script', cursive", fontWeight: 700, fontSize: `${l2Px}px`, lineHeight: l2Multi ? 1.06 : 1.04, color: secondaryColor, textShadow: `0 ${Math.max(2, Math.round(10 * scale))}px ${Math.max(4, Math.round(24 * scale))}px rgba(0,0,0,0.78)` }}>{renderBalancedText(l2Lines)}</span>
          <svg aria-hidden="true" viewBox="0 0 600 30" preserveAspectRatio="none" style={{ width: '92%', height: `${Math.max(3, Math.round(18 * scale))}px`, marginTop: `${Math.max(1, Math.round(4 * scale))}px` }}>
            <path d="M18,22 C168,6 402,4 584,12 C550,20 375,14 148,22 C88,24 42,27 18,22 Z" fill={accentColor} />
          </svg>
        </VipItemSafeGuard>
      )}
    </div>
  );
}
