import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Crown,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileText,
  Film,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Lock,
  Music,
  Palette,
  Plus,
  Scissors,
  Search,
  Shapes,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  Wand2,
  WrapText,
} from 'lucide-react';
import type {
  LyricsDisplayMode,
  MediaItem,
  MotionBackdropPreset,
  MotionEngineConfig,
  ProgressiveLineStyle,
  SlideContent,
  Song,
  SongCueMarkers,
  TypographyConfig,
  WorshipTheme,
} from '@/src/types';
import { SlideCanvas } from '@/src/components/SlideCanvas';
import { SongCueEditorToolbar } from '@/src/components/SongCueEditorToolbar';
import {
  MOTION_ENGINE_PRESETS,
  isMotionEngine2Preset,
} from '@/src/components/MotionCanvasRenderer';
import {
  BUILT_IN_WORSHIP_THEMES,
  MOTION_BACKDROP_PRESETS,
} from '@/src/utils/worshipThemes';
import { isVipFourEffect, isVipFourTheme } from '@/src/utils/vipFourThemes';
import { PROGRESSIVE_STYLE_OPTIONS } from '@/src/utils/typographyLibrary';
import {
  LYRICS_MODE_OPTIONS,
  UNIFIED_LAYOUT_PRESETS,
} from '@/src/utils/unifiedEditorAdapter';
import { EXAMPLE_THEME_LYRICS, deduplicateSongLyrics } from '@/src/utils/dynamicLyrics';
import {
  formatLyricsEnterPerBaris,
  runGeneralLyricsCleanup,
} from '@/src/utils/lyricsTools';
import { api } from '@/src/services/api';
import { ThemeThumbnailPreview } from '@/src/components/ThemeThumbnailPreview';
import {
  THEME_CATEGORY_FILTERS,
  matchesThemeCategoryFilter,
  preloadThemeAssets,
  type ThemeCategoryFilterId,
} from '@/src/utils/themeAssetPreloader';
import type { UnifiedLayerId } from './UnifiedEditorCanvasStage';

export type LeftSidebarTabId = 'content' | 'slides' | 'layout' | 'elements' | 'layers' | 'assets';

const SOLID_SWATCHES = [
  '#090D1F',
  '#140B1A',
  '#071724',
  '#160B09',
  '#0B1A14',
  '#111827',
  '#5B0812',
  '#0B1D4E',
  '#000000',
];

const VIP_IMAGE_PRESETS = [
  { label: 'Golden Sky', url: '/src/assets/images/bg_worship_golden_sky_1795844115592.jpg' },
  { label: 'Light Rays', url: '/src/assets/images/bg_worship_light_rays_1795844114752.jpg' },
  { label: 'Abstract Waves', url: '/src/assets/images/bg_worship_abstract_waves_1795844117461.jpg' },
  { label: 'Ocean Calm', url: '/src/assets/images/bg_worship_ocean_calm_1795844116168.jpg' },
  { label: 'Cross Dusk', url: '/src/assets/images/natal_betlehem_star_1797236499471.jpg' },
];

const LEGACY_MOTION_PRESETS = MOTION_BACKDROP_PRESETS.filter(
  (p) => p.id !== 'none' && !isMotionEngine2Preset(p.id)
);

interface UnifiedEditorLeftSidebarProps {
  activeTab: LeftSidebarTabId;
  onTabChange: (tab: LeftSidebarTabId) => void;
  editorMode: 'theme' | 'song';
  theme: WorshipTheme;
  allThemes: WorshipTheme[];
  songDraft: Song | null;
  sampleLyrics: string;
  onChangeSampleLyrics: (lyrics: string) => void;
  onUpdateSongDraft: (patch: Partial<Song>) => void;
  slides: SlideContent[];
  slideIndex: number;
  onSelectSlide: (idx: number) => void;
  mediaItems: MediaItem[];
  selectedLayers: UnifiedLayerId[];
  lockedLayers: Partial<Record<UnifiedLayerId, boolean>>;
  hiddenLayers: Partial<Record<UnifiedLayerId, boolean>>;
  onSelectLayer: (id: UnifiedLayerId, multi?: boolean) => void;
  onToggleLockLayer: (id: UnifiedLayerId) => void;
  onToggleHideLayer: (id: UnifiedLayerId) => void;
  onUpdateTheme: (patch: Partial<WorshipTheme>, recordHistory?: boolean) => void;
  onUpdateTypography: (patch: Partial<TypographyConfig>, recordHistory?: boolean) => void;
  onSelectMotion2Preset: (presetId: MotionBackdropPreset) => void;
  onApplyLayoutPreset: (presetId: string) => void;
  onSwitchThemeVisual: (t: WorshipTheme, preserveLayout?: boolean) => void;
  onUploadBgFile: (file: File, target: 'background' | 'motion_base' | 'pure_motion') => Promise<void>;
  uploading: boolean;
  onExportJson: () => void;
  onImportJsonFile: (file: File) => void;
  onOpenAiThemeStudio?: () => void;
  onDeleteTheme?: () => void;
  canDeleteTheme: boolean;
  onSmartSplitLyrics?: () => void;
  onNotify: (msg: string) => void;
}

