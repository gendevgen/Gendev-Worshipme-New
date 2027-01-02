import React, { useMemo, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ChevronDown,
  ChevronRight,
  Lock,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Unlock,
} from 'lucide-react';
import type {
  LongTextPolicy,
  MotionDirection,
  MotionEngineConfig,
  MotionLyricLayout,
  MotionQuality,
  SectionLayoutOverride,
  SlideContent,
  SlideTransition,
  SongSectionLayoutKey,
  TextAnimationEasing,
  TextEffectStyle,
  TextEntranceAnimation,
  TextExitAnimation,
  TypographyConfig,
  TypographyStyleId,
  WorshipTheme,
} from '@/src/types';
import { SECTION_LAYOUT_OPTIONS, detectSlideSectionKey } from '@/src/utils/sectionLayout';
import { resolveFontStack } from '@/src/utils/dynamicLyrics';
import {
  TEXT_ANIMATION_2_OPTIONS,
  TEXT_EXIT_ANIMATION_OPTIONS,
  TYPOGRAPHY_STYLE_LIBRARY,
} from '@/src/utils/typographyLibrary';
import {
  MOTION_LYRIC_LAYOUT_OPTIONS,
  TEXT_ANIMATION_OPTIONS,
  TEXT_EFFECT_OPTIONS,
  WORSHIP_FONT_OPTIONS,
} from '@/src/utils/worshipThemes';
import {
  VIP_FOUR_COLOR_LABELS,
  isVipFourEffect,
  type VipFourEffect,
} from '@/src/utils/vipFourThemes';
import {
  IMAGE_MOTION_STYLE_OPTIONS,
  isMotionEngine2Preset,
} from '@/src/components/MotionCanvasRenderer';
import {
  SMART_TYPOGRAPHY_MODES,
  getUnknownThemeProperties,
  getUnknownTypographyProperties,
  mapSmartTypographyModePatch,
  resolveSmartTypographyMode,
  type SmartTypographyModeId,
} from '@/src/utils/unifiedEditorAdapter';
import type { UnifiedLayerId } from '@/src/components/editor/UnifiedEditorCanvasStage';

const EASING_OPTIONS: Array<{ id: TextAnimationEasing; label: string }> = [
  { id: 'ease_out', label: 'Ease Out' },
  { id: 'cinematic', label: 'Cinematic Slow' },
  { id: 'spring', label: 'Spring Kinetic' },
  { id: 'ease_in_out', label: 'Ease In-Out' },
  { id: 'linear', label: 'Linear' },
];

const MOTION_DIRECTIONS: Array<{ id: MotionDirection; label: string }> = [
  { id: 'normal', label: 'Normal' },
  { id: 'reverse', label: 'Mundur' },
  { id: 'up', label: 'Atas' },
  { id: 'down', label: 'Bawah' },
  { id: 'left', label: 'Kiri' },
  { id: 'right', label: 'Kanan' },
];

const BG_POSITIONS = [
  { id: 'center center', label: 'Tengah' },
  { id: 'center top', label: 'Atas' },
  { id: 'center bottom', label: 'Bawah' },
  { id: 'left center', label: 'Kiri' },
  { id: 'right center', label: 'Kanan' },
];

const LEGACY_ANIMATIONS = TEXT_ANIMATION_OPTIONS.filter(
  (a) => !TEXT_ANIMATION_2_OPTIONS.some((v2) => v2.id === a.id)
);

type InspectorSectionId =
  | 'position'
  | 'sections'
  | 'typography'
  | 'style'
  | 'background'
  | 'animation'
  | 'advanced';

interface UnifiedEditorRightInspectorProps {
  theme: WorshipTheme;
  motionConfig: MotionEngineConfig;
  activeSlide?: SlideContent | null;
  previewSectionKey?: SongSectionLayoutKey | null;
  selectedLayers?: UnifiedLayerId[];
  onSelectLayer?: (layer: UnifiedLayerId, multi?: boolean) => void;
  onUpdateTheme: (patch: Partial<WorshipTheme>, recordHistory?: boolean) => void;
  onUpdateTypography: (patch: Partial<TypographyConfig>, recordHistory?: boolean) => void;
  onUpdateMotionConfig: (patch: Partial<MotionEngineConfig>, recordHistory?: boolean) => void;
  onResetMotionConfig: () => void;
  onUpdateUnknownThemeKey: (key: string, rawValue: string) => void;
  onUpdateUnknownTypographyKey: (key: string, rawValue: string) => void;
  onApplyTypographyStyle: (styleId: TypographyStyleId) => void;
  onReplayAnimation: () => void;
  onFitToMargin?: () => void;
}

