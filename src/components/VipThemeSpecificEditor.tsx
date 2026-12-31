import React from 'react';
import { RotateCcw, Sparkles, SplitSquareHorizontal, Type as TypeIcon } from 'lucide-react';
import type { TypographyConfig, VipPhraseSplitMode, VipThemeCustomConfig } from '@/src/types';
import { WORSHIP_FONT_OPTIONS } from '@/src/utils/worshipThemes';
import {
  getResolvedVipCustom,
  getVipStudioMeta,
  type VipPosterEffectId,
} from '@/src/utils/vipPosterEngine';

interface VipThemeSpecificEditorProps {
  effect: VipPosterEffectId;
  typography: TypographyConfig;
  onChangeTypography: (patch: Partial<TypographyConfig>) => void;
  onReplayAnimation?: () => void;
}

const WEIGHT_OPTIONS = [
  { value: 500, label: 'Medium (500)' },
  { value: 600, label: 'SemiBold (600)' },
  { value: 700, label: 'Bold (700)' },
  { value: 800, label: 'ExtraBold (800)' },
  { value: 900, label: 'Black (900)' },
];

const SPLIT_MODES: Array<{ id: VipPhraseSplitMode; label: string }> = [
  { id: 'auto', label: 'Otomatis Tema' },
  { id: 'one_word_hero', label: '1 Kata Inti' },
  { id: 'two_word_hero', label: '2 Kata Inti' },
  { id: 'balanced', label: 'Seimbang' },
];

function SliderRow({
  label,
  valueLabel,
  min,
  max,
  step = 1,
  value,
  onChange,
}: {
  label: string;
  valueLabel: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (val: number) => void;
}) {
  return (
    <label className="block space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-violet-200/85 font-medium">{label}</span>
        <span className="font-mono tabular-nums text-amber-200">{valueLabel}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-amber-400 cursor-pointer"
      />
    </label>
  );
}