export function UnifiedEditorLeftSidebar({
  activeTab,
  onTabChange,
  editorMode,
  theme,
  allThemes,
  songDraft,
  sampleLyrics,
  onChangeSampleLyrics,
  onUpdateSongDraft,
  slides,
  slideIndex,
  onSelectSlide,
  mediaItems,
  selectedLayers,
  lockedLayers,
  hiddenLayers,
  onSelectLayer,
  onToggleLockLayer,
  onToggleHideLayer,
  onUpdateTheme,
  onUpdateTypography,
  onSelectMotion2Preset,
  onApplyLayoutPreset,
  onSwitchThemeVisual,
  onUploadBgFile,
  uploading,
  onExportJson,
  onImportJsonFile,
  onOpenAiThemeStudio,
  onDeleteTheme,
  canDeleteTheme,
  onSmartSplitLyrics,
  onNotify,
}: UnifiedEditorLeftSidebarProps) {
  const [assetFilter, setAssetFilter] = useState<'themes' | 'motion2' | 'classic' | 'media' | 'color'>('themes');
  const [themeCategory, setThemeCategory] = useState<ThemeCategoryFilterId>('all');
  const [preserveLayoutOnSwitch, setPreserveLayoutOnSwitch] = useState(false);
  const [themeSearch, setThemeSearch] = useState('');
  const [lyricsBusy, setLyricsBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const lyricsTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const bgUploadRef = useRef<HTMLInputElement | null>(null);
  const motionUploadRef = useRef<HTMLInputElement | null>(null);
  const jsonImportRef = useRef<HTMLInputElement | null>(null);

  const typ = theme.typography;
  const isVip = isVipFourEffect(typ.textEffect) || Boolean(theme.isVip);

  const mergedThemeList = useMemo(() => {
    const map = new Map<string, WorshipTheme>();
    for (const t of BUILT_IN_WORSHIP_THEMES) map.set(t.id, t);
    for (const t of allThemes) map.set(t.id, t);
    const list = Array.from(map.values()).filter((t) =>
      matchesThemeCategoryFilter(t, themeCategory)
    );
    const q = themeSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (t) => t.name.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q)
    );
  }, [allThemes, themeCategory, themeSearch]);

  const visualMedia = useMemo(
    () => mediaItems.filter((m) => m.mediaType === 'image' || m.mediaType === 'video'),
    [mediaItems]
  );

  const currentLyrics = editorMode === 'song' && songDraft ? songDraft.rawLyrics || '' : sampleLyrics;
  const setCurrentLyrics = (next: string) => {
    if (editorMode === 'song' && songDraft) {
      onUpdateSongDraft({ rawLyrics: next });
    } else {
      onChangeSampleLyrics(next);
    }
  };

  const handleDedupLyrics = () => {
    if (!currentLyrics.trim()) return;
    const res = deduplicateSongLyrics(currentLyrics);
    setCurrentLyrics(res.cleanedLyrics || currentLyrics);
    const total = res.removedSections + res.removedLines;
    onNotify(total > 0 ? `${total} pengulangan lirik dihapus.` : 'Lirik sudah bersih.');
  };

  const handleCleanAll = () => {
    if (!currentLyrics.trim()) return;
    const res = runGeneralLyricsCleanup(currentLyrics, {
      maxCharsPerLine: 48,
      preserveStanzaBreaks: true,
      stripLabels: true,
      stripChords: true,
    });
    setCurrentLyrics(res.cleanedLyrics || currentLyrics);
    onNotify('Lirik dirapikan & dibersihkan dari chord/label/duplikat.');
  };

  const handlePerLine = async () => {
    if (!currentLyrics.trim()) return;
    setLyricsBusy(true);
    try {
      const res = await api.runAiLyricsAssist({
        mode: 'per_line',
        rawLyrics: currentLyrics,
        options: { maxCharsPerLine: 48, preserveStanzaBreaks: true, stripLabels: true, stripChords: true },
      });
      setCurrentLyrics(
        res.formattedLyrics ||
          formatLyricsEnterPerBaris(currentLyrics, { maxCharsPerLine: 48, preserveStanzaBreaks: true }).cleanedLyrics
      );
      onNotify('Lirik dipecah rapi per baris.');
    } catch {
      const local = formatLyricsEnterPerBaris(currentLyrics, { maxCharsPerLine: 48, preserveStanzaBreaks: true });
      setCurrentLyrics(local.cleanedLyrics || currentLyrics);
      onNotify('Lirik dipecah lokal per baris.');
    } finally {
      setLyricsBusy(false);
    }
  };

  const handleAiFormat = async () => {
    if (!currentLyrics.trim()) return;
    setLyricsBusy(true);
    try {
      const res = await api.runAiLyricsAssist({
        mode: 'format',
        rawLyrics: currentLyrics,
        options: { maxCharsPerLine: 48, preserveStanzaBreaks: true, stripLabels: true, stripChords: true },
      });
      if (res.formattedLyrics) setCurrentLyrics(res.formattedLyrics);
      onNotify(res.offlineFallback ? 'Dirapikan secara lokal.' : 'Lirik dirapikan otomatis.');
    } catch {
      onNotify('Gagal merapikan lirik otomatis.');
    } finally {
      setLyricsBusy(false);
    }
  };

  const navItems: Array<{ id: LeftSidebarTabId; label: string; icon: React.ReactNode }> = [
    { id: 'content', label: 'Konten', icon: <FileText className="h-4 w-4" /> },
    { id: 'slides', label: 'Slide', icon: <LayoutGrid className="h-4 w-4" /> },
    { id: 'layout', label: 'Layout', icon: <Shapes className="h-4 w-4" /> },
    { id: 'elements', label: 'Elemen', icon: <Sparkles className="h-4 w-4" /> },
    { id: 'layers', label: 'Layer', icon: <Layers className="h-4 w-4" /> },
    { id: 'assets', label: 'Aset', icon: <Palette className="h-4 w-4" /> },
  ];

  const layerItems: Array<{ id: UnifiedLayerId; label: string; desc: string }> = isVip
    ? [
        { id: 'vip_line1', label: 'Baris 1 (Utama)', desc: `${Math.round((typ.vipLine1Scale ?? 1) * 100)}% skala` },
        { id: 'vip_line2', label: 'Baris 2 (Sekunder)', desc: `${Math.round((typ.vipLine2Scale ?? 1) * 100)}% skala` },
        { id: 'overlay', label: 'Overlay Gelap', desc: `${Math.round((typ.backgroundOverlayOpacity ?? 0.25) * 100)}%` },
        { id: 'background', label: 'Latar Belakang', desc: theme.backgroundType },
      ]
    : [
        { id: 'primary', label: 'Blok Lirik Utama', desc: `${typ.maxWidthPct ?? 92}% lebar` },
        ...(typ.displayMode === 'two_words_progressive'
          ? [{ id: 'secondary' as UnifiedLayerId, label: 'Baris Lanjutan', desc: 'Preview progresif' }]
          : []),
        { id: 'overlay', label: 'Overlay Gelap', desc: `${Math.round((typ.backgroundOverlayOpacity ?? 0.35) * 100)}%` },
        { id: 'background', label: 'Latar Belakang', desc: theme.backgroundType },
      ];

  return (
    <aside className="w-full lg:w-[320px] xl:w-[340px] shrink-0 flex border-b lg:border-b-0 lg:border-r border-slate-800 bg-[#0D1018] min-h-0 max-h-[38vh] lg:max-h-none overflow-hidden">
      {/* Slim Vertical Icon Rail */}
      <nav
        aria-label="Panel Kiri Editor"
        className="w-15 shrink-0 border-r border-slate-800/90 bg-[#0A0D14] flex flex-col items-center py-2 gap-1 overflow-y-auto"
      >
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`w-12 py-2 rounded-lg flex flex-col items-center justify-center gap-1 transition-colors ${
                active
                  ? 'bg-indigo-600/20 text-indigo-300'
                  : 'text-slate-500 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              {item.icon}
              <span className="text-[10px] font-medium leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Active Panel Body */}
      <div className="flex-1 min-w-0 min-h-0 overflow-y-auto p-3.5 space-y-4">
        {/* Hidden shared file inputs */}
        <input
          ref={bgUploadRef}
          type="file"
          accept="image/*,video/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void onUploadBgFile(f, 'background');
          }}
        />
        <input
          ref={motionUploadRef}
          type="file"
          accept="image/*,video/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void onUploadBgFile(f, 'motion_base');
          }}
        />
        <input
          ref={jsonImportRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) onImportJsonFile(f);
          }}
        />

        {/* CONTENT TAB (Song metadata + lyrics + cue markers + cleanup tools) */}
        {activeTab === 'content' && (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-100">
              {editorMode === 'song' && songDraft ? 'Informasi & Lirik Lagu' : 'Identitas Tema & Lirik Uji'}
            </h3>

            {editorMode === 'song' && songDraft ? (
              <div className="space-y-2">
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Judul Lagu</span>
                  <input
                    type="text"
                    value={songDraft.title}
                    onChange={(e) => onUpdateSongDraft({ title: e.target.value })}
                    className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">Artis / Tim</span>
                    <input
                      type="text"
                      value={songDraft.artist || ''}
                      onChange={(e) => onUpdateSongDraft({ artist: e.target.value })}
                      className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] text-slate-400">Kategori</span>
                    <input
                      type="text"
                      value={songDraft.category || ''}
                      onChange={(e) => onUpdateSongDraft({ category: e.target.value })}
                      className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
                    />
                  </label>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Nama Tema</span>
                  <input
                    type="text"
                    value={theme.name}
                    onChange={(e) => onUpdateTheme({ name: e.target.value })}
                    className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-400">Deskripsi</span>
                  <input
                    type="text"
                    value={theme.description || ''}
                    onChange={(e) => onUpdateTheme({ description: e.target.value })}
                    className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 px-2.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
                  />
                </label>
              </div>
            )}

            {/* Song Cue Toolbar (Awal / Reff / Ending) */}
            {editorMode === 'song' && songDraft && (
              <SongCueEditorToolbar
                rawLyrics={songDraft.rawLyrics || ''}
                cues={songDraft.cues}
                textareaRef={lyricsTextareaRef}
                onChangeLyrics={(next) => onUpdateSongDraft({ rawLyrics: next })}
                onChangeCues={(nextCues: SongCueMarkers | null) => onUpdateSongDraft({ cues: nextCues })}
                onNotify={onNotify}
                compact
              />
            )}

            {/* Integrated Lyrics Tools */}
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={lyricsBusy}
                onClick={handleDedupLyrics}
                className="h-7 px-2 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[11px] text-slate-200 inline-flex items-center gap-1 disabled:opacity-50"
              >
                <Eraser className="h-3 w-3 text-amber-300" /> Hapus Ulang
              </button>
              <button
                type="button"
                disabled={lyricsBusy}
                onClick={() => void handlePerLine()}
                className="h-7 px-2 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[11px] text-slate-200 inline-flex items-center gap-1 disabled:opacity-50"
              >
                <WrapText className="h-3 w-3 text-sky-300" /> Per Baris
              </button>
              <button
                type="button"
                disabled={lyricsBusy}
                onClick={() => void handleAiFormat()}
                className="h-7 px-2 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[11px] text-slate-200 inline-flex items-center gap-1 disabled:opacity-50"
              >
                <Sparkles className="h-3 w-3 text-indigo-300" /> Rapikan
              </button>
              <button
                type="button"
                disabled={lyricsBusy}
                onClick={handleCleanAll}
                className="h-7 px-2 rounded-md border border-indigo-500/40 bg-indigo-500/15 hover:bg-indigo-500/25 text-[11px] text-indigo-200 inline-flex items-center gap-1 disabled:opacity-50"
              >
                <Wand2 className="h-3 w-3" /> Bersihkan Semua
              </button>
              {onSmartSplitLyrics && (
                <button
                  type="button"
                  disabled={lyricsBusy}
                  onClick={onSmartSplitLyrics}
                  title="Pecah otomatis bait lirik panjang menjadi maksimal 2 baris per slide"
                  className="h-7 px-2 rounded-md border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-[11px] text-emerald-100 inline-flex items-center gap-1 disabled:opacity-50 whitespace-nowrap"
                >
                  <Scissors className="h-3 w-3 text-emerald-300" /> Pecah Bait
                </button>
              )}
              {editorMode === 'theme' && (
                <button
                  type="button"
                  disabled={lyricsBusy}
                  onClick={() => {
                    onChangeSampleLyrics(EXAMPLE_THEME_LYRICS);
                    onNotify('Contoh lirik "Smua Baik" (Bait 1 + Chorus) dimuat.');
                  }}
                  title='Muat contoh lirik lengkap "Smua Baik" untuk uji semua format tema'
                  className="h-7 px-2 rounded-md border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-[11px] text-amber-100 inline-flex items-center gap-1 disabled:opacity-50 whitespace-nowrap"
                >
                  <Music className="h-3 w-3 text-amber-300" /> Contoh Smua Baik
                </button>
              )}
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">
                {editorMode === 'song' ? 'Teks Lirik Lagu' : 'Lirik Uji Preview'}
              </span>
              <textarea
                ref={lyricsTextareaRef}
                rows={editorMode === 'song' ? 12 : 7}
                value={currentLyrics}
                onChange={(e) => setCurrentLyrics(e.target.value)}
                placeholder="Ketik lirik lagu di sini..."
                className="w-full rounded-md border border-slate-700 bg-slate-950 p-2.5 text-xs text-slate-100 leading-relaxed focus:border-indigo-500 focus:outline-none resize-y"
              />
            </label>
          </div>
        )}

        {/* SLIDES STRUCTURE TAB */}
        {activeTab === 'slides' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-100">Struktur Slide</h3>
              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                {slides.length} slide
              </span>
            </div>

            <div className="space-y-2.5">
              {slides.map((sl, idx) => {
                const selected = idx === slideIndex;
                return (
                  <button
                    key={`${sl.id}-${idx}`}
                    type="button"
                    onClick={() => onSelectSlide(idx)}
                    className={`w-full text-left rounded-lg overflow-hidden border transition-colors ${
                      selected
                        ? 'border-indigo-500 ring-1 ring-indigo-500/40 bg-slate-900'
                        : 'border-slate-800 hover:border-slate-600 bg-slate-950'
                    }`}
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-black pointer-events-none">
                      <SlideCanvas
                        slide={sl}
                        peerSlides={slides}
                        fallbackBackgroundType={theme.backgroundType}
                        fallbackBackgroundUrl={theme.backgroundUrl}
                        fallbackMotionPreset={theme.motionPreset}
                        fallbackCustomMotionPalette={theme.customMotionPalette}
                        fallbackBackgroundColor={theme.backgroundColor}
                        typography={{ ...typ, textAnimation: 'none', transition: 'none' }}
                        thumbnailMode
                        animateBackdrop={false}
                        scale={0.14}
                      />
                    </div>
                    <div className="px-2 py-1.5 flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-400 font-mono tabular-nums shrink-0">{idx + 1}</span>
                      <span className="text-slate-200 truncate flex-1">{sl.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* LAYOUT TAB (One Theme, Multiple Layouts + Lyrics Modes) */}
        {activeTab === 'layout' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-100">Mode Lirik</h3>
              <div className="space-y-1.5">
                {LYRICS_MODE_OPTIONS.map((opt) => {
                  const active = typ.displayMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateTypography({ displayMode: opt.id as LyricsDisplayMode })}
                      className={`w-full rounded-lg border px-2.5 py-2 text-left transition-colors ${
                        active
                          ? 'border-indigo-500 bg-indigo-500/15 text-white'
                          : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium">{opt.label}</span>
                        {active && <Check className="h-3.5 w-3.5 text-indigo-300" />}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {typ.displayMode === 'progressive' && (
              <div className="space-y-2 pt-3 border-t border-slate-800">
                <h4 className="text-xs font-semibold text-slate-100">Gaya Progresif</h4>
                <div className="grid grid-cols-2 gap-1.5">
                  {PROGRESSIVE_STYLE_OPTIONS.map((ps) => {
                    const active = (typ.progressiveStyle || 'top_to_bottom') === ps.id;
                    return (
                      <button
                        key={ps.id}
                        type="button"
                        onClick={() =>
                          onUpdateTypography({ progressiveStyle: ps.id as ProgressiveLineStyle })
                        }
                        className={`rounded-md border px-2 py-1.5 text-left text-[11px] transition-colors ${
                          active
                            ? 'border-indigo-500 bg-indigo-500/20 text-white'
                            : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {ps.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-2 pt-3 border-t border-slate-800">
              <div>
                <h4 className="text-xs font-semibold text-slate-100">Preset Layout</h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Mengubah posisi & tata letak tanpa mengganti warna, font, atau latar tema.
                </p>
              </div>
              <div className="space-y-1.5">
                {UNIFIED_LAYOUT_PRESETS.map((preset) => {
                  const active = typ.layoutPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onApplyLayoutPreset(preset.id)}
                      className={`w-full rounded-lg border px-2.5 py-2 text-left transition-colors ${
                        active
                          ? 'border-indigo-500 bg-indigo-500/15 text-white'
                          : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium">{preset.name}</span>
                        {active && <Check className="h-3.5 w-3.5 text-indigo-300" />}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{preset.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ELEMENTS TAB */}
        {activeTab === 'elements' && (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-100">Elemen Visual</h3>
            <p className="text-[11px] text-slate-400 leading-snug">
              Aktifkan atau sesuaikan elemen tambahan di atas kanvas lagu.
            </p>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateTypography({
                    textBackgroundOpacity: (typ.textBackgroundOpacity ?? 0) > 0 ? 0 : 0.5,
                  })
                }
                className={`w-full rounded-lg border px-3 py-2.5 text-left text-xs flex items-center justify-between ${
                  (typ.textBackgroundOpacity ?? 0) > 0
                    ? 'border-indigo-500 bg-indigo-500/15 text-white'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span>Kotak Latar Teks</span>
                <span className="font-mono text-[11px] text-slate-400">
                  {Math.round((typ.textBackgroundOpacity ?? 0) * 100)}%
                </span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateTypography({ textShadow: !typ.textShadow })}
                className={`w-full rounded-lg border px-3 py-2.5 text-left text-xs flex items-center justify-between ${
                  typ.textShadow
                    ? 'border-indigo-500 bg-indigo-500/15 text-white'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span>Bayangan Teks</span>
                <span className="text-[11px] text-slate-400">{typ.textShadow ? 'Aktif' : 'Mati'}</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateTypography({ textOutline: !typ.textOutline })}
                className={`w-full rounded-lg border px-3 py-2.5 text-left text-xs flex items-center justify-between ${
                  typ.textOutline
                    ? 'border-indigo-500 bg-indigo-500/15 text-white'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span>Garis Tepi (Outline)</span>
                <span className="text-[11px] text-slate-400">{typ.textOutline ? 'Aktif' : 'Mati'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateTypography({
                    textEffect: typ.textEffect === 'double_rule' ? 'none' : 'double_rule',
                  })
                }
                className={`w-full rounded-lg border px-3 py-2.5 text-left text-xs flex items-center justify-between ${
                  typ.textEffect === 'double_rule'
                    ? 'border-indigo-500 bg-indigo-500/15 text-white'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span>Garis Atas &amp; Bawah</span>
                <span className="text-[11px] text-slate-400">
                  {typ.textEffect === 'double_rule' ? 'Aktif' : 'Mati'}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateTypography({
                    textEffect: typ.textEffect === 'accent_left_bar' ? 'none' : 'accent_left_bar',
                  })
                }
                className={`w-full rounded-lg border px-3 py-2.5 text-left text-xs flex items-center justify-between ${
                  typ.textEffect === 'accent_left_bar'
                    ? 'border-indigo-500 bg-indigo-500/15 text-white'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span>Aksen Garis Samping</span>
                <span className="text-[11px] text-slate-400">
                  {typ.textEffect === 'accent_left_bar' ? 'Aktif' : 'Mati'}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateTypography({
                    textEffect: typ.textEffect === 'square_frame' ? 'none' : 'square_frame',
                  })
                }
                className={`w-full rounded-lg border px-3 py-2.5 text-left text-xs flex items-center justify-between ${
                  typ.textEffect === 'square_frame'
                    ? 'border-indigo-500 bg-indigo-500/15 text-white'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span>Bingkai Persegi</span>
                <span className="text-[11px] text-slate-400">
                  {typ.textEffect === 'square_frame' ? 'Aktif' : 'Mati'}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateTypography({
                    backgroundOverlayOpacity: (typ.backgroundOverlayOpacity ?? 0.35) > 0.05 ? 0 : 0.4,
                  })
                }
                className={`w-full rounded-lg border px-3 py-2.5 text-left text-xs flex items-center justify-between ${
                  (typ.backgroundOverlayOpacity ?? 0.35) > 0.05
                    ? 'border-indigo-500 bg-indigo-500/15 text-white'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span>Lapisan Gelap Kontras</span>
                <span className="font-mono text-[11px] text-slate-400">
                  {Math.round((typ.backgroundOverlayOpacity ?? 0.35) * 100)}%
                </span>
              </button>
            </div>
          </div>
        )}

        {/* LAYERS TAB */}
        {activeTab === 'layers' && (
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-100">Layer Kanvas</h3>
            <p className="text-[11px] text-slate-400 leading-snug">
              Tahan Shift lalu klik untuk memilih beberapa layer.
            </p>
            <div className="space-y-1.5">
              {layerItems.map((layer) => {
                const isSelected = selectedLayers.includes(layer.id);
                const isLocked = Boolean(lockedLayers[layer.id]);
                const isHidden = Boolean(hiddenLayers[layer.id]);
                return (
                  <div
                    key={layer.id}
                    onClick={(e) => onSelectLayer(layer.id, e.shiftKey)}
                    className={`rounded-lg border px-2.5 py-2 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-500/15 text-white'
                        : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate">{layer.label}</p>
                      <p className="text-[11px] text-slate-400 truncate">{layer.desc}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleLockLayer(layer.id);
                        }}
                        title={isLocked ? 'Buka kunci layer' : 'Kunci layer'}
                        className={`p-1 rounded hover:bg-slate-800 ${
                          isLocked ? 'text-amber-300' : 'text-slate-500'
                        }`}
                      >
                        {isLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleHideLayer(layer.id);
                        }}
                        title={isHidden ? 'Tampilkan layer' : 'Sembunyikan layer'}
                        className={`p-1 rounded hover:bg-slate-800 ${
                          isHidden ? 'text-rose-300' : 'text-slate-500'
                        }`}
                      >
                        {isHidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ASSETS TAB (Themes Library + Motion 2.0 + Media + Solid Colors + JSON) */}
        {activeTab === 'assets' && (
          <div className="space-y-3">
            <div className="grid grid-cols-5 gap-0.5 p-0.5 rounded-lg border border-slate-800 bg-slate-900/90">
              {(
                [
                  ['themes', 'Tema'],
                  ['motion2', 'Motion'],
                  ['media', 'Media'],
                  ['color', 'Warna'],
                  ['classic', 'Klasik'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setAssetFilter(id)}
                  className={`min-w-0 px-0.5 py-1 text-[10px] font-medium rounded-md whitespace-nowrap text-center truncate transition-colors ${
                    assetFilter === id
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {assetFilter === 'themes' && (
              <div className="space-y-2.5">
                {/* Switch Mode: Gaya + Layout vs Gaya Saja (Pertahankan Layout) */}
                <div className="grid grid-cols-2 gap-1 rounded-md border border-slate-800 bg-slate-900/90 p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreserveLayoutOnSwitch(false)}
                    className={`h-6 rounded text-[10px] font-medium transition-colors whitespace-nowrap ${
                      !preserveLayoutOnSwitch
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Gaya + Layout
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreserveLayoutOnSwitch(true)}
                    title="Ganti warna, font, efek & background saja tanpa mengubah posisi/ukuran/mode baris"
                    className={`h-6 rounded text-[10px] font-medium transition-colors whitespace-nowrap ${
                      preserveLayoutOnSwitch
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Gaya Saja
                  </button>
                </div>

                {/* Category Filter Tabs */}
                <div className="flex flex-wrap gap-1">
                  {THEME_CATEGORY_FILTERS.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setThemeCategory(cat.id)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium transition-colors border ${
                        themeCategory === cat.id
                          ? 'border-indigo-400 bg-indigo-500/25 text-indigo-100'
                          : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200 hover:border-slate-600'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={themeSearch}
                    onChange={(e) => setThemeSearch(e.target.value)}
                    placeholder="Cari tema (VIP, Natal, Klasik...)"
                    className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 pl-8 pr-2.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 gap-1.5 max-h-[380px] overflow-y-auto pr-0.5">
                  {mergedThemeList.length === 0 ? (
                    <p className="py-6 text-center text-[11px] text-slate-500">
                      Tidak ada tema di kategori ini.
                    </p>
                  ) : (
                    mergedThemeList.map((t) => {
                      const selected = t.id === theme.id;
                      const tVip = isVipFourTheme(t);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onMouseEnter={() => preloadThemeAssets(t)}
                          onClick={() => onSwitchThemeVisual(t, preserveLayoutOnSwitch)}
                          className={`w-full rounded-lg border p-1.5 text-left transition-colors flex items-center gap-2 ${
                            selected
                              ? 'border-indigo-500 bg-indigo-500/15 text-white'
                              : 'border-slate-800 bg-slate-900/70 text-slate-200 hover:border-slate-600'
                          }`}
                        >
                          <ThemeThumbnailPreview theme={t} compact className="w-14" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="text-[11px] font-medium truncate inline-flex items-center gap-1">
                                {tVip && <Crown className="h-2.5 w-2.5 text-amber-300 shrink-0" />}
                                <span className="truncate">{t.name}</span>
                              </span>
                              {selected && <Check className="h-3 w-3 text-indigo-300 shrink-0" />}
                            </div>
                            <p className="text-[10px] text-slate-400 truncate mt-0.5">
                              {t.typography.fontFamily} · {t.backgroundType}
                            </p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {assetFilter === 'motion2' && (
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => motionUploadRef.current?.click()}
                  className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs text-slate-200 inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploading ? 'Mengunggah...' : 'Unggah Gambar/Video Motion'}</span>
                </button>
                <div className="grid grid-cols-1 gap-1.5">
                  {MOTION_ENGINE_PRESETS.map((preset) => {
                    const selected =
                      theme.backgroundType === 'motion' && theme.motionPreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onSelectMotion2Preset(preset.id)}
                        className={`rounded-lg border p-2 text-left flex items-center gap-2.5 transition-colors ${
                          selected
                            ? 'border-indigo-500 bg-indigo-500/15'
                            : 'border-slate-800 bg-slate-900/70 hover:border-slate-600'
                        }`}
                      >
                        <div
                          className="h-9 w-12 shrink-0 rounded border border-white/10"
                          style={{ background: preset.previewGradient }}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-100 truncate">
                            {preset.label}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate">{preset.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {assetFilter === 'classic' && (
              <div className="grid grid-cols-2 gap-1.5 max-h-[380px] overflow-y-auto pr-0.5">
                {LEGACY_MOTION_PRESETS.map((preset) => {
                  const selected =
                    theme.backgroundType === 'motion' && theme.motionPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onUpdateTheme({
                          backgroundType: 'motion',
                          motionPreset: preset.id,
                          customMotionPalette: undefined,
                        })
                      }
                      className={`rounded-lg border px-2 py-2 text-left text-[11px] truncate transition-colors ${
                        selected
                          ? 'border-indigo-500 bg-indigo-500/15 text-white'
                          : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            )}

            {assetFilter === 'media' && (
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => bgUploadRef.current?.click()}
                  className="w-full h-8 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs text-slate-200 inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploading ? 'Mengunggah...' : 'Unggah Gambar / Video'}</span>
                </button>
                <div className="grid grid-cols-2 gap-1.5">
                  {VIP_IMAGE_PRESETS.map((bg) => (
                    <button
                      key={bg.url}
                      type="button"
                      onClick={() =>
                        onUpdateTheme({ backgroundType: 'image', backgroundUrl: bg.url })
                      }
                      className={`relative aspect-video rounded-md overflow-hidden border ${
                        theme.backgroundUrl === bg.url
                          ? 'border-indigo-500 ring-1 ring-indigo-500'
                          : 'border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <img src={bg.url} alt={bg.label} className="w-full h-full object-cover" />
                      <span className="absolute inset-x-0 bottom-0 bg-black/70 px-1.5 py-0.5 text-[10px] text-white truncate">
                        {bg.label}
                      </span>
                    </button>
                  ))}
                  {visualMedia.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        onUpdateTheme({
                          backgroundType: m.mediaType === 'video' ? 'video' : 'image',
                          backgroundUrl: m.url,
                        })
                      }
                      className={`relative aspect-video rounded-md overflow-hidden border ${
                        theme.backgroundUrl === m.url
                          ? 'border-indigo-500 ring-1 ring-indigo-500'
                          : 'border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      {m.mediaType === 'video' ? (
                        <div className="w-full h-full bg-slate-900 flex items-center justify-center text-slate-300">
                          <Film className="h-4 w-4" />
                        </div>
                      ) : (
                        <img
                          src={m.thumbnailUrl || m.url}
                          alt={m.title}
                          className="w-full h-full object-cover"
                        />
                      )}
                      <span className="absolute inset-x-0 bottom-0 bg-black/70 px-1.5 py-0.5 text-[10px] text-white truncate">
                        {m.title}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {assetFilter === 'color' && (
              <div className="space-y-3">
                <label className="flex items-center justify-between gap-2 text-xs text-slate-300">
                  <span>Warna Latar Solid</span>
                  <input
                    type="color"
                    value={theme.backgroundColor || '#090D1F'}
                    onChange={(e) =>
                      onUpdateTheme({ backgroundType: 'color', backgroundColor: e.target.value })
                    }
                    className="h-8 w-12 rounded border border-slate-700 bg-transparent cursor-pointer"
                  />
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {SOLID_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() =>
                        onUpdateTheme({ backgroundType: 'color', backgroundColor: hex })
                      }
                      className={`h-9 rounded-md border ${
                        theme.backgroundType === 'color' &&
                        (theme.backgroundColor || '').toUpperCase() === hex.toUpperCase()
                          ? 'border-indigo-400 ring-2 ring-indigo-500/40'
                          : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Theme Portability & Generator Tools */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => jsonImportRef.current?.click()}
                  className="h-7 px-2 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[11px] text-slate-200 inline-flex items-center justify-center gap-1"
                >
                  <Upload className="h-3 w-3" /> Import JSON
                </button>
                <button
                  type="button"
                  onClick={onExportJson}
                  className="h-7 px-2 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[11px] text-slate-200 inline-flex items-center justify-center gap-1"
                >
                  <Download className="h-3 w-3" /> Export JSON
                </button>
              </div>
              {onOpenAiThemeStudio && (
                <button
                  type="button"
                  onClick={onOpenAiThemeStudio}
                  className="w-full h-7 px-2 rounded-md border border-indigo-500/40 bg-indigo-500/10 hover:bg-indigo-500/20 text-[11px] text-indigo-200 inline-flex items-center justify-center gap-1.5"
                >
                  <Plus className="h-3 w-3" /> Generator Tema Motion
                </button>
              )}
              {canDeleteTheme && onDeleteTheme && (
                confirmDelete ? (
                  <button
                    type="button"
                    onClick={onDeleteTheme}
                    className="w-full h-7 rounded-md bg-rose-600 hover:bg-rose-500 text-[11px] font-medium text-white inline-flex items-center justify-center gap-1"
                  >
                    <Trash2 className="h-3 w-3" /> Konfirmasi Hapus Tema
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="w-full h-7 rounded-md border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 text-[11px] text-rose-200 inline-flex items-center justify-center gap-1"
                  >
                    <Trash2 className="h-3 w-3" /> Hapus Tema Kustom
                  </button>
                )
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
