import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MoveVertical } from 'lucide-react';
import { SlideCanvas } from '@/src/components/SlideCanvas';
import type { MotionBackdropPreset, SlideContent, TypographyConfig } from '@/src/types';

export type ScheduleCanvaLayer = 'title' | 'subtitle' | 'body';

interface LayerRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface ScheduleCanvaStageProps {
  slide: SlideContent | null;
  peerSlides: SlideContent[];
  nextSlideText: string | null;
  backgroundType: 'image' | 'motion' | 'color' | 'video';
  backgroundUrl?: string;
  motionPreset?: MotionBackdropPreset;
  backgroundColor?: string;
  typography: TypographyConfig;
  scale: number;
  selectedLayer: ScheduleCanvaLayer;
  onSelectLayer: (layer: ScheduleCanvaLayer) => void;
  showGuides: boolean;
  layerFontSizes: Record<ScheduleCanvaLayer, number>;
  layerClamped: Record<ScheduleCanvaLayer, boolean>;
  actualLayerDesignPx: Record<ScheduleCanvaLayer, number>;
  onResizeLayerFont: (layer: ScheduleCanvaLayer, nextPx: number) => void;
  onChangeOffsetY: (nextOffsetY: number) => void;
}

const LAYER_LABELS: Record<ScheduleCanvaLayer, string> = {
  title: 'Judul',
  subtitle: 'Sub Judul',
  body: 'Isi / Teks',
};

const LAYER_LIMITS: Record<ScheduleCanvaLayer, { min: number; max: number }> = {
  title: { min: 20, max: 240 },
  subtitle: { min: 14, max: 160 },
  body: { min: 16, max: 220 },
};

