import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Lock,
  Maximize2,
  Move,
  Pause,
  Play,
  RotateCw,
  Scissors,
  Unlock,
} from 'lucide-react';
import type {
  MotionEngineConfig,
  SlideContent,
  SongSectionLayoutKey,
  TypographyConfig,
  WorshipTheme,
} from '@/src/types';
import { SlideCanvas } from '@/src/components/SlideCanvas';
import { isVipFourEffect } from '@/src/utils/vipFourThemes';
import { snapRelativeCoordinate } from '@/src/utils/unifiedEditorAdapter';
import { SECTION_LAYOUT_OPTIONS } from '@/src/utils/sectionLayout';

export type UnifiedLayerId =
  | 'background'
  | 'overlay'
  | 'primary'
  | 'secondary'
  | 'vip_line1'
  | 'vip_line2';

interface BoxRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

const PREVIEW_RESOLUTIONS = [
  { id: '1920x1080', label: '1920×1080 (16:9 FHD)' },
  { id: '1600x900', label: '1600×900 (16:9 HD+)' },
  { id: '1366x768', label: '1366×768 (16:9 HD)' },
  { id: '1280x720', label: '1280×720 (720p)' },
  { id: '1280x800', label: '1280×800 (16:10)' },
  { id: '1440x1080', label: '1440×1080 (4:3)' },
  { id: 'auto', label: 'Auto (Layar Proyektor)' },
];

interface UnifiedEditorCanvasStageProps {
  theme: WorshipTheme;
  motionConfig: MotionEngineConfig;
  slides: SlideContent[];
  slideIndex: number;
  onSlideIndexChange: (idx: number) => void;
  previewResolution: string;
  onResolutionChange: (res: string) => void;
  designDims: { width: number; height: number };
  computedFontSize: number;
  overflowsMinFont: boolean;
  suggestSplit?: boolean;
  zoomPct: number;
  showGrid: boolean;
  snapEnabled: boolean;
  previewOnly: boolean;
  motionPaused: boolean;
  onToggleMotionPaused: () => void;
  animNonce: number;
  onReplayAnimation: () => void;
  selectedLayers: UnifiedLayerId[];
  lockedLayers: Partial<Record<UnifiedLayerId, boolean>>;
  onSelectLayer: (layer: UnifiedLayerId, multi?: boolean) => void;
  onUpdateTypography: (patch: Partial<TypographyConfig>, recordHistory?: boolean) => void;
  onCommitHistorySnapshot: () => void;
  onFitToMargin?: () => void;
  onSmartSplitLyrics?: () => void;
  previewSectionKey?: SongSectionLayoutKey | null;
  previewSlideOverride?: SlideContent | null;
  onPreviewSectionChange?: (key: SongSectionLayoutKey | null) => void;
}

interface MarginBreachState {
  any: boolean;
  left: boolean;
  right: boolean;
  top: boolean;
  bottom: boolean;
  clampedByGuard: boolean;
}