export const VipThemeSpecificEditor: React.FC<VipThemeSpecificEditorProps> = ({
  effect,
  typography,
  onChangeTypography,
  onReplayAnimation,
}) => {
  const meta = getVipStudioMeta(effect);
  const vc = getResolvedVipCustom(effect, typography);

  const updateCustom = (patch: Partial<VipThemeCustomConfig>) => {
    const nextCustom: VipThemeCustomConfig = {
      ...vc,
      ...patch,
    };
    const topPatch: Partial<TypographyConfig> = {
      vipCustom: nextCustom,
      displayMode: 'single_line',
      textGlow: false,
      textGlowIntensity: 0,
    };
    if (patch.heroFontFamily) {
      topPatch.fontFamily = patch.heroFontFamily;
    }
    if (typeof patch.heroFontWeight === 'number') {
      topPatch.fontWeight = patch.heroFontWeight;
    }
    if (typeof patch.heroUppercase === 'boolean') {
      topPatch.uppercaseLyrics = patch.heroUppercase;
      topPatch.textTransform = patch.heroUppercase ? 'uppercase' : 'none';
    }
    onChangeTypography(topPatch);
  };

  const handleResetStudio = () => {
    const d = meta.defaults;
    onChangeTypography({
      fontFamily: d.heroFontFamily,
      fontWeight: d.heroFontWeight,
      uppercaseLyrics: d.heroUppercase,
      textTransform: d.heroUppercase ? 'uppercase' : 'none',
      vipCustom: { ...d },
      displayMode: 'single_line',
      textGlow: false,
      textGlowIntensity: 0,
    });
    onReplayAnimation?.();
  };

  const renderSpecificControls = () => {
    switch (effect) {
      case 'ribbon_brush_banner':
        return (
          <div className="space-y-3">
            <SliderRow
              label="Lebar Sapuan Kuas"
              valueLabel={`${Math.round(vc.brushSpread * 100)}%`}
              min={70}
              max={145}
              value={Math.round(vc.brushSpread * 100)}
              onChange={(v) => updateCustom({ brushSpread: v / 100 })}
            />
            <SliderRow
              label="Kemiringan Pita Kuas"
              valueLabel={`${vc.tiltDeg}°`}
              min={-10}
              max={10}
              value={vc.tiltDeg}
              onChange={(v) => updateCustom({ tiltDeg: v })}
            />
            <SliderRow
              label="Spasi Sub-Judul Atas"
              valueLabel={`${vc.subTrackingEm.toFixed(2)}em`}
              min={0}
              max={55}
              value={Math.round(vc.subTrackingEm * 100)}
              onChange={(v) => updateCustom({ subTrackingEm: v / 100 })}
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => updateCustom({ showPrimaryDecor: !vc.showPrimaryDecor })}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                  vc.showPrimaryDecor
                    ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                Pita Kuas: {vc.showPrimaryDecor ? 'Aktif' : 'Mati'}
              </button>
              <button
                type="button"
                onClick={() => updateCustom({ showSecondaryDecor: !vc.showSecondaryDecor })}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                  vc.showSecondaryDecor
                    ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                Sub-Baris Atas: {vc.showSecondaryDecor ? 'Aktif' : 'Mati'}
              </button>
            </div>
          </div>
        );

      case 'swiss_diagonal_slanted':
        return (
          <div className="space-y-3">
            <SliderRow
              label="Sudut Miring Diagonal (Skew)"
              valueLabel={`${vc.skewDeg}°`}
              min={-18}
              max={8}
              value={vc.skewDeg}
              onChange={(v) => updateCustom({ skewDeg: v })}
            />
            <SliderRow
              label="Panjang Garis Aksen"
              valueLabel={`${Math.round(vc.ornamentScale * 100)}%`}
              min={60}
              max={150}
              value={Math.round(vc.ornamentScale * 100)}
              onChange={(v) => updateCustom({ ornamentScale: v / 100 })}
            />
            <label className="flex items-center justify-between text-[11px] rounded-lg border border-white/10 bg-black/25 px-3 py-2">
              <span className="text-violet-200">Warna Aksen Kedua</span>
              <input
                type="color"
                value={vc.secondaryColor}
                onChange={(e) => updateCustom({ secondaryColor: e.target.value })}
                className="h-5 w-8 cursor-pointer bg-transparent border-0"
              />
            </label>
          </div>
        );

      case 'cathedral_didone_crest':
        return (
          <div className="space-y-3">
            <SliderRow
              label="Skala Ornamen Berlian & Pilar"
              valueLabel={`${Math.round(vc.ornamentScale * 100)}%`}
              min={65}
              max={150}
              value={Math.round(vc.ornamentScale * 100)}
              onChange={(v) => updateCustom({ ornamentScale: v / 100 })}
            />
            <SliderRow
              label="Ketebalan Pilar Samping"
              valueLabel={`${Math.round(vc.strokeScale * 100)}%`}
              min={60}
              max={180}
              value={Math.round(vc.strokeScale * 100)}
              onChange={(v) => updateCustom({ strokeScale: v / 100 })}
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => updateCustom({ showPrimaryDecor: !vc.showPrimaryDecor })}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                  vc.showPrimaryDecor
                    ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                Pilar Katedral: {vc.showPrimaryDecor ? 'Aktif' : 'Mati'}
              </button>
              <button
                type="button"
                onClick={() => updateCustom({ showSecondaryDecor: !vc.showSecondaryDecor })}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                  vc.showSecondaryDecor
                    ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                Penutup Bawah: {vc.showSecondaryDecor ? 'Aktif' : 'Mati'}
              </button>
            </div>
          </div>
        );

      case 'concert_3d_extrude':
        return (
          <div className="space-y-3">
            <SliderRow
              label="Kedalaman Balok 3D"
              valueLabel={`${vc.extrudeDepth} lapis`}
              min={2}
              max={16}
              value={vc.extrudeDepth}
              onChange={(v) => updateCustom({ extrudeDepth: v })}
            />
            <div className="space-y-1">
              <span className="block text-[11px] text-violet-200/85 font-medium">Arah Bayangan 3D</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'down_left', label: 'Bawah Kiri' },
                    { id: 'down', label: 'Lurus Bawah' },
                    { id: 'down_right', label: 'Bawah Kanan' },
                  ] as const
                ).map((dir) => (
                  <button
                    key={dir.id}
                    type="button"
                    onClick={() => updateCustom({ extrudeDirection: dir.id })}
                    className={`rounded-lg border py-1 text-[11px] font-semibold ${
                      vc.extrudeDirection === dir.id
                        ? 'border-amber-400 bg-amber-500/25 text-white'
                        : 'border-white/10 bg-black/25 text-slate-300'
                    }`}
                  >
                    {dir.label}
                  </button>
                ))}
              </div>
            </div>
            <SliderRow
              label="Kemiringan Konser"
              valueLabel={`${vc.tiltDeg}°`}
              min={-8}
              max={8}
              value={vc.tiltDeg}
              onChange={(v) => updateCustom({ tiltDeg: v })}
            />
          </div>
        );

      case 'minimalis_elegan_horizon':
        return (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => updateCustom({ showCornerBracket: !vc.showCornerBracket })}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                  vc.showCornerBracket
                    ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                Siku L Viewfinder: {vc.showCornerBracket ? 'Aktif' : 'Mati'}
              </button>
              <button
                type="button"
                onClick={() => updateCustom({ showPrimaryDecor: !vc.showPrimaryDecor })}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                  vc.showPrimaryDecor
                    ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                Garis Horizon: {vc.showPrimaryDecor ? 'Aktif' : 'Mati'}
              </button>
            </div>
            <SliderRow
              label="Sudut Miring Editorial"
              valueLabel={`${vc.skewDeg}°`}
              min={-12}
              max={12}
              value={vc.skewDeg}
              onChange={(v) => updateCustom({ skewDeg: v })}
            />
            <SliderRow
              label="Ketebalan Garis & Siku"
              valueLabel={`${Math.round(vc.strokeScale * 100)}%`}
              min={60}
              max={180}
              value={Math.round(vc.strokeScale * 100)}
              onChange={(v) => updateCustom({ strokeScale: v / 100 })}
            />
          </div>
        );

      case 'geometric_slash_slanted':
        return (
          <div className="space-y-3">
            <SliderRow
              label="Kemiringan Slash (Skew)"
              valueLabel={`${vc.skewDeg}°`}
              min={-18}
              max={6}
              value={vc.skewDeg}
              onChange={(v) => updateCustom({ skewDeg: v })}
            />
            <SliderRow
              label="Ukuran Simbol // Ganda"
              valueLabel={`${Math.round(vc.ornamentScale * 100)}%`}
              min={65}
              max={160}
              value={Math.round(vc.ornamentScale * 100)}
              onChange={(v) => updateCustom({ ornamentScale: v / 100 })}
            />
            <label className="flex items-center justify-between text-[11px] rounded-lg border border-white/10 bg-black/25 px-3 py-2">
              <span className="text-violet-200">Warna Garis Slash Kedua</span>
              <input
                type="color"
                value={vc.secondaryColor}
                onChange={(e) => updateCustom({ secondaryColor: e.target.value })}
                className="h-5 w-8 cursor-pointer bg-transparent border-0"
              />
            </label>
          </div>
        );

      case 'script_frame_gold':
        return (
          <div className="space-y-3">
            <SliderRow
              label="Lengkungan Sudut Bingkai Emas"
              valueLabel={`${vc.frameRadiusPx}px`}
              min={0}
              max={36}
              value={vc.frameRadiusPx}
              onChange={(v) => updateCustom({ frameRadiusPx: v })}
            />
            <SliderRow
              label="Ketebalan Bingkai Emas"
              valueLabel={`${Math.round(vc.strokeScale * 100)}%`}
              min={60}
              max={190}
              value={Math.round(vc.strokeScale * 100)}
              onChange={(v) => updateCustom({ strokeScale: v / 100 })}
            />
            <button
              type="button"
              onClick={() => updateCustom({ showPrimaryDecor: !vc.showPrimaryDecor })}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                vc.showPrimaryDecor
                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                  : 'border-white/15 bg-white/5 text-slate-300'
              }`}
            >
              Bingkai Garis Emas: {vc.showPrimaryDecor ? 'Aktif' : 'Mati'}
            </button>
          </div>
        );

      case 'bold_impact_split_band':
        return (
          <div className="space-y-3">
            <SliderRow
              label="Panjang Garis Kecepatan"
              valueLabel={`${Math.round(vc.brushSpread * 100)}%`}
              min={60}
              max={160}
              value={Math.round(vc.brushSpread * 100)}
              onChange={(v) => updateCustom({ brushSpread: v / 100 })}
            />
            <SliderRow
              label="Ketebalan Garis Kecepatan"
              valueLabel={`${Math.round(vc.strokeScale * 100)}%`}
              min={60}
              max={180}
              value={Math.round(vc.strokeScale * 100)}
              onChange={(v) => updateCustom({ strokeScale: v / 100 })}
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => updateCustom({ showPrimaryDecor: !vc.showPrimaryDecor })}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                  vc.showPrimaryDecor
                    ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                Garis Samping: {vc.showPrimaryDecor ? 'Aktif' : 'Mati'}
              </button>
              <button
                type="button"
                onClick={() => updateCustom({ showSecondaryDecor: !vc.showSecondaryDecor })}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                  vc.showSecondaryDecor
                    ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                Pita Blok Emas: {vc.showSecondaryDecor ? 'Aktif' : 'Mati'}
              </button>
            </div>
          </div>
        );

      case 'classic_serif_cross':
        return (
          <div className="space-y-3">
            <div className="space-y-1">
              <span className="block text-[11px] text-violet-200/85 font-medium">Ikon Pemisah Liturgi</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'cross', label: 'Salib Klasik' },
                    { id: 'diamond', label: 'Berlian' },
                    { id: 'none', label: 'Tanpa Ikon' },
                  ] as const
                ).map((ic) => (
                  <button
                    key={ic.id}
                    type="button"
                    onClick={() => updateCustom({ dividerIcon: ic.id })}
                    className={`rounded-lg border py-1 text-[11px] font-semibold ${
                      vc.dividerIcon === ic.id
                        ? 'border-amber-400 bg-amber-500/25 text-white'
                        : 'border-white/10 bg-black/25 text-slate-300'
                    }`}
                  >
                    {ic.label}
                  </button>
                ))}
              </div>
            </div>
            <SliderRow
              label="Ukuran Salib & Sayap Garis"
              valueLabel={`${Math.round(vc.ornamentScale * 100)}%`}
              min={65}
              max={150}
              value={Math.round(vc.ornamentScale * 100)}
              onChange={(v) => updateCustom({ ornamentScale: v / 100 })}
            />
          </div>
        );

      case 'orbit_swoosh_clean':
        return (
          <div className="space-y-3">
            <SliderRow
              label="Putaran Elips Orbit"
              valueLabel={`${vc.orbitRotateDeg}°`}
              min={-25}
              max={25}
              value={vc.orbitRotateDeg}
              onChange={(v) => updateCustom({ orbitRotateDeg: v })}
            />
            <SliderRow
              label="Diameter Cincin Orbit"
              valueLabel={`${Math.round(vc.ornamentScale * 100)}%`}
              min={70}
              max={145}
              value={Math.round(vc.ornamentScale * 100)}
              onChange={(v) => updateCustom({ ornamentScale: v / 100 })}
            />
            <label className="flex items-center justify-between text-[11px] rounded-lg border border-white/10 bg-black/25 px-3 py-2">
              <span className="text-violet-200">Warna Bintang Satelit</span>
              <input
                type="color"
                value={vc.secondaryColor}
                onChange={(e) => updateCustom({ secondaryColor: e.target.value })}
                className="h-5 w-8 cursor-pointer bg-transparent border-0"
              />
            </label>
          </div>
        );

      case 'worship_crown_banner':
        return (
          <div className="space-y-3">
            <div className="space-y-1">
              <span className="block text-[11px] text-violet-200/85 font-medium">Posisi Mahkota Raja</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'left', label: 'Samping Kiri' },
                    { id: 'center', label: 'Atas Tengah' },
                    { id: 'right', label: 'Samping Kanan' },
                  ] as const
                ).map((pos) => (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => updateCustom({ crownPosition: pos.id })}
                    className={`rounded-lg border py-1 text-[11px] font-semibold ${
                      vc.crownPosition === pos.id
                        ? 'border-amber-400 bg-amber-500/25 text-white'
                        : 'border-white/10 bg-black/25 text-slate-300'
                    }`}
                  >
                    {pos.label}
                  </button>
                ))}
              </div>
            </div>
            <SliderRow
              label="Ukuran Ikon Mahkota"
              valueLabel={`${Math.round(vc.ornamentScale * 100)}%`}
              min={65}
              max={155}
              value={Math.round(vc.ornamentScale * 100)}
              onChange={(v) => updateCustom({ ornamentScale: v / 100 })}
            />
          </div>
        );

      case 'circle_crest_modern':
        return (
          <div className="space-y-3">
            <SliderRow
              label="Diameter Lencana Cincin"
              valueLabel={`${Math.round(vc.ornamentScale * 100)}%`}
              min={75}
              max={140}
              value={Math.round(vc.ornamentScale * 100)}
              onChange={(v) => updateCustom({ ornamentScale: v / 100 })}
            />
            <SliderRow
              label="Ketebalan Cincin Halo"
              valueLabel={`${Math.round(vc.strokeScale * 100)}%`}
              min={60}
              max={180}
              value={Math.round(vc.strokeScale * 100)}
              onChange={(v) => updateCustom({ strokeScale: v / 100 })}
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => updateCustom({ showPrimaryDecor: !vc.showPrimaryDecor })}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                  vc.showPrimaryDecor
                    ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                Cincin Utama & Salib: {vc.showPrimaryDecor ? 'Aktif' : 'Mati'}
              </button>
              <button
                type="button"
                onClick={() => updateCustom({ showSecondaryDecor: !vc.showSecondaryDecor })}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                  vc.showSecondaryDecor
                    ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                Cincin Luar Ganda: {vc.showSecondaryDecor ? 'Aktif' : 'Mati'}
              </button>
            </div>
          </div>
        );

      case 'elegant_script_diamond':
        return (
          <div className="space-y-3">
            <SliderRow
              label="Ukuran Berlian & Sayap"
              valueLabel={`${Math.round(vc.ornamentScale * 100)}%`}
              min={65}
              max={155}
              value={Math.round(vc.ornamentScale * 100)}
              onChange={(v) => updateCustom({ ornamentScale: v / 100 })}
            />
            <SliderRow
              label="Spasi Huruf Pengantar"
              valueLabel={`${vc.subTrackingEm.toFixed(2)}em`}
              min={5}
              max={60}
              value={Math.round(vc.subTrackingEm * 100)}
              onChange={(v) => updateCustom({ subTrackingEm: v / 100 })}
            />
            <button
              type="button"
              onClick={() => updateCustom({ showPrimaryDecor: !vc.showPrimaryDecor })}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                vc.showPrimaryDecor
                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                  : 'border-white/15 bg-white/5 text-slate-300'
              }`}
            >
              Ornamen Berlian Kiri-Kanan: {vc.showPrimaryDecor ? 'Aktif' : 'Mati'}
            </button>
          </div>
        );

      case 'grunge_brush_double':
        return (
          <div className="space-y-3">
            <label className="flex items-center justify-between text-[11px] rounded-lg border border-white/10 bg-black/25 px-3 py-2">
              <span className="text-violet-200">Warna Pita Kuas Atas</span>
              <input
                type="color"
                value={vc.secondaryColor}
                onChange={(e) => updateCustom({ secondaryColor: e.target.value })}
                className="h-5 w-8 cursor-pointer bg-transparent border-0"
              />
            </label>
            <SliderRow
              label="Lebar Pita Kuas"
              valueLabel={`${Math.round(vc.brushSpread * 100)}%`}
              min={75}
              max={140}
              value={Math.round(vc.brushSpread * 100)}
              onChange={(v) => updateCustom({ brushSpread: v / 100 })}
            />
            <SliderRow
              label="Kemiringan Pita"
              valueLabel={`${vc.tiltDeg}°`}
              min={-10}
              max={10}
              value={vc.tiltDeg}
              onChange={(v) => updateCustom({ tiltDeg: v })}
            />
          </div>
        );

      case 'futuristic_clean_horizon':
        return (
          <div className="space-y-3">
            <SliderRow
              label="Kilau Salib Laser"
              valueLabel={`${vc.crossGlowPx}px`}
              min={0}
              max={28}
              value={vc.crossGlowPx}
              onChange={(v) => updateCustom({ crossGlowPx: v })}
            />
            <SliderRow
              label="Bentang Garis Horizon"
              valueLabel={`${Math.round(vc.ornamentScale * 100)}%`}
              min={60}
              max={155}
              value={Math.round(vc.ornamentScale * 100)}
              onChange={(v) => updateCustom({ ornamentScale: v / 100 })}
            />
            <label className="flex items-center justify-between text-[11px] rounded-lg border border-white/10 bg-black/25 px-3 py-2">
              <span className="text-violet-200">Warna Garis Bawah Kedua</span>
              <input
                type="color"
                value={vc.secondaryColor}
                onChange={(e) => updateCustom({ secondaryColor: e.target.value })}
                className="h-5 w-8 cursor-pointer bg-transparent border-0"
              />
            </label>
          </div>
        );

      case 'nature_dual_script':
        return (
          <div className="space-y-3">
            <SliderRow
              label="Skala Huruf Skrip Tengah"
              valueLabel={`${Math.round(vc.subScale * 100)}%`}
              min={65}
              max={145}
              value={Math.round(vc.subScale * 100)}
              onChange={(v) => updateCustom({ subScale: v / 100 })}
            />
            <SliderRow
              label="Skala Kapsul Penutup"
              valueLabel={`${Math.round(vc.footerScale * 100)}%`}
              min={65}
              max={145}
              value={Math.round(vc.footerScale * 100)}
              onChange={(v) => updateCustom({ footerScale: v / 100 })}
            />
            <label className="flex items-center justify-between text-[11px] rounded-lg border border-white/10 bg-black/25 px-3 py-2">
              <span className="text-violet-200">Warna Kapsul Penutup</span>
              <input
                type="color"
                value={vc.secondaryColor}
                onChange={(e) => updateCustom({ secondaryColor: e.target.value })}
                className="h-5 w-8 cursor-pointer bg-transparent border-0"
              />
            </label>
          </div>
        );
    }
  };

  return (
    <div data-vip-studio-panel={effect} className="space-y-4">
      {/* Studio Identity Header */}
      <div className="rounded-xl border border-amber-400/35 bg-gradient-to-br from-amber-500/15 via-[#181038] to-[#120b2c] p-3.5 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-400/20 border border-amber-400/40 px-2 py-0.5 text-[10px] font-bold text-amber-200">
              <Sparkles className="h-3 w-3" /> {meta.shortBadge}
            </span>
            <h3 className="text-sm font-bold text-white mt-1.5">{meta.studioTitle}</h3>
            <p className="text-[11px] text-violet-200/80 mt-0.5">{meta.studioSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={handleResetStudio}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-black/30 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/20 shrink-0"
          >
            <RotateCcw className="h-3 w-3" /> Reset Tema
          </button>
        </div>
        <p className="text-[10px] text-amber-100/80 border-t border-white/10 pt-2">
          {meta.anatomyNote}
        </p>
      </div>

      {/* 3 Theme-Matched Quick Presets */}
      <div className="rounded-xl border border-violet-400/20 bg-[#150d34]/90 p-3 space-y-2">
        <h4 className="text-xs font-bold text-violet-100 flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          Preset Gaya Khusus ({meta.presets.length})
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {meta.presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                const nextCustom: VipThemeCustomConfig = {
                  ...vc,
                  ...preset.patch,
                };
                onChangeTypography({
                  ...(preset.patch.heroFontFamily ? { fontFamily: preset.patch.heroFontFamily } : {}),
                  ...(typeof preset.patch.heroFontWeight === 'number'
                    ? { fontWeight: preset.patch.heroFontWeight }
                    : {}),
                  ...(typeof preset.patch.heroUppercase === 'boolean'
                    ? {
                        uppercaseLyrics: preset.patch.heroUppercase,
                        textTransform: preset.patch.heroUppercase ? 'uppercase' : 'none',
                      }
                    : {}),
                  ...(preset.textColor ? { textColor: preset.textColor } : {}),
                  ...(preset.accentColor ? { accentColor: preset.accentColor } : {}),
                  ...(preset.outlineColor ? { outlineColor: preset.outlineColor } : {}),
                  vipCustom: nextCustom,
                  displayMode: 'single_line',
                  textGlow: false,
                  textGlowIntensity: 0,
                });
                onReplayAnimation?.();
              }}
              className="rounded-lg border border-violet-400/30 bg-black/30 hover:border-amber-400/70 hover:bg-amber-500/15 px-2.5 py-2 text-left transition-colors"
            >
              <span className="block text-[11px] font-bold text-white truncate">{preset.label}</span>
              <span className="block text-[10px] text-violet-300/75 truncate mt-0.5">
                {preset.patch.heroFontFamily || vc.heroFontFamily}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Independent Hero & Sub Font + Sizing Controls */}
      <div className="rounded-xl border border-violet-400/20 bg-[#150d34]/90 p-3.5 space-y-3">
        <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
          <TypeIcon className="h-3.5 w-3.5 text-amber-300" />
          Jenis Font & Ukuran Inti (1 Baris VIP)
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <label className="block space-y-1">
            <span className="block text-[11px] text-violet-200/80 font-medium">Font Kata Utama (Hero)</span>
            <select
              value={vc.heroFontFamily}
              onChange={(e) => updateCustom({ heroFontFamily: e.target.value })}
              className="w-full rounded-lg border border-violet-400/30 bg-[#0d0822] px-2.5 py-1.5 text-xs text-white focus:border-amber-400 focus:outline-none"
            >
              {WORSHIP_FONT_OPTIONS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="block text-[11px] text-violet-200/80 font-medium">Font Pengantar / Sub</span>
            <select
              value={vc.subFontFamily}
              onChange={(e) => updateCustom({ subFontFamily: e.target.value })}
              className="w-full rounded-lg border border-violet-400/30 bg-[#0d0822] px-2.5 py-1.5 text-xs text-white focus:border-amber-400 focus:outline-none"
            >
              {WORSHIP_FONT_OPTIONS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="block text-[11px] text-violet-200/80 font-medium">Ketebalan Hero</span>
            <select
              value={vc.heroFontWeight}
              onChange={(e) => updateCustom({ heroFontWeight: Number(e.target.value) })}
              className="w-full rounded-lg border border-violet-400/30 bg-[#0d0822] px-2.5 py-1.5 text-xs text-white focus:border-amber-400 focus:outline-none"
            >
              {WEIGHT_OPTIONS.map((w) => (
                <option key={w.value} value={w.value}>
                  {w.label}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-end">
            <button
              type="button"
              onClick={() => updateCustom({ heroUppercase: !vc.heroUppercase })}
              className={`w-full rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                vc.heroUppercase
                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                  : 'border-white/15 bg-[#0d0822] text-slate-300'
              }`}
            >
              Huruf Kapital Hero: {vc.heroUppercase ? 'AKTIF' : 'Sesuai Lirik'}
            </button>
          </div>
        </div>

        <SliderRow
          label="Skala Ukuran Hero"
          valueLabel={`${Math.round(vc.heroScale * 100)}%`}
          min={65}
          max={145}
          value={Math.round(vc.heroScale * 100)}
          onChange={(v) => updateCustom({ heroScale: v / 100 })}
        />
        <SliderRow
          label="Skala Ukuran Sub-Baris"
          valueLabel={`${Math.round(vc.subScale * 100)}%`}
          min={65}
          max={145}
          value={Math.round(vc.subScale * 100)}
          onChange={(v) => updateCustom({ subScale: v / 100 })}
        />
        <SliderRow
          label="Jarak Antar Tingkat"
          valueLabel={`${Math.round(vc.lineGapScale * 100)}%`}
          min={50}
          max={180}
          value={Math.round(vc.lineGapScale * 100)}
          onChange={(v) => updateCustom({ lineGapScale: v / 100 })}
        />
      </div>

      {/* 1-Line Phrase Split Controls */}
      <div className="rounded-xl border border-violet-400/20 bg-[#150d34]/90 p-3.5 space-y-2">
        <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
          <SplitSquareHorizontal className="h-3.5 w-3.5 text-amber-300" />
          Pembagian Frasa 1 Baris
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {SPLIT_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => updateCustom({ phraseSplitMode: m.id })}
              className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                vc.phraseSplitMode === m.id
                  ? 'border-amber-400 bg-amber-500/25 text-white'
                  : 'border-white/10 bg-[#0d0822] text-violet-200/80 hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Theme-Specific Structural Ornament Controls */}
      <div className="rounded-xl border border-amber-400/25 bg-[#150d34]/90 p-3.5 space-y-3">
        <h4 className="text-xs font-bold text-amber-200">
          Kontrol Ornamen Khusus — {meta.shortBadge}
        </h4>
        {renderSpecificControls()}
      </div>
    </div>
  );
};