export function UnifiedEditorRightInspector({
  theme,
  motionConfig,
  activeSlide = null,
  previewSectionKey = null,
  selectedLayers = [],
  onSelectLayer,
  onUpdateTheme,
  onUpdateTypography,
  onUpdateMotionConfig,
  onResetMotionConfig,
  onUpdateUnknownThemeKey,
  onUpdateUnknownTypographyKey,
  onApplyTypographyStyle,
  onReplayAnimation,
  onFitToMargin,
}: UnifiedEditorRightInspectorProps) {
  const [openSections, setOpenSections] = useState<Record<InspectorSectionId, boolean>>({
    position: true,
    sections: false,
    typography: true,
    style: true,
    background: false,
    animation: false,
    advanced: false,
  });
  const [editingSectionKey, setEditingSectionKey] = useState<SongSectionLayoutKey>('chorus');
  React.useEffect(() => {
    if (previewSectionKey) {
      setEditingSectionKey(previewSectionKey);
    }
  }, [previewSectionKey]);
  const detectedSectionKey = detectSlideSectionKey(activeSlide);
  const [fontPickerOpen, setFontPickerOpen] = useState(false);
  const [fontSearch, setFontSearch] = useState('');
  const [vipTargetOverride, setVipTargetOverride] = useState<'line1' | 'line2' | 'both' | null>(null);

  const typ = theme.typography;
  const isVip = isVipFourEffect(typ.textEffect);
  const isVipManual = typ.autoFitMode === 'manual';
  const vipLabels = isVip
    ? VIP_FOUR_COLOR_LABELS[typ.textEffect as VipFourEffect] || VIP_FOUR_COLOR_LABELS.vip_ribbon_brush
    : null;
  const smartMode = resolveSmartTypographyMode(typ);
  const currentFontSize = Math.round(typ.manualFontSize || typ.maxFontSize || 96);

  // Determine active VIP item synced with canvas selection
  const activeVipItem: 'line1' | 'line2' | 'both' =
    selectedLayers.includes('vip_line1') && selectedLayers.includes('vip_line2')
      ? 'both'
      : selectedLayers.includes('vip_line2')
      ? 'line2'
      : selectedLayers.includes('vip_line1')
      ? 'line1'
      : vipTargetOverride || 'line1';

  const selectVipItem = (target: 'line1' | 'line2' | 'both') => {
    setVipTargetOverride(target);
    if (!onSelectLayer) return;
    if (target === 'line1') onSelectLayer('vip_line1', false);
    else if (target === 'line2') onSelectLayer('vip_line2', false);
    else {
      onSelectLayer('vip_line1', false);
      onSelectLayer('vip_line2', true);
    }
  };

  const filteredFonts = useMemo(() => {
    const q = fontSearch.trim().toLowerCase();
    if (!q) return WORSHIP_FONT_OPTIONS;
    return WORSHIP_FONT_OPTIONS.filter((f) => f.toLowerCase().includes(q));
  }, [fontSearch]);

  const unknownThemeProps = useMemo(
    () => getUnknownThemeProperties(theme as unknown as Record<string, unknown>),
    [theme]
  );
  const unknownTypProps = useMemo(
    () => getUnknownTypographyProperties(typ as unknown as Record<string, unknown>),
    [typ]
  );

  const toggleSection = (id: InspectorSectionId) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const setExactFontSize = (px: number) => {
    const clamped = Math.min(400, Math.max(24, Math.round(px)));
    onUpdateTypography({
      autoFitMode: typ.lockFontSize ? 'fixed' : 'manual',
      autoFitFullScreen: false,
      textScalingMode: 'fixed',
      maxFontSize: clamped,
      manualFontSize: clamped,
      minFontSize: Math.min(typ.minFontSize, clamped),
    });
  };

  const SectionHeader = ({ id, title }: { id: InspectorSectionId; title: string }) => (
    <button
      type="button"
      onClick={() => toggleSection(id)}
      className="w-full py-2.5 px-3.5 flex items-center justify-between text-left hover:bg-slate-800/40 transition-colors"
    >
      <span className="text-xs font-semibold text-slate-100">{title}</span>
      {openSections[id] ? (
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      ) : (
        <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
      )}
    </button>
  );

  return (
    <aside className="w-full lg:w-[300px] xl:w-[320px] shrink-0 border-t lg:border-t-0 lg:border-l border-slate-800 bg-[#0D1018] min-h-0 max-h-[38vh] lg:max-h-none overflow-y-auto divide-y divide-slate-800">
      {/* 1. POSITION & DIMENSIONS */}
      <section>
        <SectionHeader
          id="position"
          title={isVip ? 'Tata Letak & Posisi VIP' : 'Posisi & Dimensi'}
        />
        {openSections.position && (
          <div className="px-3.5 pb-3.5 space-y-3">
            {isVip ? (
              <div className="space-y-3">
                {/* Active VIP item switcher (synced with canvas selection) */}
                <div className="grid grid-cols-3 gap-1 rounded-md border border-slate-800 bg-slate-900 p-0.5">
                  {(
                    [
                      ['line1', 'Baris 1'],
                      ['line2', 'Baris 2'],
                      ['both', 'Keduanya'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => selectVipItem(id)}
                      className={`h-7 rounded text-[11px] font-medium transition-colors ${
                        activeVipItem === id
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Clean 2-way VIP sizing mode toggle (replaces conflicting 8-option dropdown & min/max inputs) */}
                <div className="space-y-1">
                  <span className="text-[11px] text-slate-400 block">Mode Ukuran VIP</span>
                  <div className="grid grid-cols-2 gap-1 rounded-md border border-slate-800 bg-slate-900 p-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateTypography({
                          autoFitMode: 'fit_stanza',
                          lockFontSize: false,
                          autoFitFullScreen: false,
                          textScalingMode: 'consistent',
                        })
                      }
                      className={`h-7 rounded text-[11px] font-medium transition-colors ${
                        !isVipManual
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Otomatis
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateTypography({
                          autoFitMode: 'manual',
                          lockFontSize: false,
                          autoFitFullScreen: false,
                          textScalingMode: 'fixed',
                        })
                      }
                      className={`h-7 rounded text-[11px] font-medium transition-colors ${
                        isVipManual
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Manual (Bebas)
                    </button>
                  </div>
                </div>

                {activeVipItem === 'both' ? (
                  <div className="space-y-2.5">
                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-400">Geser Semua Y</span>
                        <span className="font-mono tabular-nums text-slate-200">
                          {typ.vipOffsetY ?? 0}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-240}
                        max={240}
                        step={4}
                        value={typ.vipOffsetY ?? 0}
                        onChange={(e) => onUpdateTypography({ vipOffsetY: Number(e.target.value) })}
                        className="w-full accent-indigo-500"
                      />
                    </label>
                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-400">Ukuran Dasar Poster</span>
                        <span className="font-mono tabular-nums text-slate-200">
                          {Math.round(typ.manualFontSize || typ.maxFontSize || 144)}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={60}
                        max={300}
                        step={4}
                        value={Math.round(typ.manualFontSize || typ.maxFontSize || 144)}
                        onChange={(e) => {
                          const next = Number(e.target.value);
                          onUpdateTypography({
                            maxFontSize: next,
                            manualFontSize: isVipManual ? next : typ.manualFontSize,
                          });
                        }}
                        className="w-full accent-indigo-500"
                      />
                    </label>
                  </div>
                ) : (() => {
                  const isL1 = activeVipItem === 'line1';
                  const offX = isL1 ? typ.vipLine1OffsetX ?? 0 : typ.vipLine2OffsetX ?? 0;
                  const offY = isL1 ? typ.vipLine1OffsetY ?? 0 : typ.vipLine2OffsetY ?? 0;
                  const scalePct = Math.round((isL1 ? typ.vipLine1Scale ?? 1 : typ.vipLine2Scale ?? 1) * 100);
                  const widthPct = Math.round(
                    isL1
                      ? typ.vipLine1WidthPct ?? typ.maxWidthPct ?? 94
                      : typ.vipLine2WidthPct ?? typ.maxWidthPct ?? 94
                  );
                  const rotDeg = isL1 ? typ.vipLine1RotateDeg ?? 0 : typ.vipLine2RotateDeg ?? 0;
                  const patch = (fields: Partial<TypographyConfig>) => onUpdateTypography(fields);

                  return (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <label className="block space-y-1">
                          <span className="text-[11px] text-slate-400">Posisi X (px)</span>
                          <input
                            type="number"
                            min={-900}
                            max={900}
                            step={8}
                            value={offX}
                            onChange={(e) => {
                              const v = Math.min(900, Math.max(-900, Number(e.target.value) || 0));
                              patch(isL1 ? { vipLine1OffsetX: v } : { vipLine2OffsetX: v });
                            }}
                            className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 font-mono text-xs tabular-nums text-slate-100"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-[11px] text-slate-400">Posisi Y (px)</span>
                          <input
                            type="number"
                            min={-500}
                            max={500}
                            step={8}
                            value={offY}
                            onChange={(e) => {
                              const v = Math.min(500, Math.max(-500, Number(e.target.value) || 0));
                              patch(isL1 ? { vipLine1OffsetY: v } : { vipLine2OffsetY: v });
                            }}
                            className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 font-mono text-xs tabular-nums text-slate-100"
                          />
                        </label>
                      </div>

                      <label className="block space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-400">
                            Skala {isL1 ? 'Baris 1' : 'Baris 2'} (%)
                          </span>
                          <span className="font-mono tabular-nums text-slate-200">{scalePct}%</span>
                        </div>
                        <input
                          type="range"
                          min={40}
                          max={400}
                          step={5}
                          value={scalePct}
                          onChange={(e) => {
                            const nextScale = Math.min(4.0, Math.max(0.4, Number(e.target.value) / 100));
                            patch({
                              autoFitMode: 'manual',
                              lockFontSize: false,
                              autoFitFullScreen: false,
                              textScalingMode: 'fixed',
                              ...(isL1 ? { vipLine1Scale: nextScale } : { vipLine2Scale: nextScale }),
                            });
                          }}
                          className="w-full accent-indigo-500"
                        />
                      </label>

                      <label className="block space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-400">
                            Lebar {isL1 ? 'Baris 1' : 'Baris 2'} (%)
                          </span>
                          <span className="font-mono tabular-nums text-slate-200">{widthPct}%</span>
                        </div>
                        <input
                          type="range"
                          min={25}
                          max={100}
                          step={1}
                          value={widthPct}
                          onChange={(e) => {
                            const nextW = Math.min(100, Math.max(25, Number(e.target.value) || 94));
                            patch(isL1 ? { vipLine1WidthPct: nextW } : { vipLine2WidthPct: nextW });
                          }}
                          className="w-full accent-indigo-500"
                        />
                      </label>

                      <label className="block space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-400">
                            Rotasi {isL1 ? 'Baris 1' : 'Baris 2'} (°)
                          </span>
                          <span className="font-mono tabular-nums text-slate-200">{rotDeg}°</span>
                        </div>
                        <input
                          type="range"
                          min={-25}
                          max={25}
                          step={1}
                          value={rotDeg}
                          onChange={(e) => {
                            const nextR = Math.min(25, Math.max(-25, Number(e.target.value) || 0));
                            patch(isL1 ? { vipLine1RotateDeg: nextR } : { vipLine2RotateDeg: nextR });
                          }}
                          className="w-full accent-indigo-500"
                        />
                      </label>
                    </div>
                  );
                })()}

                {/* One-click smart arrangement actions for separating the 2 items */}
                <div className="space-y-1 pt-1">
                  <span className="text-[10px] uppercase tracking-wider text-slate-500 block">
                    Susun Cepat 2 Item
                  </span>
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateTypography({
                          vipLine1OffsetX: 0,
                          vipLine1OffsetY: -96,
                          vipLine2OffsetX: 0,
                          vipLine2OffsetY: 96,
                        })
                      }
                      className="h-7 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[11px] text-slate-200"
                    >
                      Pisah
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateTypography({
                          vipLine1OffsetX: -220,
                          vipLine1OffsetY: -96,
                          vipLine2OffsetX: 220,
                          vipLine2OffsetY: 96,
                        })
                      }
                      className="h-7 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[11px] text-slate-200"
                    >
                      Diagonal
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateTypography({
                          vipLine1OffsetX: 0,
                          vipLine2OffsetX: 0,
                        })
                      }
                      className="h-7 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[11px] text-slate-200"
                    >
                      Tengah X
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Alignment shortcuts (Standard themes only) */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex rounded-md border border-slate-800 bg-slate-900 p-0.5">
                    {(
                      [
                        ['left', AlignLeft, 'Kiri'],
                        ['center', AlignCenter, 'Tengah'],
                        ['right', AlignRight, 'Kanan'],
                      ] as const
                    ).map(([id, Icon, label]) => (
                      <button
                        key={id}
                        type="button"
                        title={`Rata ${label}`}
                        onClick={() => onUpdateTypography({ textAlign: id })}
                        className={`flex-1 h-7 rounded flex items-center justify-center transition-colors ${
                          typ.textAlign === id
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </button>
                    ))}
                  </div>
                  <div className="flex rounded-md border border-slate-800 bg-slate-900 p-0.5">
                    {(
                      [
                        ['top', 'Atas'],
                        ['middle', 'Tengah'],
                        ['bottom', 'Bawah'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onUpdateTypography({ verticalAlign: id })}
                        className={`flex-1 h-7 rounded text-[11px] font-medium transition-colors ${
                          typ.verticalAlign === id
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">X (%)</span>
                    <input
                      type="number"
                      min={-30}
                      max={30}
                      step={0.5}
                      value={typ.offsetX ?? 0}
                      onChange={(e) =>
                        onUpdateTypography({ offsetX: Math.min(30, Math.max(-30, Number(e.target.value) || 0)) })
                      }
                      className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 font-mono text-xs tabular-nums text-slate-100"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">Y (%)</span>
                    <input
                      type="number"
                      min={-30}
                      max={30}
                      step={0.5}
                      value={typ.offsetY ?? 0}
                      onChange={(e) =>
                        onUpdateTypography({ offsetY: Math.min(30, Math.max(-30, Number(e.target.value) || 0)) })
                      }
                      className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 font-mono text-xs tabular-nums text-slate-100"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">Lebar Teks (%)</span>
                    <input
                      type="number"
                      min={30}
                      max={100}
                      step={2}
                      value={typ.customLayoutZones?.[typ.displayMode]?.widthPct ?? typ.maxWidthPct ?? 92}
                      onChange={(e) => {
                        const nextW = Math.min(100, Math.max(30, Number(e.target.value) || 92));
                        onUpdateTypography({
                          maxWidthPct: nextW,
                          customLayoutZones: {
                            ...(typ.customLayoutZones || {}),
                            [typ.displayMode]: {
                              ...(typ.customLayoutZones?.[typ.displayMode] || {}),
                              widthPct: nextW,
                            },
                          },
                        });
                      }}
                      className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 font-mono text-xs tabular-nums text-slate-100"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">Margin Aman (%)</span>
                    <input
                      type="number"
                      min={2}
                      max={20}
                      step={1}
                      value={typ.safeAreaPaddingPct ?? 6}
                      onChange={(e) =>
                        onUpdateTypography({
                          safeAreaPaddingPct: Math.min(20, Math.max(2, Number(e.target.value) || 6)),
                        })
                      }
                      className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 font-mono text-xs tabular-nums text-slate-100"
                    />
                  </label>
                </div>
              </>
            )}

            {/* Optical Fit & Safe Margin Guard switches */}
            <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
              <label className="flex items-center justify-between gap-2 text-[11px] text-slate-300 cursor-pointer">
                <span>Optical Fit (Tinggi Besar)</span>
                <input
                  type="checkbox"
                  checked={typ.opticalFitEnabled !== false}
                  onChange={(e) => onUpdateTypography({ opticalFitEnabled: e.target.checked })}
                  className="h-3.5 w-3.5 accent-indigo-500 rounded"
                />
              </label>
              <label className="flex items-center justify-between gap-2 text-[11px] text-slate-300 cursor-pointer">
                <span>Pagar Margin Aman</span>
                <input
                  type="checkbox"
                  checked={typ.autoSafeGuard !== false}
                  onChange={(e) => onUpdateTypography({ autoSafeGuard: e.target.checked })}
                  className="h-3.5 w-3.5 accent-indigo-500 rounded"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {onFitToMargin && (
                <button
                  type="button"
                  onClick={onFitToMargin}
                  className="h-7 rounded-md border border-indigo-500/40 bg-indigo-500/15 hover:bg-indigo-500/25 text-[11px] font-medium text-indigo-100 inline-flex items-center justify-center gap-1 whitespace-nowrap"
                >
                  <Maximize2 className="h-3 w-3" /> Pas-kan Margin
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  onUpdateTypography(
                    isVip
                      ? {
                          vipOffsetY: 0,
                          vipLine1Scale: 1,
                          vipLine2Scale: 1,
                          vipLine1OffsetX: 0,
                          vipLine1OffsetY: 0,
                          vipLine2OffsetX: 0,
                          vipLine2OffsetY: 0,
                          vipLine1WidthPct: undefined,
                          vipLine2WidthPct: undefined,
                          vipLine1RotateDeg: 0,
                          vipLine2RotateDeg: 0,
                          vipHideLine1: false,
                          vipHideLine2: false,
                          maxWidthPct: 94,
                        }
                      : { offsetX: 0, offsetY: 0, maxWidthPct: 92 }
                  )
                }
                className={`${onFitToMargin ? '' : 'col-span-2 '}h-7 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[11px] text-slate-300 inline-flex items-center justify-center gap-1 whitespace-nowrap`}
              >
                <RotateCcw className="h-3 w-3" /> Reset Posisi
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 1B. PER-SECTION SONG LAYOUT OVERRIDES (Bait, Reff, Pre-Chorus, Bridge, Intro, Ending) */}
      <section>
        <SectionHeader id="sections" title="Layout per Bagian Lagu" />
        {openSections.sections && (
          <div className="px-3.5 pb-3.5 space-y-2.5">
            <p className="text-[10px] text-slate-400 leading-relaxed">
              Atur posisi atau skala khusus untuk bagian lagu tertentu (mis. <span className="text-slate-200">Reff</span> lebih besar di tengah, <span className="text-slate-200">Bait</span> di bawah) tanpa mengubah warna &amp; font tema.
            </p>
            {detectedSectionKey && (
              <div className="flex items-center justify-between rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-1 text-[10px]">
                <span className="text-indigo-200">
                  Slide aktif: <strong className="uppercase">{detectedSectionKey.replace('_', ' ')}</strong>
                </span>
                {editingSectionKey !== detectedSectionKey && (
                  <button
                    type="button"
                    onClick={() => setEditingSectionKey(detectedSectionKey)}
                    className="text-indigo-300 hover:text-white underline"
                  >
                    Pilih
                  </button>
                )}
              </div>
            )}
            <div className="grid grid-cols-3 gap-1">
              {SECTION_LAYOUT_OPTIONS.map((opt) => {
                const hasOv = Boolean(typ.sectionLayouts?.[opt.id]);
                const active = editingSectionKey === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setEditingSectionKey(opt.id)}
                    className={`relative h-7 rounded-md border text-[10px] font-medium transition-colors truncate px-1 ${
                      active
                        ? 'border-indigo-500 bg-indigo-600 text-white'
                        : hasOv
                        ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-100'
                        : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                    }`}
                    title={opt.desc}
                  >
                    {opt.shortLabel}
                    {hasOv && (
                      <span className="absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    )}
                  </button>
                );
              })}
            </div>

            {(() => {
              const curOv: SectionLayoutOverride = typ.sectionLayouts?.[editingSectionKey] || {};
              const hasOverride = Boolean(typ.sectionLayouts?.[editingSectionKey]);
              const patchSection = (patch: Partial<SectionLayoutOverride>) => {
                onUpdateTypography({
                  sectionLayouts: {
                    ...(typ.sectionLayouts || {}),
                    [editingSectionKey]: { ...curOv, ...patch },
                  },
                });
              };
              const clearSection = () => {
                const nextMap = { ...(typ.sectionLayouts || {}) };
                delete nextMap[editingSectionKey];
                onUpdateTypography({
                  sectionLayouts: Object.keys(nextMap).length > 0 ? nextMap : undefined,
                });
              };

              return (
                <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-200">
                      {SECTION_LAYOUT_OPTIONS.find((o) => o.id === editingSectionKey)?.label}
                    </span>
                    {hasOverride && (
                      <button
                        type="button"
                        onClick={clearSection}
                        className="text-[10px] text-rose-300 hover:text-rose-200"
                      >
                        Reset Bagian
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="flex rounded border border-slate-800 bg-slate-900 p-0.5">
                      {(
                        [
                          ['left', AlignLeft],
                          ['center', AlignCenter],
                          ['right', AlignRight],
                        ] as const
                      ).map(([al, Icon]) => (
                        <button
                          key={al}
                          type="button"
                          onClick={() => patchSection({ textAlign: al })}
                          className={`flex-1 h-6 rounded flex items-center justify-center ${
                            (curOv.textAlign ?? typ.textAlign) === al
                              ? 'bg-indigo-600 text-white'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <Icon className="h-3 w-3" />
                        </button>
                      ))}
                    </div>
                    <div className="flex rounded border border-slate-800 bg-slate-900 p-0.5">
                      {(
                        [
                          ['top', 'A'],
                          ['middle', 'T'],
                          ['bottom', 'B'],
                        ] as const
                      ).map(([va, short]) => (
                        <button
                          key={va}
                          type="button"
                          title={va === 'top' ? 'Atas' : va === 'bottom' ? 'Bawah' : 'Tengah'}
                          onClick={() => patchSection({ verticalAlign: va })}
                          className={`flex-1 h-6 rounded text-[10px] font-semibold ${
                            (curOv.verticalAlign ?? typ.verticalAlign) === va
                              ? 'bg-indigo-600 text-white'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {short}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="block space-y-0.5">
                      <span className="text-[10px] text-slate-400">Skala Font (%)</span>
                      <input
                        type="number"
                        min={60}
                        max={150}
                        step={5}
                        value={curOv.fontScalePct ?? 100}
                        onChange={(e) =>
                          patchSection({
                            fontScalePct: Math.min(150, Math.max(60, Number(e.target.value) || 100)),
                          })
                        }
                        className="w-full h-7 rounded border border-slate-700 bg-slate-900 px-2 font-mono text-[11px] tabular-nums text-slate-100"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <span className="text-[10px] text-slate-400">Lebar (%)</span>
                      <input
                        type="number"
                        min={30}
                        max={100}
                        step={2}
                        value={curOv.maxWidthPct ?? typ.maxWidthPct ?? 92}
                        onChange={(e) =>
                          patchSection({
                            maxWidthPct: Math.min(100, Math.max(30, Number(e.target.value) || 92)),
                          })
                        }
                        className="w-full h-7 rounded border border-slate-700 bg-slate-900 px-2 font-mono text-[11px] tabular-nums text-slate-100"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <span className="text-[10px] text-slate-400">
                        {isVip ? 'Geser Y (px)' : 'Geser Y (%)'}
                      </span>
                      <input
                        type="number"
                        min={isVip ? -300 : -30}
                        max={isVip ? 300 : 30}
                        step={isVip ? 10 : 1}
                        value={isVip ? curOv.vipOffsetY ?? typ.vipOffsetY ?? 0 : curOv.offsetY ?? typ.offsetY ?? 0}
                        onChange={(e) => {
                          const v = Number(e.target.value) || 0;
                          patchSection(
                            isVip
                              ? { vipOffsetY: Math.min(300, Math.max(-300, v)) }
                              : { offsetY: Math.min(30, Math.max(-30, v)) }
                          );
                        }}
                        className="w-full h-7 rounded border border-slate-700 bg-slate-900 px-2 font-mono text-[11px] tabular-nums text-slate-100"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <span className="text-[10px] text-slate-400">Jarak Baris (px)</span>
                      <input
                        type="number"
                        min={0}
                        max={60}
                        step={2}
                        value={curOv.lineSpacingPx ?? typ.lineSpacingPx ?? 0}
                        onChange={(e) =>
                          patchSection({
                            lineSpacingPx: Math.min(60, Math.max(0, Number(e.target.value) || 0)),
                          })
                        }
                        className="w-full h-7 rounded border border-slate-700 bg-slate-900 px-2 font-mono text-[11px] tabular-nums text-slate-100"
                      />
                    </label>
                  </div>
                </div>
              );
            })()}

            <label className="block space-y-1 pt-1 border-t border-slate-800/80">
              <span className="text-[10px] text-slate-400">Transisi Saat Pindah Bagian (mis. Bait → Reff)</span>
              <select
                value={typ.sectionTransition || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  onUpdateTypography({
                    sectionTransition:
                      val === 'none' || val === 'fade' || val === 'slide' || val === 'zoom'
                        ? val
                        : undefined,
                  });
                }}
                className="w-full h-7 rounded border border-slate-700 bg-slate-900 px-2 text-[11px] text-slate-100 outline-none focus:border-indigo-500"
              >
                <option value="">Ikuti Animasi Tema</option>
                <option value="fade">Fade Halus (Direkomendasikan)</option>
                <option value="slide">Slide Dinamis</option>
                <option value="zoom">Zoom Fokus</option>
                <option value="none">Tanpa Transisi Khusus</option>
              </select>
            </label>
          </div>
        )}
      </section>

      {/* 2. SMART TYPOGRAPHY (Standard themes only — VIP themes use non-conflicting per-line controls above) */}
      {!isVip && (
      <section>
        <SectionHeader id="typography" title="Smart Typography" />
        {openSections.typography && (
          <div className="px-3.5 pb-3.5 space-y-3">
            {/* Smart Fit Mode */}
            <label className="block space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">Mode Ukuran</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateTypography(
                      typ.lockFontSize
                        ? { lockFontSize: false, autoFitMode: 'fit_stanza', textScalingMode: 'consistent' }
                        : mapSmartTypographyModePatch('fixed', currentFontSize)
                    )
                  }
                  className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                    typ.lockFontSize ? 'text-amber-300' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {typ.lockFontSize ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                  {typ.lockFontSize ? 'Terkunci' : 'Kunci'}
                </button>
              </div>
              <select
                value={smartMode}
                onChange={(e) =>
                  onUpdateTypography(
                    mapSmartTypographyModePatch(e.target.value as SmartTypographyModeId, currentFontSize)
                  )
                }
                className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
              >
                {SMART_TYPOGRAPHY_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
              {(smartMode === 'fit_screen' ||
                smartMode === 'fit_width' ||
                smartMode === 'fit_height' ||
                typ.textScalingMode === 'fill' ||
                Boolean(typ.autoFitFullScreen)) && (
                <p className="text-[10px] text-amber-300/85">
                  Mode Isi Layar aktif — ukuran manual dan kunci font otomatis dilepas agar teks mengisi layar.
                </p>
              )}
            </label>

            {/* Exact Font Size Stepper + Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400">Ukuran Font (px)</span>
                <div className="inline-flex items-center rounded-md border border-slate-700 bg-slate-900 h-7 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExactFontSize(currentFontSize - 4)}
                    className="h-full px-1.5 text-slate-300 hover:bg-slate-800"
                    aria-label="Perkecil font"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <input
                    type="number"
                    min={24}
                    max={400}
                    value={currentFontSize}
                    onChange={(e) => setExactFontSize(Number(e.target.value) || 24)}
                    aria-label="Ukuran font px"
                    className="w-11 h-full bg-transparent text-center font-mono text-xs tabular-nums text-slate-100 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setExactFontSize(currentFontSize + 4)}
                    className="h-full px-1.5 text-slate-300 hover:bg-slate-800"
                    aria-label="Perbesar font"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>
              <input
                type="range"
                min={24}
                max={400}
                value={currentFontSize}
                onChange={(e) => setExactFontSize(Number(e.target.value))}
                className="w-full accent-indigo-500"
              />
            </div>

            {smartMode !== 'manual' && smartMode !== 'fixed' && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">Min (px)</span>
                    <input
                      type="number"
                      min={20}
                      max={Math.min(260, typ.maxFontSize)}
                      value={typ.minFontSize}
                      onChange={(e) => onUpdateTypography({ minFontSize: Number(e.target.value) || 24 })}
                      className="w-full h-7 rounded-md border border-slate-700 bg-slate-900 px-2 font-mono text-xs tabular-nums text-slate-100"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">Max (px)</span>
                    <input
                      type="number"
                      min={40}
                      max={400}
                      value={typ.maxFontSize}
                      onChange={(e) => onUpdateTypography({ maxFontSize: Number(e.target.value) || 96 })}
                      className="w-full h-7 rounded-md border border-slate-700 bg-slate-900 px-2 font-mono text-xs tabular-nums text-slate-100"
                    />
                  </label>
                </div>
                <label className="flex items-center justify-between gap-2 text-[11px] text-slate-300 cursor-pointer">
                  <span>Seragamkan Ukuran 1 Lagu</span>
                  <input
                    type="checkbox"
                    checked={typ.autoFitScope === 'song'}
                    onChange={(e) =>
                      onUpdateTypography({
                        autoFitScope: e.target.checked ? 'song' : 'slide',
                      })
                    }
                    className="h-3.5 w-3.5 accent-indigo-500 rounded"
                  />
                </label>
              </div>
            )}

            {/* Font Picker */}
            <div className="space-y-1.5">
              <span className="text-[11px] text-slate-400 block">Jenis Font</span>
              <button
                type="button"
                onClick={() => setFontPickerOpen((o) => !o)}
                className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2.5 text-left text-xs text-slate-100 flex items-center justify-between hover:border-slate-500"
                style={{ fontFamily: resolveFontStack(typ.fontFamily) }}
              >
                <span className="truncate">{typ.fontFamily}</span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              </button>
              {fontPickerOpen && (
                <div className="rounded-lg border border-slate-700 bg-slate-950 p-2 space-y-2">
                  <div className="relative">
                    <Search className="h-3 w-3 text-slate-500 absolute left-2 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={fontSearch}
                      onChange={(e) => setFontSearch(e.target.value)}
                      placeholder="Cari font..."
                      className="w-full h-7 rounded border border-slate-700 bg-slate-900 pl-7 pr-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div className="max-h-40 overflow-y-auto space-y-1 pr-0.5">
                    {filteredFonts.map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => {
                          onUpdateTypography({ fontFamily: f });
                          setFontPickerOpen(false);
                        }}
                        className={`w-full rounded px-2 py-1 text-left text-xs flex items-center justify-between ${
                          typ.fontFamily === f
                            ? 'bg-indigo-600/25 text-white'
                            : 'text-slate-300 hover:bg-slate-800'
                        }`}
                        style={{ fontFamily: resolveFontStack(f) }}
                      >
                        <span className="truncate">{f}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Ketebalan</span>
                <select
                  value={typ.fontWeight}
                  onChange={(e) => onUpdateTypography({ fontWeight: Number(e.target.value) })}
                  className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100"
                >
                  {[400, 500, 600, 700, 800, 900].map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Kapitalisasi</span>
                <select
                  value={typ.textTransform || (typ.uppercaseLyrics ? 'uppercase' : 'none')}
                  onChange={(e) => {
                    const v = e.target.value as NonNullable<TypographyConfig['textTransform']>;
                    onUpdateTypography({ textTransform: v, uppercaseLyrics: v === 'uppercase' });
                  }}
                  className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100"
                >
                  <option value="none">Normal</option>
                  <option value="uppercase">KAPITAL</option>
                  <option value="capitalize">Title Case</option>
                  <option value="lowercase">kecil</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">Line Height</span>
                  <span className="font-mono tabular-nums text-slate-200">
                    {(typ.lineHeight ?? 1.15).toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.9}
                  max={1.8}
                  step={0.02}
                  value={typ.lineHeight ?? 1.15}
                  onChange={(e) => onUpdateTypography({ lineHeight: Number(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </label>
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">Spasi Huruf</span>
                  <span className="font-mono tabular-nums text-slate-200">
                    {(typ.letterSpacingEm ?? 0).toFixed(2)}em
                  </span>
                </div>
                <input
                  type="range"
                  min={-0.05}
                  max={0.24}
                  step={0.01}
                  value={typ.letterSpacingEm ?? 0}
                  onChange={(e) => onUpdateTypography({ letterSpacingEm: Number(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </label>
            </div>

            {/* Independent Typography Style Presets */}
            <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
              <span className="text-[11px] text-slate-400 block">Gaya Tipografi Cepat</span>
              <div className="grid grid-cols-2 gap-1">
                {TYPOGRAPHY_STYLE_LIBRARY.map((style) => (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => onApplyTypographyStyle(style.id)}
                    className={`rounded border px-2 py-1 text-left text-[11px] truncate transition-colors ${
                      typ.typographyStyleId === style.id
                        ? 'border-indigo-500 bg-indigo-500/20 text-white'
                        : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {style.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
      )}

      {/* 3. TEXT STYLE & EFFECTS */}
      <section>
        <SectionHeader id="style" title="Gaya Teks & Warna" />
        {openSections.style && (
          <div className="px-3.5 pb-3.5 space-y-3">
            <div className="space-y-2">
              <label className="flex items-center justify-between gap-2 text-xs text-slate-300">
                <span>{vipLabels ? vipLabels.primary : 'Warna Teks Utama'}</span>
                <input
                  type="color"
                  value={typ.textColor || '#FFFFFF'}
                  onChange={(e) => onUpdateTypography({ textColor: e.target.value })}
                  className="h-7 w-10 rounded border border-slate-700 bg-transparent cursor-pointer"
                />
              </label>

              {vipLabels && (
                <label className="flex items-center justify-between gap-2 text-xs text-slate-300">
                  <span>{vipLabels.secondary}</span>
                  <input
                    type="color"
                    value={typ.vipSecondaryColor || '#FFFFFF'}
                    onChange={(e) => onUpdateTypography({ vipSecondaryColor: e.target.value })}
                    className="h-7 w-10 rounded border border-slate-700 bg-transparent cursor-pointer"
                  />
                </label>
              )}

              <label className="flex items-center justify-between gap-2 text-xs text-slate-300">
                <span>{vipLabels ? vipLabels.accent : 'Warna Aksen'}</span>
                <input
                  type="color"
                  value={typ.accentColor || '#FACC15'}
                  onChange={(e) => onUpdateTypography({ accentColor: e.target.value })}
                  className="h-7 w-10 rounded border border-slate-700 bg-transparent cursor-pointer"
                />
              </label>

              {vipLabels?.showBand && (
                <label className="flex items-center justify-between gap-2 text-xs text-slate-300">
                  <span>{vipLabels.band}</span>
                  <input
                    type="color"
                    value={typ.vipBandColor || '#C80E0E'}
                    onChange={(e) => onUpdateTypography({ vipBandColor: e.target.value })}
                    className="h-7 w-10 rounded border border-slate-700 bg-transparent cursor-pointer"
                  />
                </label>
              )}

              {!vipLabels && (
                <label className="flex items-center justify-between gap-2 text-xs text-slate-300">
                  <span>Warna Outline</span>
                  <input
                    type="color"
                    value={typ.outlineColor || '#000000'}
                    onChange={(e) => onUpdateTypography({ outlineColor: e.target.value })}
                    className="h-7 w-10 rounded border border-slate-700 bg-transparent cursor-pointer"
                  />
                </label>
              )}
            </div>

            {!isVip && (
              <>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onUpdateTypography({ textShadow: !typ.textShadow })}
                    className={`h-7 rounded-md border text-[11px] font-medium ${
                      typ.textShadow
                        ? 'border-indigo-500 bg-indigo-500/20 text-white'
                        : 'border-slate-700 bg-slate-900 text-slate-400'
                    }`}
                  >
                    Shadow {typ.textShadow ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateTypography({ textOutline: !typ.textOutline })}
                    className={`h-7 rounded-md border text-[11px] font-medium ${
                      typ.textOutline
                        ? 'border-indigo-500 bg-indigo-500/20 text-white'
                        : 'border-slate-700 bg-slate-900 text-slate-400'
                    }`}
                  >
                    Outline {typ.textOutline ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">Opasitas Teks</span>
                      <span className="font-mono tabular-nums text-slate-200">
                        {Math.round((typ.textOpacity ?? 1) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={1}
                      step={0.05}
                      value={typ.textOpacity ?? 1}
                      onChange={(e) => onUpdateTypography({ textOpacity: Number(e.target.value) })}
                      className="w-full accent-indigo-500"
                    />
                  </label>
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">Kotak Latar</span>
                      <span className="font-mono tabular-nums text-slate-200">
                        {Math.round((typ.textBackgroundOpacity ?? 0) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.85}
                      step={0.05}
                      value={typ.textBackgroundOpacity ?? 0}
                      onChange={(e) =>
                        onUpdateTypography({ textBackgroundOpacity: Number(e.target.value) })
                      }
                      className="w-full accent-indigo-500"
                    />
                  </label>
                </div>
              </>
            )}

            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">
                {isVip ? 'Desain Tema VIP' : 'Efek & Gaya Visual Teks'}
              </span>
              <select
                value={typ.textEffect || 'none'}
                onChange={(e) =>
                  onUpdateTypography({ textEffect: e.target.value as TextEffectStyle })
                }
                className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100"
              >
                {TEXT_EFFECT_OPTIONS.map((eff) => (
                  <option key={eff.id} value={eff.id}>
                    {eff.label}
                  </option>
                ))}
              </select>
            </label>

            {!isVip && (
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Komposisi Baris</span>
                <select
                  value={typ.motionLyricStyle || 'standard'}
                  onChange={(e) =>
                    onUpdateTypography({ motionLyricStyle: e.target.value as MotionLyricLayout })
                  }
                  className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100"
                >
                  {MOTION_LYRIC_LAYOUT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        )}
      </section>

      {/* 4. BACKGROUND & MOTION */}
      <section>
        <SectionHeader id="background" title="Latar Belakang & Motion" />
        {openSections.background && (
          <div className="px-3.5 pb-3.5 space-y-3">
            <label className="block space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400">Overlay Gelap Kontras</span>
                <span className="font-mono tabular-nums text-slate-200">
                  {Math.round((typ.backgroundOverlayOpacity ?? 0.35) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={0.85}
                step={0.05}
                value={typ.backgroundOverlayOpacity ?? 0.35}
                onChange={(e) =>
                  onUpdateTypography({ backgroundOverlayOpacity: Number(e.target.value) })
                }
                className="w-full accent-indigo-500"
              />
            </label>

            {(theme.backgroundType === 'image' || theme.backgroundType === 'video') && (
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Posisi Gambar</span>
                  <select
                    value={typ.backgroundPosition || theme.backgroundPosition || 'center center'}
                    onChange={(e) => {
                      onUpdateTheme({ backgroundPosition: e.target.value }, false);
                      onUpdateTypography({ backgroundPosition: e.target.value });
                    }}
                    className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100"
                  >
                    {BG_POSITIONS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Ukuran Latar</span>
                  <select
                    value={typ.backgroundSize || theme.backgroundSize || 'cover'}
                    onChange={(e) => {
                      const val = e.target.value as 'cover' | 'contain' | 'auto';
                      onUpdateTheme({ backgroundSize: val }, false);
                      onUpdateTypography({ backgroundSize: val });
                    }}
                    className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100"
                  >
                    <option value="cover">Penuh (Cover)</option>
                    <option value="contain">Pas (Contain)</option>
                    <option value="auto">Asli (Auto)</option>
                  </select>
                </label>
              </div>
            )}

            {theme.backgroundType === 'motion' && isMotionEngine2Preset(theme.motionPreset) && (
              <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-300">Motion Engine 2.0</span>
                  <button
                    type="button"
                    onClick={onResetMotionConfig}
                    className="text-[11px] text-indigo-300 hover:text-white inline-flex items-center gap-1"
                  >
                    <RotateCcw className="h-3 w-3" /> Reset
                  </button>
                </div>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Kecepatan</span>
                    <span className="font-mono tabular-nums text-slate-200">
                      {motionConfig.speed.toFixed(1)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={2.5}
                    step={0.1}
                    value={motionConfig.speed}
                    onChange={(e) => onUpdateMotionConfig({ speed: Number(e.target.value) })}
                    className="w-full accent-indigo-500"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Intensitas</span>
                    <span className="font-mono tabular-nums text-slate-200">
                      {motionConfig.intensity.toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={2.0}
                    step={0.1}
                    value={motionConfig.intensity}
                    onChange={(e) => onUpdateMotionConfig({ intensity: Number(e.target.value) })}
                    className="w-full accent-indigo-500"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">Kecerahan</span>
                    <span className="font-mono tabular-nums text-slate-200">
                      {Math.round(motionConfig.brightness * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.3}
                    max={1.6}
                    step={0.05}
                    value={motionConfig.brightness}
                    onChange={(e) => onUpdateMotionConfig({ brightness: Number(e.target.value) })}
                    className="w-full accent-indigo-500"
                  />
                </label>

                <div className="grid grid-cols-3 gap-1.5">
                  <label className="text-[10px] text-slate-400 space-y-1">
                    <span>Utama</span>
                    <input
                      type="color"
                      value={motionConfig.primaryColor}
                      onChange={(e) => onUpdateMotionConfig({ primaryColor: e.target.value })}
                      className="w-full h-7 rounded border border-slate-700 bg-transparent cursor-pointer"
                    />
                  </label>
                  <label className="text-[10px] text-slate-400 space-y-1">
                    <span>Sekunder</span>
                    <input
                      type="color"
                      value={motionConfig.secondaryColor}
                      onChange={(e) => onUpdateMotionConfig({ secondaryColor: e.target.value })}
                      className="w-full h-7 rounded border border-slate-700 bg-transparent cursor-pointer"
                    />
                  </label>
                  <label className="text-[10px] text-slate-400 space-y-1">
                    <span>Aksen</span>
                    <input
                      type="color"
                      value={motionConfig.accentColor}
                      onChange={(e) => onUpdateMotionConfig({ accentColor: e.target.value })}
                      className="w-full h-7 rounded border border-slate-700 bg-transparent cursor-pointer"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">Arah</span>
                    <select
                      value={motionConfig.direction}
                      onChange={(e) =>
                        onUpdateMotionConfig({ direction: e.target.value as MotionDirection })
                      }
                      className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100"
                    >
                      {MOTION_DIRECTIONS.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">Kualitas</span>
                    <select
                      value={motionConfig.quality}
                      onChange={(e) =>
                        onUpdateMotionConfig({ quality: e.target.value as MotionQuality })
                      }
                      className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100"
                    >
                      <option value="high">High (60 FPS)</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low (Hemat GPU)</option>
                    </select>
                  </label>
                </div>

                {motionConfig.baseMediaType && motionConfig.baseMediaType !== 'none' && (
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">Gaya Gerak Media</span>
                    <select
                      value={motionConfig.imageMotionStyle || 'ken_burns'}
                      onChange={(e) =>
                        onUpdateMotionConfig({
                          imageMotionStyle: e.target.value as MotionEngineConfig['imageMotionStyle'],
                        })
                      }
                      className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100"
                    >
                      {IMAGE_MOTION_STYLE_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 5. ANIMATION & TRANSITION */}
      <section>
        <SectionHeader id="animation" title="Animasi & Transisi" />
        {openSections.animation && (
          <div className="px-3.5 pb-3.5 space-y-3">
            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">Animasi Masuk</span>
              <select
                value={typ.textAnimation || 'none'}
                onChange={(e) => {
                  onUpdateTypography({ textAnimation: e.target.value as TextEntranceAnimation });
                  onReplayAnimation();
                }}
                className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100"
              >
                <optgroup label="Animasi Modern 2.0">
                  {TEXT_ANIMATION_2_OPTIONS.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Animasi Klasik">
                  {LEGACY_ANIMATIONS.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Animasi Keluar</span>
                <select
                  value={typ.textExitAnimation || 'fade_out'}
                  onChange={(e) =>
                    onUpdateTypography({ textExitAnimation: e.target.value as TextExitAnimation })
                  }
                  className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100"
                >
                  {TEXT_EXIT_ANIMATION_OPTIONS.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Easing</span>
                <select
                  value={typ.textAnimationEasing || 'ease_out'}
                  onChange={(e) =>
                    onUpdateTypography({ textAnimationEasing: e.target.value as TextAnimationEasing })
                  }
                  className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100"
                >
                  {EASING_OPTIONS.map((es) => (
                    <option key={es.id} value={es.id}>
                      {es.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">Durasi</span>
                  <span className="font-mono tabular-nums text-slate-200">
                    {typ.textAnimationSpeedMs ?? 560}ms
                  </span>
                </div>
                <input
                  type="range"
                  min={180}
                  max={1600}
                  step={20}
                  value={typ.textAnimationSpeedMs ?? 560}
                  onChange={(e) =>
                    onUpdateTypography({ textAnimationSpeedMs: Number(e.target.value) })
                  }
                  className="w-full accent-indigo-500"
                />
              </label>
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">Transisi Slide</span>
                </div>
                <select
                  value={typ.transition}
                  onChange={(e) =>
                    onUpdateTypography({ transition: e.target.value as SlideTransition })
                  }
                  className="w-full h-7 rounded-md border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100"
                >
                  <option value="none">None</option>
                  <option value="fade">Fade</option>
                  <option value="slide">Slide</option>
                  <option value="zoom">Zoom</option>
                </select>
              </label>
            </div>
            <label className="block space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400">Durasi Transisi Slide &amp; Antar-Bagian</span>
                <span className="font-mono tabular-nums text-slate-200">
                  {typ.transitionDurationMs ?? 320}ms
                </span>
              </div>
              <input
                type="range"
                min={120}
                max={1200}
                step={20}
                value={typ.transitionDurationMs ?? 320}
                onChange={(e) =>
                  onUpdateTypography({ transitionDurationMs: Number(e.target.value) })
                }
                className="w-full accent-indigo-500"
              />
            </label>
          </div>
        )}
      </section>

      {/* 6. ADVANCED PROPERTIES (Every remaining + unknown legacy property preserved!) */}
      <section>
        <SectionHeader id="advanced" title="Advanced Properties" />
        {openSections.advanced && (
          <div className="px-3.5 pb-4 space-y-3">
            {!isVip && (
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Auto Fit Scope</span>
                  <select
                    value={typ.autoFitScope || 'stanza'}
                    onChange={(e) =>
                      onUpdateTypography({
                        autoFitScope: e.target.value as NonNullable<TypographyConfig['autoFitScope']>,
                      })
                    }
                    className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100"
                  >
                    <option value="stanza">Per Bait</option>
                    <option value="song">Seluruh Lagu</option>
                    <option value="slide">Per Slide</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Teks Panjang</span>
                  <select
                    value={typ.longTextPolicy}
                    onChange={(e) =>
                      onUpdateTypography({ longTextPolicy: e.target.value as LongTextPolicy })
                    }
                    className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100"
                  >
                    <option value="shrink_then_split">Shrink &amp; Split</option>
                    <option value="auto_split">Auto Split</option>
                    <option value="wrap_two_lines">Wrap 2 Baris</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Jarak Baris (px)</span>
                  <input
                    type="number"
                    min={0}
                    max={64}
                    value={typ.lineSpacingPx ?? 0}
                    onChange={(e) =>
                      onUpdateTypography({ lineSpacingPx: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 font-mono text-xs tabular-nums text-slate-100"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Maks Baris</span>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={typ.maxLines ?? 4}
                    onChange={(e) =>
                      onUpdateTypography({
                        maxLines: Math.min(8, Math.max(1, Number(e.target.value) || 4)),
                      })
                    }
                    className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 font-mono text-xs tabular-nums text-slate-100"
                  />
                </label>
              </div>
            )}

            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">Mode Performa Render</span>
              <select
                value={typ.performanceMode || 'auto'}
                onChange={(e) =>
                  onUpdateTypography({
                    performanceMode: e.target.value as NonNullable<TypographyConfig['performanceMode']>,
                  })
                }
                className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2 text-xs text-slate-100"
              >
                <option value="auto">Otomatis</option>
                <option value="high">Maksimal (60 FPS)</option>
                <option value="low">Laptop Ringan (30 FPS)</option>
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Delay Animasi (ms)</span>
                <input
                  type="number"
                  min={0}
                  max={1200}
                  value={typ.textAnimationDelayMs ?? 0}
                  onChange={(e) =>
                    onUpdateTypography({ textAnimationDelayMs: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full h-7 rounded-md border border-slate-700 bg-slate-900 px-2 font-mono text-xs tabular-nums text-slate-100"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Stagger (ms)</span>
                <input
                  type="number"
                  min={12}
                  max={220}
                  value={typ.textAnimationStaggerMs ?? 55}
                  onChange={(e) =>
                    onUpdateTypography({ textAnimationStaggerMs: Number(e.target.value) || 55 })
                  }
                  className="w-full h-7 rounded-md border border-slate-700 bg-slate-900 px-2 font-mono text-xs tabular-nums text-slate-100"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Jarak Gerak (px)</span>
                <input
                  type="number"
                  min={8}
                  max={140}
                  value={typ.textAnimationDistancePx ?? 36}
                  onChange={(e) =>
                    onUpdateTypography({ textAnimationDistancePx: Number(e.target.value) || 36 })
                  }
                  className="w-full h-7 rounded-md border border-slate-700 bg-slate-900 px-2 font-mono text-xs tabular-nums text-slate-100"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Blur Reveal (px)</span>
                <input
                  type="number"
                  min={0}
                  max={24}
                  value={typ.textAnimationBlurPx ?? 8}
                  onChange={(e) =>
                    onUpdateTypography({ textAnimationBlurPx: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full h-7 rounded-md border border-slate-700 bg-slate-900 px-2 font-mono text-xs tabular-nums text-slate-100"
                />
              </label>
            </div>

            <div className="pt-2 border-t border-slate-800 space-y-1 text-[11px] text-slate-400">
              <div className="flex justify-between gap-2">
                <span>Theme ID</span>
                <span className="font-mono text-slate-300 truncate max-w-[160px]">{theme.id}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Layout Preset</span>
                <span className="font-mono text-slate-300">{typ.layoutPresetId || 'default'}</span>
              </div>
            </div>

            {/* Unknown / Legacy Custom Properties Editor */}
            {(Object.keys(unknownThemeProps).length > 0 || Object.keys(unknownTypProps).length > 0) && (
              <div className="pt-2 border-t border-slate-800 space-y-2">
                <p className="text-[11px] font-medium text-amber-300">
                  Properti Tambahan / Legacy (Dipertahankan Otomatis)
                </p>
                {Object.entries(unknownThemeProps).map(([k, v]) => (
                  <label key={`t-${k}`} className="block space-y-1">
                    <span className="text-[10px] font-mono text-slate-400">{k}</span>
                    <input
                      type="text"
                      value={typeof v === 'object' ? JSON.stringify(v) : String(v ?? '')}
                      onChange={(e) => onUpdateUnknownThemeKey(k, e.target.value)}
                      className="w-full h-7 rounded border border-slate-700 bg-slate-950 px-2 font-mono text-[11px] text-slate-200"
                    />
                  </label>
                ))}
                {Object.entries(unknownTypProps).map(([k, v]) => (
                  <label key={`typ-${k}`} className="block space-y-1">
                    <span className="text-[10px] font-mono text-slate-400">typography.{k}</span>
                    <input
                      type="text"
                      value={typeof v === 'object' ? JSON.stringify(v) : String(v ?? '')}
                      onChange={(e) => onUpdateUnknownTypographyKey(k, e.target.value)}
                      className="w-full h-7 rounded border border-slate-700 bg-slate-950 px-2 font-mono text-[11px] text-slate-200"
                    />
                  </label>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </aside>
  );
}