export function UnifiedEditorCanvasStage({
  theme,
  motionConfig,
  slides,
  slideIndex,
  onSlideIndexChange,
  previewResolution,
  onResolutionChange,
  designDims,
  computedFontSize,
  overflowsMinFont,
  suggestSplit = false,
  zoomPct,
  showGrid,
  snapEnabled,
  previewOnly,
  motionPaused,
  onToggleMotionPaused,
  animNonce,
  onReplayAnimation,
  selectedLayers,
  lockedLayers,
  onSelectLayer,
  onUpdateTypography,
  onCommitHistorySnapshot,
  onFitToMargin,
  onSmartSplitLyrics,
  previewSectionKey = null,
  previewSlideOverride = null,
  onPreviewSectionChange,
}: UnifiedEditorCanvasStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [rects, setRects] = useState<Partial<Record<UnifiedLayerId, BoxRect>>>({});
  const [guides, setGuides] = useState<{ x: number | null; y: number | null }>({ x: null, y: null });
  const [dragLabel, setDragLabel] = useState<string | null>(null);
  const [marginBreach, setMarginBreach] = useState<MarginBreachState>({
    any: false,
    left: false,
    right: false,
    top: false,
    bottom: false,
    clampedByGuard: false,
  });

  const typography = theme.typography;
  const isVip = isVipFourEffect(typography.textEffect);
  const safeSlideIdx = Math.min(Math.max(0, slideIndex), Math.max(0, slides.length - 1));
  const activeSlide = previewSlideOverride || slides[safeSlideIdx] || slides[0];
  const nextSlide = previewSlideOverride ? null : slides[safeSlideIdx + 1] || null;
  const is4x3 = previewResolution === '1440x1080';
  const is16x10 = previewResolution === '1280x800';

  const measureZones = () => {
    const root = stageRef.current;
    if (!root) return;
    const rr = root.getBoundingClientRect();
    if (rr.width <= 0 || rr.height <= 0) return;

    const next: Partial<Record<UnifiedLayerId, BoxRect>> = {};
    const queryMap: Array<[UnifiedLayerId, string[]]> = isVip
      ? [
          ['vip_line1', ['[data-vip-item="line1"]', '[data-vip-layer="line1"]']],
          ['vip_line2', ['[data-vip-item="line2"]', '[data-vip-layer="line2"]']],
        ]
      : [
          ['primary', ['[data-unified-zone="primary"]']],
          ['secondary', ['[data-unified-zone="secondary"]']],
        ];

    const padPct = Math.min(24, Math.max(1, Number(typography.safeAreaPaddingPct ?? 4)));
    const safeLeft = rr.left + (rr.width * padPct) / 100;
    const safeRight = rr.right - (rr.width * padPct) / 100;
    const safeTop = rr.top + (rr.height * padPct) / 100;
    const safeBottom = rr.bottom - (rr.height * padPct) / 100;
    let breachL = false;
    let breachR = false;
    let breachT = false;
    let breachB = false;

    for (const [id, selectors] of queryMap) {
      let el: HTMLElement | null = null;
      for (const sel of selectors) {
        const found = root.querySelector<HTMLElement>(sel);
        if (found) {
          el = found;
          break;
        }
      }
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 4 || r.height <= 4) continue;
      next[id] = {
        left: Math.max(2, r.left - rr.left - 4),
        top: Math.max(2, r.top - rr.top - 2),
        width: Math.min(rr.width - 4, Math.max(24, r.width + 8)),
        height: Math.min(rr.height - 4, Math.max(20, r.height + 4)),
      };
      if (r.left < safeLeft - 3) breachL = true;
      if (r.right > safeRight + 3) breachR = true;
      if (r.top < safeTop - 3) breachT = true;
      if (r.bottom > safeBottom + 3) breachB = true;
    }

    root.querySelectorAll<HTMLElement>('[data-lyric-line="true"], [data-vip-layer]').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width <= 2 && r.height <= 2) return;
      if (r.left < safeLeft - 3) breachL = true;
      if (r.right > safeRight + 3) breachR = true;
      if (r.top < safeTop - 3) breachT = true;
      if (r.bottom > safeBottom + 3) breachB = true;
    });

    const clampedByGuard = Boolean(root.querySelector('[data-vip-clamped="true"]'));
    setRects(next);
    setMarginBreach({
      any: breachL || breachR || breachT || breachB || clampedByGuard,
      left: breachL,
      right: breachR,
      top: breachT,
      bottom: breachB,
      clampedByGuard,
    });
  };

  useLayoutEffect(() => {
    measureZones();
    const raf = requestAnimationFrame(measureZones);
    const t1 = window.setTimeout(measureZones, 140);
    const t2 = window.setTimeout(measureZones, 420);
    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!cancelled) measureZones();
      });
    }
    const root = stageRef.current;
    let ro: ResizeObserver | null = null;
    if (root && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measureZones());
      ro.observe(root);
    }
    let mo: MutationObserver | null = null;
    if (root && typeof MutationObserver !== 'undefined') {
      let pending = 0;
      mo = new MutationObserver(() => {
        if (pending) return;
        pending = requestAnimationFrame(() => {
          pending = 0;
          measureZones();
        });
      });
      mo.observe(root, { subtree: true, attributes: true, attributeFilter: ['style', 'data-vip-clamped'] });
    }
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      ro?.disconnect();
      mo?.disconnect();
    };
  }, [
    theme.id,
    typography.displayMode,
    typography.autoFitMode,
    typography.maxFontSize,
    typography.manualFontSize,
    typography.maxWidthPct,
    typography.safeAreaPaddingPct,
    typography.offsetX,
    typography.offsetY,
    typography.textAlign,
    typography.verticalAlign,
    typography.textEffect,
    typography.vipLine1Scale,
    typography.vipLine2Scale,
    typography.vipOffsetY,
    typography.vipLine1OffsetX,
    typography.vipLine1OffsetY,
    typography.vipLine2OffsetX,
    typography.vipLine2OffsetY,
    typography.vipLine1WidthPct,
    typography.vipLine2WidthPct,
    typography.vipLine1RotateDeg,
    typography.vipLine2RotateDeg,
    typography.vipHideLine1,
    typography.vipHideLine2,
    typography.opticalFitEnabled,
    typography.autoSafeGuard,
    typography.customLayoutZones,
    safeSlideIdx,
    activeSlide?.text,
    zoomPct,
    previewResolution,
  ]);

  const startDragMove = (e: React.PointerEvent, layer: UnifiedLayerId) => {
    if (previewOnly || lockedLayers[layer]) return;
    e.preventDefault();
    e.stopPropagation();
    onSelectLayer(layer, e.shiftKey);

    const root = stageRef.current;
    const rr = root?.getBoundingClientRect();
    const stageW = rr?.width || 640;
    const stageH = rr?.height || 360;
    const startX = e.clientX;
    const startY = e.clientY;
    onCommitHistorySnapshot();

    if (isVip && (layer === 'vip_line1' || layer === 'vip_line2')) {
      const moveBoth =
        e.shiftKey || (selectedLayers.includes('vip_line1') && selectedLayers.includes('vip_line2') && selectedLayers.length >= 2);
      const startL1X = typography.vipLine1OffsetX ?? 0;
      const startL1Y = typography.vipLine1OffsetY ?? 0;
      const startL2X = typography.vipLine2OffsetX ?? 0;
      const startL2Y = typography.vipLine2OffsetY ?? 0;
      const pxRatioX = designDims.width / Math.max(160, stageW);
      const pxRatioY = designDims.height / Math.max(100, stageH);

      const activeName = moveBoth ? 'Baris 1 & 2' : layer === 'vip_line1' ? 'Baris 1' : 'Baris 2';
      setDragLabel(`${activeName} · X: ${layer === 'vip_line1' ? startL1X : startL2X}px · Y: ${layer === 'vip_line1' ? startL1Y : startL2Y}px`);

      const onMove = (ev: PointerEvent) => {
        const dx = Math.round(((ev.clientX - startX) * pxRatioX) / 4) * 4;
        const dy = Math.round(((ev.clientY - startY) * pxRatioY) / 4) * 4;
        const clampX = (v: number) => Math.min(900, Math.max(-900, v));
        const clampY = (v: number) => Math.min(500, Math.max(-500, v));

        if (moveBoth) {
          let nx1 = clampX(startL1X + dx);
          let ny1 = clampY(startL1Y + dy);
          let nx2 = clampX(startL2X + dx);
          let ny2 = clampY(startL2Y + dy);
          let gx: number | null = null;
          let gy: number | null = null;
          if (snapEnabled && Math.abs(nx1) <= 22 && Math.abs(startL1X - startL2X) <= 8) {
            const snapDelta = -nx1;
            nx1 = 0;
            nx2 = clampX(nx2 + snapDelta);
            gx = 0;
          }
          if (snapEnabled && Math.abs(ny1) <= 22 && Math.abs(startL1Y - startL2Y) <= 8) {
            const snapDelta = -ny1;
            ny1 = 0;
            ny2 = clampY(ny2 + snapDelta);
            gy = 0;
          }
          setGuides({ x: gx, y: gy });
          setDragLabel(`Baris 1 & 2 · X: ${nx1 > 0 ? '+' : ''}${nx1}px · Y: ${ny1 > 0 ? '+' : ''}${ny1}px`);
          onUpdateTypography(
            { vipLine1OffsetX: nx1, vipLine1OffsetY: ny1, vipLine2OffsetX: nx2, vipLine2OffsetY: ny2 },
            false
          );
          return;
        }

        const isL1 = layer === 'vip_line1';
        let nextX = clampX((isL1 ? startL1X : startL2X) + dx);
        let nextY = clampY((isL1 ? startL1Y : startL2Y) + dy);
        const peerX = isL1 ? startL2X : startL1X;
        const peerY = isL1 ? startL2Y : startL1Y;
        let gx: number | null = null;
        let gy: number | null = null;

        if (snapEnabled) {
          if (Math.abs(nextX) <= 24) {
            nextX = 0;
            gx = 0;
          } else if (Math.abs(nextX - peerX) <= 20) {
            nextX = peerX;
            gx = (peerX / designDims.width) * 100;
          }
          if (Math.abs(nextY) <= 20) {
            nextY = 0;
            gy = 0;
          } else if (Math.abs(nextY - peerY) <= 18) {
            nextY = peerY;
            gy = (peerY / designDims.height) * 100;
          }
        }
        setGuides({ x: gx, y: gy });
        setDragLabel(
          `${activeName} · X: ${nextX > 0 ? '+' : ''}${nextX}px · Y: ${nextY > 0 ? '+' : ''}${nextY}px`
        );
        onUpdateTypography(
          isL1
            ? { vipLine1OffsetX: nextX, vipLine1OffsetY: nextY }
            : { vipLine2OffsetX: nextX, vipLine2OffsetY: nextY },
          false
        );
      };
      const onUp = () => {
        setGuides({ x: null, y: null });
        setDragLabel(null);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      return;
    }

    if (layer === 'secondary') {
      const currentZone = typography.customLayoutZones?.[typography.displayMode] || {};
      const startSecX = currentZone.secondaryOffsetXPct ?? 0;
      const startSecY = currentZone.secondaryOffsetYPct ?? 0;
      const onMove = (ev: PointerEvent) => {
        const deltaXPct = ((ev.clientX - startX) / stageW) * 100;
        const deltaYPct = ((ev.clientY - startY) / stageH) * 100;
        const snapX = snapEnabled
          ? snapRelativeCoordinate(startSecX + deltaXPct, [0, -10, 10], 1.5)
          : { snapped: Math.round((startSecX + deltaXPct) * 2) / 2, guide: null };
        const snapY = snapEnabled
          ? snapRelativeCoordinate(startSecY + deltaYPct, [0, -8, 8], 1.5)
          : { snapped: Math.round((startSecY + deltaYPct) * 2) / 2, guide: null };
        const clampedX = Math.min(40, Math.max(-40, snapX.snapped));
        const clampedY = Math.min(30, Math.max(-30, snapY.snapped));
        setDragLabel(`Lanjutan · X: ${clampedX > 0 ? '+' : ''}${clampedX}% · Y: ${clampedY > 0 ? '+' : ''}${clampedY}%`);
        setGuides({ x: snapX.guide, y: snapY.guide });
        onUpdateTypography(
          {
            customLayoutZones: {
              ...(typography.customLayoutZones || {}),
              [typography.displayMode]: {
                ...currentZone,
                secondaryOffsetXPct: clampedX,
                secondaryOffsetYPct: clampedY,
              },
            },
          },
          false
        );
      };
      const onUp = () => {
        setGuides({ x: null, y: null });
        setDragLabel(null);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      return;
    }

    const startOffX = typography.offsetX ?? 0;
    const startOffY = typography.offsetY ?? 0;
    setDragLabel(`X: ${startOffX}% · Y: ${startOffY}%`);

    const onMove = (ev: PointerEvent) => {
      const rawX = startOffX + ((ev.clientX - startX) / stageW) * 100;
      const rawY = startOffY + ((ev.clientY - startY) / stageH) * 100;
      const snapX = snapEnabled ? snapRelativeCoordinate(rawX, [0, -10, 10], 1.6) : { snapped: Math.round(rawX), guide: null };
      const snapY = snapEnabled ? snapRelativeCoordinate(rawY, [0, -12, 12], 1.6) : { snapped: Math.round(rawY), guide: null };
      const nextX = Math.min(30, Math.max(-30, Math.round(snapX.snapped * 2) / 2));
      const nextY = Math.min(30, Math.max(-30, Math.round(snapY.snapped * 2) / 2));
      setGuides({ x: snapX.guide, y: snapY.guide });
      setDragLabel(`X: ${nextX > 0 ? '+' : ''}${nextX}% · Y: ${nextY > 0 ? '+' : ''}${nextY}%`);
      onUpdateTypography({ offsetX: nextX, offsetY: nextY }, false);
    };
    const onUp = () => {
      setGuides({ x: null, y: null });
      setDragLabel(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startResizeHandle = (
    e: React.PointerEvent,
    layer: UnifiedLayerId,
    handle: 'nw' | 'ne' | 'sw' | 'se' | 'e' | 'w'
  ) => {
    if (previewOnly || lockedLayers[layer]) return;
    e.preventDefault();
    e.stopPropagation();
    onSelectLayer(layer, false);
    onCommitHistorySnapshot();

    const startX = e.clientX;
    const startY = e.clientY;
    const stageW = stageRef.current?.getBoundingClientRect().width || 640;

    // Left/Right side resize adjusts horizontal width % independently per item (VIP Baris 1/2: 25–100%, Standard: 30–100%)
    if (handle === 'e' || handle === 'w') {
      const dirX = handle === 'e' ? 1 : -1;
      if (isVip && (layer === 'vip_line1' || layer === 'vip_line2')) {
        const isL1 = layer === 'vip_line1';
        const startW = isL1
          ? typography.vipLine1WidthPct ?? typography.maxWidthPct ?? 94
          : typography.vipLine2WidthPct ?? typography.maxWidthPct ?? 94;
        const onMove = (ev: PointerEvent) => {
          const deltaPct = (((ev.clientX - startX) * dirX * 2) / Math.max(200, stageW)) * 100;
          const nextW = Math.min(100, Math.max(25, Math.round(startW + deltaPct)));
          setDragLabel(`${isL1 ? 'Baris 1' : 'Baris 2'} · Lebar: ${nextW}%`);
          onUpdateTypography(
            isL1 ? { vipLine1WidthPct: nextW } : { vipLine2WidthPct: nextW },
            false
          );
        };
        const onUp = () => {
          setDragLabel(null);
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        return;
      }

      const startW =
        typography.customLayoutZones?.[typography.displayMode]?.widthPct ??
        typography.maxWidthPct ??
        92;
      const onMove = (ev: PointerEvent) => {
        const deltaPct = (((ev.clientX - startX) * dirX * 2) / Math.max(200, stageW)) * 100;
        const nextW = Math.min(100, Math.max(30, Math.round(startW + deltaPct)));
        setDragLabel(`Lebar: ${nextW}%`);
        onUpdateTypography(
          {
            maxWidthPct: nextW,
            customLayoutZones: {
              ...(typography.customLayoutZones || {}),
              [typography.displayMode]: {
                ...(typography.customLayoutZones?.[typography.displayMode] || {}),
                widthPct: nextW,
              },
            },
          },
          false
        );
      };
      const onUp = () => {
        setDragLabel(null);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      return;
    }

    if (isVip && (layer === 'vip_line1' || layer === 'vip_line2')) {
      const startScale =
        layer === 'vip_line1' ? typography.vipLine1Scale ?? 1 : typography.vipLine2Scale ?? 1;
      const dirX = handle === 'ne' || handle === 'se' ? 1 : -1;
      const dirY = handle === 'sw' || handle === 'se' ? 1 : -1;
      const onMove = (ev: PointerEvent) => {
        const delta =
          ((ev.clientX - startX) * dirX * 0.75 + (ev.clientY - startY) * dirY * 0.75) / 130;
        const nextScale = Number(Math.min(4.0, Math.max(0.4, startScale + delta)).toFixed(2));
        setDragLabel(
          `Manual · ${layer === 'vip_line1' ? 'Baris 1' : 'Baris 2'}: ${Math.round(nextScale * 100)}%`
        );
        onUpdateTypography(
          {
            autoFitMode: 'manual',
            lockFontSize: false,
            autoFitFullScreen: false,
            textScalingMode: 'fixed',
            ...(layer === 'vip_line1' ? { vipLine1Scale: nextScale } : { vipLine2Scale: nextScale }),
          },
          false
        );
      };
      const onUp = () => {
        setDragLabel(null);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      return;
    }

    const startSize = typography.manualFontSize || typography.maxFontSize || 96;
    const dirX = handle === 'ne' || handle === 'se' ? 1 : -1;
    const dirY = handle === 'sw' || handle === 'se' ? 1 : -1;
    const onMove = (ev: PointerEvent) => {
      const deltaPx = (ev.clientX - startX) * dirX * 0.35 + (ev.clientY - startY) * dirY * 0.45;
      const nextSize = Math.min(400, Math.max(24, Math.round(startSize + deltaPx)));
      setDragLabel(`Manual · Font: ${nextSize}px`);
      onUpdateTypography(
        {
          autoFitMode: 'manual',
          lockFontSize: false,
          autoFitFullScreen: false,
          textScalingMode: 'fixed',
          maxFontSize: nextSize,
          manualFontSize: nextSize,
          minFontSize: Math.min(typography.minFontSize, nextSize),
        },
        false
      );
    };
    const onUp = () => {
      setDragLabel(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const renderLayerOrder: UnifiedLayerId[] = isVip
    ? ['vip_line1', 'vip_line2']
    : ['primary', 'secondary'];

  const safePad = Math.min(24, Math.max(1, typography.safeAreaPaddingPct ?? 4));
  const isMarginAlert = marginBreach.any || overflowsMinFont;

  return (
    <main className="flex-1 min-w-0 min-h-0 flex flex-col bg-[#080A10] relative overflow-hidden">
      {/* Quick Song Section Preview Bar (Bait, Reff, Pre-Chorus, Bridge, Intro, Ending) */}
      {!previewOnly && onPreviewSectionChange && (
        <div
          className="shrink-0 flex items-center justify-between gap-2 px-3 py-1.5 border-b border-slate-800/80 bg-[#0B0E17]/95 overflow-x-auto"
          role="tablist"
          aria-label="Pratinjau Bagian Lagu"
        >
          <span className="text-[10px] font-medium text-slate-400 whitespace-nowrap shrink-0">
            Uji Bagian:
          </span>
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              role="tab"
              aria-selected={previewSectionKey === null}
              onClick={() => onPreviewSectionChange(null)}
              className={`h-6 px-2.5 rounded-md text-[10px] font-medium whitespace-nowrap transition-colors border ${
                previewSectionKey === null
                  ? 'bg-indigo-600 border-indigo-500 text-white'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
              }`}
            >
              Slide Lagu ({slides.length})
            </button>
            {SECTION_LAYOUT_OPTIONS.map((opt) => {
              const hasOverride = Boolean(typography.sectionLayouts?.[opt.id]);
              const isSelected = previewSectionKey === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onPreviewSectionChange(isSelected ? null : opt.id)}
                  title={`${opt.label} — klik untuk langsung melihat pratinjau layout bagian ini`}
                  className={`relative h-6 px-2.5 rounded-md text-[10px] font-medium whitespace-nowrap transition-colors border ${
                    isSelected
                      ? 'bg-violet-600 border-violet-400 text-white'
                      : hasOverride
                      ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-100 hover:bg-emerald-500/25'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-700'
                  }`}
                >
                  {opt.shortLabel}
                  {hasOverride && (
                    <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 align-middle" />
                  )}
                </button>
              );
            })}
          </div>
          {previewSectionKey && (
            <span
              className="text-[10px] text-amber-300 whitespace-nowrap shrink-0 hidden sm:inline"
              title="Slider Baris 1/2 di panel kanan mengubah tata letak global tema. Buka 'Layout per Bagian Lagu' untuk mengatur khusus bagian ini."
            >
              Mode Uji: {SECTION_LAYOUT_OPTIONS.find((o) => o.id === previewSectionKey)?.shortLabel} · (global vs khusus bagian)
            </span>
          )}
        </div>
      )}

      {/* Subtle dotted drafting backdrop */}
      <div
        className="flex-1 min-h-0 w-full flex items-center justify-center p-4 sm:p-6 overflow-auto"
        style={{
          backgroundImage: 'radial-gradient(rgba(148,163,184,0.12) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
        onClick={() => {
          if (!previewOnly) onSelectLayer('background', false);
        }}
      >
        <div
          className="transition-transform duration-150 ease-out origin-center"
          style={{
            width: '100%',
            maxWidth: is4x3 ? '780px' : is16x10 ? '880px' : '980px',
            transform: `scale(${zoomPct / 100})`,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Canonical Single-Renderer Canvas Frame */}
          <div
            ref={stageRef}
            className={`relative w-full overflow-hidden rounded-lg bg-black shadow-[0_24px_70px_rgba(0,0,0,0.85)] ring-1 select-none ${
              !previewOnly && isMarginAlert ? 'ring-rose-500/80' : 'ring-slate-700/70'
            } ${is4x3 ? 'aspect-[4/3]' : is16x10 ? 'aspect-[16/10]' : 'aspect-video'}`}
          >
            <div className="w-full h-full pointer-events-none">
              <SlideCanvas
                slide={activeSlide}
                peerSlides={slides}
                nextSlideText={nextSlide?.text ?? null}
                fallbackBackgroundType={theme.backgroundType}
                fallbackBackgroundUrl={theme.backgroundUrl}
                fallbackMotionPreset={theme.motionPreset}
                fallbackMotionConfig={theme.backgroundType === 'motion' ? motionConfig : undefined}
                fallbackCustomMotionPalette={theme.customMotionPalette}
                fallbackBackgroundColor={theme.backgroundColor}
                typography={
                  previewOnly
                    ? typography
                    : { ...typography, transition: typography.transition }
                }
                animationNonce={animNonce}
                motionPaused={motionPaused}
                designResolution={previewResolution}
                scale={0.48}
                animateBackdrop={!motionPaused}
              />
            </div>

            {/* Grid & Real-Time Safe Margin Overlay */}
            {!previewOnly && (showGrid || dragLabel !== null || isMarginAlert) && (
              <div className="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
                {showGrid && (
                  <div
                    className="absolute inset-0"
                    style={{
                      backgroundImage:
                        'linear-gradient(to right, rgba(99,102,241,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(99,102,241,0.18) 1px, transparent 1px)',
                      backgroundSize: '33.333% 33.333%',
                    }}
                  />
                )}
                <div
                  className={`absolute border border-dashed transition-colors ${
                    isMarginAlert
                      ? 'border-rose-500/90 bg-rose-500/[0.03]'
                      : 'border-amber-400/55'
                  }`}
                  style={{
                    left: `${safePad}%`,
                    right: `${safePad}%`,
                    top: `${safePad}%`,
                    bottom: `${safePad}%`,
                  }}
                />
                {marginBreach.left && (
                  <div
                    className="absolute inset-y-0 left-0 w-1 bg-rose-500/75"
                    style={{ left: `${safePad}%` }}
                  />
                )}
                {marginBreach.right && (
                  <div
                    className="absolute inset-y-0 w-1 bg-rose-500/75"
                    style={{ right: `${safePad}%` }}
                  />
                )}
                {marginBreach.top && (
                  <div
                    className="absolute inset-x-0 h-1 bg-rose-500/75"
                    style={{ top: `${safePad}%` }}
                  />
                )}
                {marginBreach.bottom && (
                  <div
                    className="absolute inset-x-0 h-1 bg-rose-500/75"
                    style={{ bottom: `${safePad}%` }}
                  />
                )}
              </div>
            )}

            {/* Magnetic Center / Thirds Snap Guides */}
            {!previewOnly && guides.x !== null && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 w-px bg-cyan-400/90 z-30 shadow-[0_0_8px_rgba(34,211,238,0.8)]"
                style={{ left: `${50 + guides.x}%` }}
              />
            )}
            {!previewOnly && guides.y !== null && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 h-px bg-cyan-400/90 z-30 shadow-[0_0_8px_rgba(34,211,238,0.8)]"
                style={{ top: `${50 + guides.y}%` }}
              />
            )}

            {/* Interactive Canva Bounding Boxes & Handles */}
            {!previewOnly &&
              renderLayerOrder.map((layer) => {
                const rect = rects[layer];
                if (!rect) return null;
                const isSelected = selectedLayers.includes(layer);
                const isLocked = Boolean(lockedLayers[layer]);
                const layerLabel =
                  layer === 'vip_line1'
                    ? 'Baris 1'
                    : layer === 'vip_line2'
                    ? 'Baris 2'
                    : layer === 'secondary'
                    ? 'Baris Lanjutan'
                    : 'Blok Lirik';

                return (
                  <div
                    key={layer}
                    data-unified-box={layer}
                    onPointerDown={(e) => startDragMove(e, layer)}
                    className={`absolute rounded transition-colors ${
                      isLocked
                        ? 'border border-dashed border-amber-400/50 cursor-not-allowed z-20'
                        : isSelected
                        ? 'border-2 border-indigo-400 bg-indigo-500/[0.04] cursor-move z-30 shadow-[0_0_0_1px_rgba(0,0,0,0.8)]'
                        : 'border border-dashed border-white/20 hover:border-indigo-300/75 cursor-pointer z-20'
                    }`}
                    style={{
                      left: `${rect.left}px`,
                      top: `${rect.top}px`,
                      width: `${rect.width}px`,
                      height: `${rect.height}px`,
                    }}
                    title={`${layerLabel} — Klik untuk pilih · Seret untuk pindah · Tarik sudut untuk ubah ukuran · Tarik sisi kiri/kanan untuk ubah lebar`}
                  >
                    {isSelected && (
                      <span className="pointer-events-none absolute -top-5 left-0 rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-medium text-white whitespace-nowrap inline-flex items-center gap-1">
                        {isLocked ? <Lock className="h-2.5 w-2.5" /> : <Move className="h-2.5 w-2.5" />}
                        {layerLabel}
                      </span>
                    )}

                    {isSelected &&
                      !isLocked &&
                      layer !== 'secondary' &&
                      (['nw', 'ne', 'sw', 'se'] as const).map((corner) => {
                        const pos =
                          corner === 'nw'
                            ? '-top-1.5 -left-1.5 cursor-nwse-resize'
                            : corner === 'ne'
                            ? '-top-1.5 -right-1.5 cursor-nesw-resize'
                            : corner === 'sw'
                            ? '-bottom-1.5 -left-1.5 cursor-nesw-resize'
                            : '-bottom-1.5 -right-1.5 cursor-nwse-resize';
                        return (
                          <button
                            key={corner}
                            type="button"
                            data-unified-handle={`${layer}-${corner}`}
                            onPointerDown={(e) => startResizeHandle(e, layer, corner)}
                            aria-label={`Ubah ukuran ${layerLabel}`}
                            title="Tarik sudut untuk ubah ukuran font"
                            className={`absolute ${pos} h-3.5 w-3.5 rounded-full bg-white border-2 border-indigo-500 shadow hover:scale-125 transition-transform touch-none`}
                          />
                        );
                      })}

                    {isSelected &&
                      !isLocked &&
                      layer !== 'secondary' &&
                      (['e', 'w'] as const).map((side) => (
                        <button
                          key={side}
                          type="button"
                          data-unified-handle={`${layer}-${side}`}
                          onPointerDown={(e) => startResizeHandle(e, layer, side)}
                          aria-label={`Ubah lebar ${layerLabel}`}
                          title="Tarik kiri/kanan untuk sesuaikan lebar teks"
                          className={`absolute top-1/2 -translate-y-1/2 ${
                            side === 'e' ? '-right-1.5' : '-left-1.5'
                          } h-7 w-2.5 rounded-full bg-white border-2 border-indigo-500 cursor-ew-resize hover:scale-x-125 transition-transform touch-none shadow`}
                        />
                      ))}
                  </div>
                );
              })}

            {/* Live drag readout */}
            {dragLabel && (
              <div className="pointer-events-none absolute top-3 right-3 z-40 rounded-md bg-slate-950/90 border border-indigo-400/50 px-2.5 py-1 text-[11px] font-mono tabular-nums text-indigo-100 shadow-lg">
                {dragLabel}
              </div>
            )}
          </div>

          {!previewOnly && (isMarginAlert || suggestSplit) && (
            <div
              role="status"
              className={`mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-[11px] ${
                isMarginAlert
                  ? 'border-rose-400/45 bg-rose-500/12 text-rose-100'
                  : 'border-indigo-400/35 bg-indigo-500/10 text-indigo-100'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle
                  className={`h-3.5 w-3.5 shrink-0 ${
                    isMarginAlert ? 'text-rose-300' : 'text-indigo-300'
                  }`}
                />
                <span>
                  {isMarginAlert
                    ? marginBreach.clampedByGuard
                      ? 'Item VIP ditahan oleh Pagar Margin Aman agar tidak terpotong di tepi proyektor.'
                      : 'Teks mendekati atau keluar dari batas margin aman.'
                    : 'Bait lirik ini cukup padat — pecah otomatis agar font bisa tampil lebih besar dan rapi.'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {isMarginAlert && onFitToMargin && (
                  <button
                    type="button"
                    onClick={onFitToMargin}
                    className="h-7 px-2.5 rounded-md border border-indigo-400/50 bg-indigo-600 hover:bg-indigo-500 text-[11px] font-medium text-white inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Maximize2 className="h-3 w-3" />
                    <span>Pas-kan ke Margin</span>
                  </button>
                )}
                {suggestSplit && onSmartSplitLyrics && (
                  <button
                    type="button"
                    onClick={onSmartSplitLyrics}
                    className="h-7 px-2.5 rounded-md border border-slate-600 bg-slate-900 hover:bg-slate-800 text-[11px] font-medium text-slate-100 inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Scissors className="h-3 w-3 text-amber-300" />
                    <span>Pecah Cerdas Bait</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Canvas Transport & Resolution Bar */}
      <footer className="h-11 shrink-0 border-t border-slate-800 bg-[#0D1018] px-3 sm:px-4 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safeSlideIdx <= 0}
            onClick={() => onSlideIndexChange(Math.max(0, safeSlideIdx - 1))}
            aria-label="Slide sebelumnya"
            className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-35"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="font-mono tabular-nums text-slate-300 px-1.5">
            {safeSlideIdx + 1} / {Math.max(1, slides.length)}
          </span>
          <button
            type="button"
            disabled={safeSlideIdx >= slides.length - 1}
            onClick={() => onSlideIndexChange(Math.min(slides.length - 1, safeSlideIdx + 1))}
            aria-label="Slide berikutnya"
            className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-35"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>

          <span className="h-4 w-px bg-slate-800 mx-1" aria-hidden="true" />

          <button
            type="button"
            onClick={onToggleMotionPaused}
            className="h-7 px-2 inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white whitespace-nowrap"
          >
            {motionPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            <span>{motionPaused ? 'Play' : 'Pause'}</span>
          </button>

          <button
            type="button"
            onClick={onReplayAnimation}
            className="h-7 px-2 inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white whitespace-nowrap"
          >
            <RotateCw className="h-3 w-3" />
            <span>Ulang Animasi</span>
          </button>
        </div>

        <div className="flex items-center gap-3 text-slate-400">
          <span className="hidden sm:inline tabular-nums">
            Font aktif: <strong className="font-mono text-slate-200">{computedFontSize}px</strong>
          </span>
          <span className="hidden md:inline-flex items-center gap-1">
            {typography.autoFitMode === 'manual' ? (
              <>
                <Unlock className="h-3 w-3 text-amber-400" />
                <span className="text-amber-300">Manual</span>
              </>
            ) : typography.lockFontSize ? (
              <>
                <Lock className="h-3 w-3 text-amber-300" />
                <span className="text-slate-300">Terkunci</span>
              </>
            ) : (
              <>
                <Unlock className="h-3 w-3 text-emerald-400" />
                <span className="text-slate-300">Otomatis</span>
              </>
            )}
          </span>
          <span className="hidden lg:inline font-mono tabular-nums text-slate-500">
            {designDims.width}×{designDims.height}
          </span>
          <select
            value={previewResolution}
            onChange={(e) => onResolutionChange(e.target.value)}
            aria-label="Resolusi Output Proyektor"
            className="h-7 rounded-md border border-slate-700 bg-slate-900 px-2 text-[11px] text-slate-200 focus:border-indigo-500 focus:outline-none"
          >
            {PREVIEW_RESOLUTIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
      </footer>
    </main>
  );
}