export function ScheduleCanvaStage({
  slide,
  peerSlides,
  nextSlideText,
  backgroundType,
  backgroundUrl,
  motionPreset,
  backgroundColor,
  typography,
  scale,
  selectedLayer,
  onSelectLayer,
  showGuides,
  layerFontSizes,
  layerClamped,
  actualLayerDesignPx,
  onResizeLayerFont,
  onChangeOffsetY,
}: ScheduleCanvaStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [rects, setRects] = useState<Partial<Record<ScheduleCanvaLayer, LayerRect>>>({});
  const [hoveredLayer, setHoveredLayer] = useState<ScheduleCanvaLayer | null>(null);
  const [dragInfo, setDragInfo] = useState<{
    mode: 'resize' | 'moveY';
    layer: ScheduleCanvaLayer;
    livePx?: number;
    liveOffsetY?: number;
  } | null>(null);

  const measureLayers = useCallback(() => {
    const root = stageRef.current;
    if (!root) return;
    const rootRect = root.getBoundingClientRect();
    if (rootRect.width <= 0 || rootRect.height <= 0) return;

    const next: Partial<Record<ScheduleCanvaLayer, LayerRect>> = {};
    const layers: ScheduleCanvaLayer[] = ['title', 'subtitle', 'body'];
    for (const layer of layers) {
      const el = root.querySelector(`[data-schedule-layer="${layer}"]`) as HTMLElement | null;
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      const padX = 6;
      const padY = 4;
      next[layer] = {
        left: Math.max(2, r.left - rootRect.left - padX),
        top: Math.max(2, r.top - rootRect.top - padY),
        width: Math.min(rootRect.width - 4, r.width + padX * 2),
        height: Math.min(rootRect.height - 4, r.height + padY * 2),
      };
    }
    setRects(next);
  }, []);

  useLayoutEffect(() => {
    measureLayers();
    const raf1 = requestAnimationFrame(measureLayers);
    const t1 = window.setTimeout(measureLayers, 80);
    const t2 = window.setTimeout(measureLayers, 220);
    return () => {
      cancelAnimationFrame(raf1);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [
    measureLayers,
    slide?.id,
    slide?.text,
    slide?.slideTitle,
    slide?.slideSubtitle,
    typography.fontFamily,
    typography.titleFontFamily,
    typography.subtitleFontFamily,
    typography.fontWeight,
    typography.titleFontWeight,
    typography.subtitleFontWeight,
    typography.titleFontSize,
    typography.subtitleFontSize,
    typography.bodyFontSize,
    typography.manualFontSize,
    typography.maxFontSize,
    typography.maxWidthPct,
    typography.safeAreaPaddingPct,
    typography.scheduleRowGapPx,
    typography.scheduleHeaderGapPx,
    typography.scheduleOffsetY,
    typography.textAlign,
    typography.verticalAlign,
    typography.titleUppercase,
    typography.showTitleDivider,
    typography.textBackgroundOpacity,
    scale,
  ]);

  useEffect(() => {
    const root = stageRef.current;
    if (!root || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measureLayers());
    ro.observe(root);
    return () => ro.disconnect();
  }, [measureLayers]);

  const startResizeDrag = (
    e: React.PointerEvent,
    layer: ScheduleCanvaLayer,
    corner: 'nw' | 'ne' | 'sw' | 'se'
  ) => {
    e.preventDefault();
    e.stopPropagation();
    onSelectLayer(layer);

    const startX = e.clientX;
    const startY = e.clientY;
    const startPx = layerFontSizes[layer];
    const bounds = LAYER_LIMITS[layer];
    const dirX = corner === 'ne' || corner === 'se' ? 1 : -1;
    const dirY = corner === 'sw' || corner === 'se' ? 1 : -1;

    setDragInfo({ mode: 'resize', layer, livePx: startPx });

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) * dirX;
      const dy = (ev.clientY - startY) * dirY;
      // Diagonal pull gives smooth Canva-style proportional resize feel (1px drag ≈ 0.85 design px)
      const delta = (dx * 0.6 + dy * 0.85) * 0.85;
      const snapped = Math.round((startPx + delta) / 2) * 2;
      const clamped = Math.min(bounds.max, Math.max(bounds.min, snapped));
      setDragInfo({ mode: 'resize', layer, livePx: clamped });
      onResizeLayerFont(layer, clamped);
    };

    const onUp = () => {
      setDragInfo(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startMoveYDrag = (e: React.PointerEvent, layer: ScheduleCanvaLayer) => {
    e.preventDefault();
    e.stopPropagation();
    onSelectLayer(layer);

    const startY = e.clientY;
    const startOffset = typography.scheduleOffsetY ?? 0;
    const rootH = stageRef.current?.getBoundingClientRect().height || 300;
    const pxToDesign = 1080 / Math.max(120, rootH);

    setDragInfo({ mode: 'moveY', layer, liveOffsetY: startOffset });

    const onMove = (ev: PointerEvent) => {
      let nextOffset = Math.round((startOffset + (ev.clientY - startY) * pxToDesign) / 4) * 4;
      // Magnetic snap to center (0px) like Canva
      if (Math.abs(nextOffset) <= 18) nextOffset = 0;
      nextOffset = Math.min(260, Math.max(-260, nextOffset));
      setDragInfo({ mode: 'moveY', layer, liveOffsetY: nextOffset });
      onChangeOffsetY(nextOffset);
    };

    const onUp = () => {
      setDragInfo(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const activeOffsetY = typography.scheduleOffsetY ?? 0;
  const showCenterSnap = dragInfo?.mode === 'moveY' && activeOffsetY === 0;

  const selectedDisplayPx =
    dragInfo?.mode === 'resize' && dragInfo.layer === selectedLayer
      ? dragInfo.livePx ?? layerFontSizes[selectedLayer]
      : layerFontSizes[selectedLayer];
  const selectedActualPx = actualLayerDesignPx[selectedLayer];
  const selectedIsClamped = layerClamped[selectedLayer];

  return (
    <div className="space-y-1.5 select-none">
      <div
        ref={stageRef}
        className="relative aspect-video w-full rounded-xl overflow-hidden border border-violet-400/35 bg-black shadow-[0_16px_48px_rgba(0,0,0,0.65)]"
      >
        {/* Real Projector Preview */}
        <div className="w-full h-full pointer-events-none">
          <SlideCanvas
            slide={slide}
            peerSlides={peerSlides}
            nextSlideText={nextSlideText}
            fallbackBackgroundUrl={backgroundUrl}
            fallbackBackgroundType={backgroundType}
            fallbackMotionPreset={motionPreset}
            fallbackBackgroundColor={backgroundColor}
            typography={typography}
            scale={scale}
          />
        </div>

        {/* Canva-Style Center Magnetic Guide */}
        {showGuides && showCenterSnap && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 border-t border-dashed border-fuchsia-400/90 z-20"
          />
        )}

        {/* Canva-Style Interactive Text Layer Boxes & Corner Resize Handles */}
        {showGuides &&
          (['title', 'subtitle', 'body'] as ScheduleCanvaLayer[]).map((layer) => {
            const rect = rects[layer];
            if (!rect) return null;
            const isSelected = selectedLayer === layer;
            const isHovered = hoveredLayer === layer && !isSelected;

            return (
              <div
                key={layer}
                data-canva-box={layer}
                onPointerEnter={() => setHoveredLayer(layer)}
                onPointerLeave={() => setHoveredLayer((prev) => (prev === layer ? null : prev))}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectLayer(layer);
                }}
                className={`absolute rounded-md cursor-pointer transition-colors ${
                  isSelected
                    ? 'border-2 border-violet-400 bg-violet-500/[0.06] z-30 shadow-[0_0_0_1px_rgba(12,8,32,0.85)]'
                    : isHovered
                    ? 'border border-dashed border-violet-300/75 bg-violet-400/[0.04] z-20'
                    : 'border border-transparent z-10'
                }`}
                style={{
                  left: `${rect.left}px`,
                  top: `${rect.top}px`,
                  width: `${rect.width}px`,
                  height: `${rect.height}px`,
                }}
                title={`Klik untuk memilih ${LAYER_LABELS[layer]} · Seret sudut untuk ubah ukuran font`}
              >
                {/* 4 Canva Corner Resize Handles */}
                {isSelected &&
                  (['nw', 'ne', 'sw', 'se'] as const).map((corner) => {
                    const posClass =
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
                        data-canva-handle={`${layer}-${corner}`}
                        onPointerDown={(e) => startResizeDrag(e, layer, corner)}
                        aria-label={`Tarik sudut untuk ubah ukuran ${LAYER_LABELS[layer]}`}
                        className={`absolute ${posClass} h-3.5 w-3.5 rounded-full bg-white border-2 border-violet-600 shadow-md hover:scale-125 transition-transform touch-none`}
                      />
                    );
                  })}
              </div>
            );
          })}

        {/* Live Drag Readout Pill */}
        {dragInfo && (
          <div className="pointer-events-none absolute top-2.5 right-2.5 z-40 rounded-lg bg-slate-950/90 border border-violet-400/50 px-2.5 py-1 text-[11px] font-mono tabular-nums text-white shadow-lg">
            {dragInfo.mode === 'resize'
              ? `${LAYER_LABELS[dragInfo.layer]}: ${dragInfo.livePx}px`
              : `Posisi Y: ${dragInfo.liveOffsetY === 0 ? 'Tengah (Snap)' : `${(dragInfo.liveOffsetY ?? 0) > 0 ? '+' : ''}${dragInfo.liveOffsetY}px`}`}
          </div>
        )}
      </div>

      {/* Non-overlapping Active Layer Control Strip directly beneath the 16:9 canvas */}
      {showGuides && (
        <div className="flex items-center justify-between gap-2 px-1">
          <div
            className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 text-[10.5px] font-semibold border ${
              selectedIsClamped
                ? 'bg-amber-500/20 text-amber-200 border-amber-400/45'
                : 'bg-violet-600/25 text-violet-100 border-violet-400/40'
            }`}
          >
            <span>Aktif: {LAYER_LABELS[selectedLayer]}</span>
            <span className="font-mono tabular-nums text-white">
              {selectedIsClamped ? `${selectedDisplayPx}px → ${selectedActualPx}px` : `${selectedDisplayPx}px`}
            </span>
          </div>

          <button
            type="button"
            onPointerDown={(e) => startMoveYDrag(e, selectedLayer)}
            className="inline-flex items-center gap-1 rounded-lg border border-violet-400/25 bg-[#160F33] hover:bg-violet-600/25 px-2 py-0.5 text-[10.5px] font-medium text-violet-200 cursor-ns-resize touch-none transition-colors"
            title="Seret atas/bawah untuk menggeser posisi vertikal teks"
            aria-label="Geser posisi vertikal teks"
          >
            <MoveVertical className="h-3 w-3 text-violet-300" />
            <span>Geser Posisi Y</span>
            <span className="font-mono text-[10px] text-violet-300/80 tabular-nums">
              {activeOffsetY === 0 ? '0' : `${activeOffsetY > 0 ? '+' : ''}${activeOffsetY}`}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
