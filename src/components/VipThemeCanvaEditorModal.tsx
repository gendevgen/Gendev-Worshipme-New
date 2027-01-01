import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Crown,
  Film,
  Image as ImageIcon,
  Minus,
  MoveVertical,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Upload,
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, Slider } from '@/src/components/ui/controls';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { SlideCanvas } from '@/src/components/SlideCanvas';
import { api } from '@/src/services/api';
import { isTauriDesktop } from '@/src/services/platform';
import { savePersistentMediaFromFile } from '@/src/utils/persistentMediaDb';
import {
  VIP_FOUR_BUILT_IN_THEMES,
  VIP_FOUR_COLOR_LABELS,
  getVipPreviewSlide,
  type VipFourEffect,
} from '@/src/utils/vipFourThemes';
import type { MediaItem, WorshipTheme } from '@/src/types';

type VipCanvaLayer = 'line1' | 'line2';

interface LayerRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface VipThemeCanvaEditorModalProps {
  open: boolean;
  theme: WorshipTheme | null;
  mediaItems: MediaItem[];
  onClose: () => void;
  onSave: (theme: WorshipTheme, applyDefault: boolean) => Promise<void> | void;
  onResetBuiltIn?: (themeId: string) => Promise<void> | void;
  onMediaUploaded?: () => Promise<void> | void;
}

const VIP_IMAGE_PRESETS = [
  { label: 'Golden Sky', url: '/src/assets/images/bg_worship_golden_sky_1795844115592.jpg' },
  { label: 'Light Rays', url: '/src/assets/images/bg_worship_light_rays_1795844114752.jpg' },
  { label: 'Abstract Waves', url: '/src/assets/images/bg_worship_abstract_waves_1795844117461.jpg' },
  { label: 'Ocean Calm', url: '/src/assets/images/bg_worship_ocean_calm_1795844116168.jpg' },
  { label: 'Cross Dusk', url: '/src/assets/images/natal_betlehem_star_1797236499471.jpg' },
];

const VIP_BG_COLOR_SWATCHES = ['#5B0812', '#0B1D4E', '#0A1244', '#1E1B3A', '#140826', '#090D16', '#3B0F0F', '#0F172A'];
const VIP_TEXT_SWATCHES = ['#FFFFFF', '#FFFDF5', '#FACC15', '#FDE68A', '#F59E0B', '#C80E0E', '#92400E', '#38BDF8'];

export function VipThemeCanvaEditorModal({
  open,
  theme,
  mediaItems,
  onClose,
  onSave,
  onResetBuiltIn,
  onMediaUploaded,
}: VipThemeCanvaEditorModalProps) {
  const [draft, setDraft] = useState<WorshipTheme | null>(null);
  const [sampleText, setSampleText] = useState('');
  const [selectedLayer, setSelectedLayer] = useState<VipCanvaLayer>('line1');
  const [rects, setRects] = useState<Partial<Record<VipCanvaLayer, LayerRect>>>({});
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [dragInfo, setDragInfo] = useState<{ mode: 'resize' | 'moveY'; valueLabel: string } | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgInputRef = useRef<HTMLInputElement | null>(null);
  const vidInputRef = useRef<HTMLInputElement | null>(null);

  const availableImages = useMemo(() => {
    const presetUrls = new Set(VIP_IMAGE_PRESETS.map((p) => p.url));
    const seen = new Set<string>(presetUrls);
    return mediaItems.filter((m) => {
      if (m.mediaType !== 'image' || seen.has(m.url)) return false;
      seen.add(m.url);
      return true;
    });
  }, [mediaItems]);
  const availableVideos = useMemo(
    () => mediaItems.filter((m) => m.mediaType === 'video'),
    [mediaItems]
  );

  useEffect(() => {
    if (!open || !theme) return;
    const cloned: WorshipTheme = {
      ...theme,
      typography: { ...theme.typography },
    };
    setDraft(cloned);
    const preview = getVipPreviewSlide(theme.typography.textEffect);
    setSampleText(preview?.text || 'Smua baik.. Smua baik..\nSegala yang tlah Kau perbuat di dalam hidupku');
    setSelectedLayer('line1');
    setUploadMsg(null);
  }, [open, theme]);

  const measureLayers = () => {
    const root = stageRef.current;
    if (!root) return;
    const rr = root.getBoundingClientRect();
    if (rr.width <= 0 || rr.height <= 0) return;

    const next: Partial<Record<VipCanvaLayer, LayerRect>> = {};
    (['line1', 'line2'] as VipCanvaLayer[]).forEach((layer) => {
      const el = root.querySelector(`[data-vip-layer="${layer}"]`) as HTMLElement | null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      next[layer] = {
        left: Math.max(2, r.left - rr.left - 4),
        top: Math.max(2, r.top - rr.top - 1),
        width: Math.min(rr.width - 4, r.width + 8),
        height: Math.min(rr.height - 4, r.height + 2),
      };
    });
    setRects(next);
  };

  useLayoutEffect(() => {
    if (!open || !draft) return;
    measureLayers();
    const raf = requestAnimationFrame(measureLayers);
    const t1 = window.setTimeout(measureLayers, 150);
    const t2 = window.setTimeout(measureLayers, 500);
    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!cancelled) measureLayers();
      });
    }
    const root = stageRef.current;
    let ro: ResizeObserver | null = null;
    if (root && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measureLayers());
      ro.observe(root);
    }
    let mo: MutationObserver | null = null;
    if (root && typeof MutationObserver !== 'undefined') {
      let pendingRaf = 0;
      mo = new MutationObserver(() => {
        if (pendingRaf) return;
        pendingRaf = requestAnimationFrame(() => {
          pendingRaf = 0;
          measureLayers();
        });
      });
      mo.observe(root, { subtree: true, attributes: true, attributeFilter: ['style'] });
    }
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      if (ro) ro.disconnect();
      if (mo) mo.disconnect();
    };
  }, [
    open,
    draft?.id,
    sampleText,
    draft?.typography.maxFontSize,
    draft?.typography.vipLine1Scale,
    draft?.typography.vipLine2Scale,
    draft?.typography.vipOffsetY,
    draft?.typography.maxWidthPct,
    draft?.backgroundType,
    draft?.backgroundUrl,
  ]);

  if (!draft) return null;

  const effect = (draft.typography.textEffect || 'vip_ribbon_brush') as VipFourEffect;
  const colorLabels = VIP_FOUR_COLOR_LABELS[effect] || VIP_FOUR_COLOR_LABELS.vip_ribbon_brush;
  const baseFontPx = Math.round(draft.typography.manualFontSize || draft.typography.maxFontSize || 144);
  const line1Scale = draft.typography.vipLine1Scale ?? 1;
  const line2Scale = draft.typography.vipLine2Scale ?? 1;
  const activeScale = selectedLayer === 'line1' ? line1Scale : line2Scale;
  const activeOffsetY = draft.typography.vipOffsetY ?? 0;
  const overlayPct = Math.round((draft.typography.backgroundOverlayOpacity ?? 0.25) * 100);

  const patchTyp = (patch: Partial<WorshipTheme['typography']>) => {
    setDraft((prev) => (prev ? { ...prev, typography: { ...prev.typography, ...patch } } : prev));
  };

  const setBaseFontSize = (nextPx: number) => {
    const clamped = Math.min(200, Math.max(48, Math.round(nextPx)));
    patchTyp({
      maxFontSize: clamped,
      manualFontSize: clamped,
      lockFontSize: true,
      autoFitMode: 'fixed',
      textScalingMode: 'fixed',
    });
  };

  const setLayerScale = (layer: VipCanvaLayer, nextScale: number) => {
    const clamped = Number(Math.min(2.2, Math.max(0.4, nextScale)).toFixed(2));
    patchTyp(layer === 'line1' ? { vipLine1Scale: clamped } : { vipLine2Scale: clamped });
  };

  const startCornerResize = (
    e: React.PointerEvent,
    layer: VipCanvaLayer,
    corner: 'nw' | 'ne' | 'sw' | 'se'
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedLayer(layer);
    const startX = e.clientX;
    const startY = e.clientY;
    const startScale = layer === 'line1' ? line1Scale : line2Scale;
    const dirX = corner === 'ne' || corner === 'se' ? 1 : -1;
    const dirY = corner === 'sw' || corner === 'se' ? 1 : -1;

    setDragInfo({ mode: 'resize', valueLabel: `${Math.round(startScale * 100)}%` });

    const onMove = (ev: PointerEvent) => {
      const delta = ((ev.clientX - startX) * dirX * 0.55 + (ev.clientY - startY) * dirY * 0.75) / 140;
      const next = Number(Math.min(2.2, Math.max(0.4, startScale + delta)).toFixed(2));
      setDragInfo({ mode: 'resize', valueLabel: `${Math.round(next * 100)}%` });
      setLayerScale(layer, next);
    };
    const onUp = () => {
      setDragInfo(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startMoveY = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const startY = e.clientY;
    const startOffset = activeOffsetY;
    const rootH = stageRef.current?.getBoundingClientRect().height || 300;
    const ratio = 1080 / Math.max(120, rootH);

    setDragInfo({ mode: 'moveY', valueLabel: `${startOffset}px` });
    const onMove = (ev: PointerEvent) => {
      let next = Math.round((startOffset + (ev.clientY - startY) * ratio) / 4) * 4;
      if (Math.abs(next) <= 18) next = 0;
      next = Math.min(240, Math.max(-240, next));
      setDragInfo({ mode: 'moveY', valueLabel: next === 0 ? 'Tengah' : `${next > 0 ? '+' : ''}${next}px` });
      patchTyp({ vipOffsetY: next });
    };
    const onUp = () => {
      setDragInfo(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleUploadBg = async (
    e: React.ChangeEvent<HTMLInputElement>,
    expectedKind: 'image' | 'video'
  ) => {
    const file = e.target.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;
    setUploading(true);
    setUploadMsg(null);
    const cleanTitle = file.name.replace(/\.[^.]+$/, '') || 'Latar VIP';
    try {
      let nextUrl = '';
      if (isTauriDesktop() || file.size > 30 * 1024 * 1024) {
        const saved = await savePersistentMediaFromFile(file);
        const created = await api.uploadMedia({
          filename: file.name,
          title: cleanTitle,
          category: expectedKind === 'video' ? 'Videos' : 'Worship Backgrounds',
          mediaType: expectedKind,
          mimeType: file.type || (expectedKind === 'video' ? 'video/mp4' : 'image/png'),
          dataBase64: '',
          existingUrl: saved.ref,
          fileSize: file.size,
          folder: 'Latar VIP',
        });
        nextUrl = created?.url || saved.ref;
      } else {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Gagal membaca file'));
          reader.readAsDataURL(file);
        });
        const created = await api.uploadMedia({
          filename: file.name,
          title: cleanTitle,
          category: expectedKind === 'video' ? 'Videos' : 'Worship Backgrounds',
          mediaType: expectedKind,
          mimeType: file.type || (expectedKind === 'video' ? 'video/mp4' : 'image/png'),
          dataBase64: dataUrl,
          folder: 'Latar VIP',
        });
        nextUrl = created?.url || dataUrl;
      }
      if (nextUrl) {
        setDraft((prev) =>
          prev
            ? { ...prev, backgroundType: expectedKind, backgroundUrl: nextUrl }
            : prev
        );
        setUploadMsg(`${expectedKind === 'video' ? 'Video' : 'Gambar'} "${cleanTitle}" diterapkan.`);
        if (onMediaUploaded) await onMediaUploaded();
      }
    } catch (err) {
      setUploadMsg(err instanceof Error ? err.message : 'Gagal mengunggah media.');
    } finally {
      setUploading(false);
    }
  };

  const handleReset = () => {
    const builtIn = VIP_FOUR_BUILT_IN_THEMES.find((b) => b.id === draft.id);
    if (builtIn) {
      setDraft({ ...builtIn, typography: { ...builtIn.typography } });
      if (onResetBuiltIn) void onResetBuiltIn(builtIn.id);
    }
  };

  const handleSave = async (applyDefault: boolean) => {
    setSaving(true);
    try {
      await onSave(
        {
          ...draft,
          isVip: true,
          updatedAt: new Date().toISOString(),
        },
        applyDefault
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const previewLines = sampleText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const previewSlide = {
    id: `vip-edit-${draft.id}`,
    label: 'Preview VIP',
    text: sampleText,
    lines: previewLines,
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-5xl max-h-[92vh] flex flex-col overflow-hidden p-4 sm:p-5">
        <DialogHeader className="pr-9 pb-2 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <DialogTitle className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-amber-500 to-yellow-400 px-2 py-0.5 text-[10px] font-extrabold text-slate-950 uppercase tracking-wider">
                <Crown className="h-3 w-3" /> VIP
              </span>
              <span className="truncate">{draft.name}</span>
            </DialogTitle>
            <Button type="button" variant="outline" size="sm" onClick={handleReset} className="h-7 text-[11px]">
              <RotateCcw className="h-3 w-3" /> Reset Bawaan
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto pr-1">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* LEFT: CANVA-STYLE INTERACTIVE 16:9 STAGE */}
            <div className="lg:col-span-7 space-y-2.5">
              <div className="space-y-1.5 select-none">
                <div
                  ref={stageRef}
                  className="relative aspect-video w-full rounded-xl overflow-hidden border border-amber-400/45 bg-black shadow-[0_16px_48px_rgba(0,0,0,0.72)]"
                >
                  <div className="w-full h-full pointer-events-none">
                    <SlideCanvas
                      slide={previewSlide}
                      fallbackBackgroundType={draft.backgroundType}
                      fallbackBackgroundUrl={draft.backgroundUrl}
                      fallbackBackgroundColor={draft.backgroundColor}
                      typography={{ ...draft.typography, textAnimation: 'none', transition: 'none' }}
                      scale={0.31}
                      animateBackdrop={draft.backgroundType === 'video'}
                    />
                  </div>

                  {/* Magnetic center guide */}
                  {dragInfo?.mode === 'moveY' && activeOffsetY === 0 && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 border-t border-dashed border-amber-400 z-20"
                    />
                  )}

                  {/* Clickable Canva Bounding Boxes & 4 Corner Drag Handles */}
                  {(['line1', 'line2'] as VipCanvaLayer[]).map((layer) => {
                    const rect = rects[layer];
                    if (!rect) return null;
                    const isSelected = selectedLayer === layer;
                    return (
                      <div
                        key={layer}
                        data-vip-canva-box={layer}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLayer(layer);
                        }}
                        className={`absolute rounded-md cursor-pointer transition-colors ${
                          isSelected
                            ? 'border-2 border-amber-400 bg-amber-400/[0.04] z-30 shadow-[0_0_0_1px_rgba(0,0,0,0.85)]'
                            : 'border border-dashed border-white/25 hover:border-amber-300/70 z-20'
                        }`}
                        style={{
                          left: `${rect.left}px`,
                          top: `${rect.top}px`,
                          width: `${rect.width}px`,
                          height: `${rect.height}px`,
                        }}
                        title={`Klik untuk pilih ${layer === 'line1' ? 'Baris 1' : 'Baris 2'} · Seret sudut untuk ubah ukuran`}
                      >
                        {isSelected &&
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
                                data-vip-handle={`${layer}-${corner}`}
                                onPointerDown={(e) => startCornerResize(e, layer, corner)}
                                aria-label={`Seret sudut untuk ubah ukuran ${layer}`}
                                className={`absolute ${pos} h-3.5 w-3.5 rounded-full bg-white border-2 border-amber-500 shadow-md hover:scale-125 transition-transform touch-none`}
                              />
                            );
                          })}
                      </div>
                    );
                  })}

                  {dragInfo && (
                    <div className="pointer-events-none absolute top-2.5 right-2.5 z-40 rounded-lg bg-slate-950/90 border border-amber-400/50 px-2.5 py-1 text-[11px] font-mono text-amber-200 shadow-lg">
                      {dragInfo.mode === 'resize'
                        ? `${selectedLayer === 'line1' ? 'Baris 1' : 'Baris 2'}: ${dragInfo.valueLabel}`
                        : `Posisi Y: ${dragInfo.valueLabel}`}
                    </div>
                  )}
                </div>

                {/* Non-overlapping Active Layer Control Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-100">
                    <span>Aktif: {selectedLayer === 'line1' ? 'Baris 1' : 'Baris 2'}</span>
                    <span className="font-mono tabular-nums text-white">{Math.round(activeScale * 100)}%</span>
                  </div>

                  <button
                    type="button"
                    onPointerDown={startMoveY}
                    className="inline-flex items-center gap-1 rounded-lg border border-violet-400/25 bg-[#160F33] hover:bg-violet-600/25 px-2.5 py-0.5 text-[11px] font-medium text-violet-200 cursor-ns-resize touch-none"
                    title="Seret atas/bawah untuk menggeser posisi vertikal teks"
                  >
                    <MoveVertical className="h-3 w-3 text-amber-300" />
                    <span>Geser Posisi Y</span>
                    <span className="font-mono text-[10px] text-amber-200/90">
                      {activeOffsetY === 0 ? '0' : `${activeOffsetY > 0 ? '+' : ''}${activeOffsetY}`}
                    </span>
                  </button>
                </div>
              </div>

              {/* Optional live sample text box to test short/long lyrics */}
              <div className="rounded-xl border border-violet-400/20 bg-[#0D0822]/80 p-2.5 space-y-1">
                <label className="text-[11px] font-medium text-violet-200/80">
                  Tes Contoh Lirik (hanya untuk preview di editor)
                </label>
                <Input
                  value={sampleText.replace(/\n/g, ' / ')}
                  onChange={(e) => setSampleText(e.target.value.replace(/\s*\/\s*/g, '\n'))}
                  placeholder="Baris 1 / Baris 2"
                  className="h-8 text-xs"
                />
              </div>
            </div>

            {/* RIGHT: FOCUSED VIP CONTROLS (UKURAN · LATAR GAMBAR/VIDEO/WARNA · WARNA) */}
            <div className="lg:col-span-5 space-y-3">
              {/* 1. UKURAN (Canva-style exact stepper + per-line scale) */}
              <div className="rounded-xl border border-amber-400/25 bg-[#0D0822]/90 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">1. Ukuran Teks</span>
                  <div className="inline-flex rounded-lg border border-violet-400/25 bg-[#160F33] p-0.5 text-[10.5px]">
                    {(
                      [
                        ['line1', 'Baris 1'],
                        ['line2', 'Baris 2'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSelectedLayer(id)}
                        className={`px-2 py-0.5 rounded-md font-semibold transition-colors ${
                          selectedLayer === id
                            ? 'bg-amber-500 text-slate-950'
                            : 'text-violet-200/75 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Exact Global Base Font Size Stepper */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-violet-200/80">Ukuran Utama (px)</span>
                  <div className="inline-flex items-center rounded-lg border border-amber-400/35 bg-[#0C0820] overflow-hidden h-8">
                    <button
                      type="button"
                      onClick={() => setBaseFontSize(baseFontPx - 6)}
                      className="h-full px-2 text-violet-100 hover:bg-amber-500/25"
                      aria-label="Perkecil ukuran utama"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="number"
                      min={48}
                      max={200}
                      step={2}
                      value={baseFontPx}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isFinite(v) && v > 0) setBaseFontSize(v);
                      }}
                      aria-label="Ukuran Utama VIP (px)"
                      className="w-12 h-full bg-transparent text-center font-mono text-xs font-bold tabular-nums text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setBaseFontSize(baseFontPx + 6)}
                      className="h-full px-2 text-violet-100 hover:bg-amber-500/25"
                      aria-label="Perbesar ukuran utama"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <Slider
                  value={[baseFontPx]}
                  min={48}
                  max={200}
                  step={2}
                  onValueChange={([v]) => setBaseFontSize(v)}
                />

                {/* Per-line Canva Scale */}
                <div className="space-y-1.5 pt-1 border-t border-violet-400/15">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-violet-200/85">
                      Skala <strong className="text-amber-200">{selectedLayer === 'line1' ? 'Baris 1' : 'Baris 2'}</strong>
                    </span>
                    <span className="font-mono text-white tabular-nums">{Math.round(activeScale * 100)}%</span>
                  </div>
                  <Slider
                    value={[Math.round(activeScale * 100)]}
                    min={40}
                    max={220}
                    step={2}
                    onValueChange={([v]) => setLayerScale(selectedLayer, v / 100)}
                  />
                </div>

                {/* Quick Size Presets */}
                <div className="flex items-center gap-1.5">
                  {[
                    { label: 'Kecil', px: 112 },
                    { label: 'Seimbang', px: 144 },
                    { label: 'Besar', px: 174 },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setBaseFontSize(p.px);
                        patchTyp({ vipLine1Scale: 1, vipLine2Scale: 1, vipOffsetY: 0 });
                      }}
                      className="flex-1 h-7 rounded-lg border border-violet-400/25 bg-[#181136] text-[10.5px] font-semibold text-violet-100 hover:border-amber-400/60 hover:text-amber-100 transition-colors"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. WARNA (Text 1, Text 2, Accent, Band/3D) */}
              <div className="rounded-xl border border-violet-400/25 bg-[#0D0822]/90 p-3 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Palette className="h-3.5 w-3.5 text-amber-300" />
                  <span>2. Warna Tema</span>
                </div>

                {(
                  [
                    {
                      key: 'textColor' as const,
                      label: colorLabels.primary,
                      val: draft.typography.textColor || '#FFFFFF',
                    },
                    {
                      key: 'vipSecondaryColor' as const,
                      label: colorLabels.secondary,
                      val: draft.typography.vipSecondaryColor || '#FFFFFF',
                    },
                    {
                      key: 'accentColor' as const,
                      label: colorLabels.accent,
                      val: draft.typography.accentColor || '#FACC15',
                    },
                    ...(colorLabels.showBand
                      ? [
                          {
                            key: 'vipBandColor' as const,
                            label: colorLabels.band,
                            val: draft.typography.vipBandColor || '#C80E0E',
                          },
                        ]
                      : []),
                  ]
                ).map((item) => (
                  <div key={item.key} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-violet-200/85">
                      <span>{item.label}</span>
                      <span className="font-mono text-[10px] text-violet-300">{item.val}</span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <input
                        type="color"
                        value={item.val.startsWith('#') ? item.val : '#FFFFFF'}
                        onChange={(e) => patchTyp({ [item.key]: e.target.value })}
                        className="h-6 w-8 rounded border border-violet-400/30 bg-transparent cursor-pointer"
                        aria-label={item.label}
                      />
                      {VIP_TEXT_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => patchTyp({ [item.key]: hex })}
                          className={`h-5 w-5 rounded border transition-transform ${
                            item.val.toUpperCase() === hex.toUpperCase()
                              ? 'border-amber-400 scale-110 ring-1 ring-amber-400'
                              : 'border-white/25'
                          }`}
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* 3. LATAR BELAKANG (Gambar / Video / Warna) */}
              <div className="rounded-xl border border-violet-400/25 bg-[#0D0822]/90 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">3. Latar Belakang</span>
                  <div className="inline-flex rounded-lg border border-violet-400/25 bg-[#0A061B] overflow-hidden text-[10.5px]">
                    {(
                      [
                        ['image', 'Gambar', ImageIcon],
                        ['video', 'Video', Film],
                        ['color', 'Warna', Palette],
                      ] as const
                    ).map(([kindId, label, Icon]) => (
                      <button
                        key={kindId}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => (prev ? { ...prev, backgroundType: kindId } : prev))
                        }
                        className={`inline-flex items-center gap-1 px-2 py-1 whitespace-nowrap ${
                          draft.backgroundType === kindId
                            ? 'bg-amber-500 text-slate-950 font-semibold'
                            : 'text-violet-200/80 hover:text-white'
                        }`}
                      >
                        <Icon className="h-3 w-3" /> {label}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  ref={imgInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => void handleUploadBg(e, 'image')}
                />
                <input
                  ref={vidInputRef}
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => void handleUploadBg(e, 'video')}
                />

                {draft.backgroundType === 'image' ? (
                  <div className="space-y-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={uploading}
                      onClick={() => imgInputRef.current?.click()}
                      className="w-full h-7 text-[11px]"
                    >
                      <Upload className="h-3 w-3" /> {uploading ? 'Mengunggah...' : 'Upload Gambar Latar'}
                    </Button>
                    <div className="grid grid-cols-5 gap-1.5 max-h-[82px] overflow-y-auto pr-0.5">
                      {VIP_IMAGE_PRESETS.map((bg) => (
                        <button
                          key={bg.url}
                          type="button"
                          onClick={() =>
                            setDraft((prev) =>
                              prev ? { ...prev, backgroundType: 'image', backgroundUrl: bg.url } : prev
                            )
                          }
                          className={`h-9 rounded-md overflow-hidden border-2 ${
                            draft.backgroundUrl === bg.url ? 'border-amber-400' : 'border-white/15 opacity-80 hover:opacity-100'
                          }`}
                          title={bg.label}
                        >
                          <img src={bg.url} alt={bg.label} className="w-full h-full object-cover" />
                        </button>
                      ))}
                      {availableImages.map((img) => (
                        <button
                          key={img.id}
                          type="button"
                          onClick={() =>
                            setDraft((prev) =>
                              prev ? { ...prev, backgroundType: 'image', backgroundUrl: img.url } : prev
                            )
                          }
                          className={`h-9 rounded-md overflow-hidden border-2 ${
                            draft.backgroundUrl === img.url ? 'border-amber-400' : 'border-white/15 opacity-80 hover:opacity-100'
                          }`}
                          title={img.title}
                        >
                          <img src={img.thumbnailUrl || img.url} alt={img.title} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                ) : draft.backgroundType === 'video' ? (
                  <div className="space-y-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={uploading}
                      onClick={() => vidInputRef.current?.click()}
                      className="w-full h-7 text-[11px]"
                    >
                      <Upload className="h-3 w-3" /> {uploading ? 'Mengunggah...' : 'Upload Video Loop (MP4/WebM)'}
                    </Button>
                    {availableVideos.length > 0 ? (
                      <div className="grid grid-cols-2 gap-1.5 max-h-[82px] overflow-y-auto">
                        {availableVideos.map((vid) => (
                          <button
                            key={vid.id}
                            type="button"
                            onClick={() =>
                              setDraft((prev) =>
                                prev ? { ...prev, backgroundType: 'video', backgroundUrl: vid.url } : prev
                              )
                            }
                            className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] truncate ${
                              draft.backgroundUrl === vid.url
                                ? 'border-amber-400 bg-amber-500/20 text-white'
                                : 'border-violet-400/20 bg-[#150E30] text-violet-200'
                            }`}
                            title={vid.title}
                          >
                            <Film className="h-3 w-3 shrink-0 text-amber-300" />
                            <span className="truncate">{vid.title}</span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[10.5px] text-violet-300/70">Belum ada video di pustaka. Unggah MP4/WebM di atas.</p>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="color"
                      value={(draft.backgroundColor || '#5B0812').startsWith('#') ? draft.backgroundColor || '#5B0812' : '#5B0812'}
                      onChange={(e) =>
                        setDraft((prev) => (prev ? { ...prev, backgroundColor: e.target.value } : prev))
                      }
                      className="h-8 w-10 rounded border border-violet-400/30 bg-transparent cursor-pointer"
                    />
                    {VIP_BG_COLOR_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => (prev ? { ...prev, backgroundColor: hex } : prev))
                        }
                        className={`h-6 w-6 rounded border ${
                          (draft.backgroundColor || '').toUpperCase() === hex.toUpperCase()
                            ? 'border-amber-400 scale-110 ring-1 ring-amber-400'
                            : 'border-white/25'
                        }`}
                        style={{ backgroundColor: hex }}
                        title={hex}
                      />
                    ))}
                  </div>
                )}

                {uploadMsg && <p className="text-[10.5px] text-emerald-300">{uploadMsg}</p>}

                <div className="space-y-1 pt-1 border-t border-violet-400/15">
                  <div className="flex items-center justify-between text-[10.5px] text-violet-200/80">
                    <span>Gelap Latar</span>
                    <span className="font-mono tabular-nums text-white">{overlayPct}%</span>
                  </div>
                  <Slider
                    value={[overlayPct]}
                    min={0}
                    max={80}
                    step={1}
                    onValueChange={([v]) => patchTyp({ backgroundOverlayOpacity: Number((v / 100).toFixed(2)) })}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="shrink-0 flex flex-wrap justify-end gap-2 pt-3 mt-2 border-t border-violet-400/20">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={saving}
            onClick={() => void handleSave(false)}
          >
            <Save className="h-3.5 w-3.5" /> Simpan Tema VIP
          </Button>
          <Button
            type="button"
            variant="live"
            size="sm"
            disabled={saving}
            onClick={() => void handleSave(true)}
          >
            <Crown className="h-3.5 w-3.5" /> Simpan &amp; Pakai Default
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
