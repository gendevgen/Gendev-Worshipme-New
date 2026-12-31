import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Eye,
  EyeOff,
  FileText,
  Film,
  HandHeart,
  Image as ImageIcon,
  Maximize2,
  Megaphone,
  Minimize2,
  Minus,
  MousePointerClick,
  Palette,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Wand2,
} from 'lucide-react';
import {
  ScheduleCanvaStage,
  type ScheduleCanvaLayer,
} from '@/src/components/ScheduleCanvaStage';
import { Button } from '@/src/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, Slider } from '@/src/components/ui/controls';
import { Input, Textarea } from '@/src/components/ui/input';
import { api } from '@/src/services/api';
import { isTauriDesktop } from '@/src/services/platform';
import { savePersistentMediaFromFile } from '@/src/utils/persistentMediaDb';
import {
  MOTION_BACKDROP_PRESETS,
  TEXT_EFFECT_OPTIONS,
  WORSHIP_FONT_OPTIONS,
} from '@/src/utils/worshipThemes';
import {
  buildCustomScheduleSlides,
  computeIndependentScheduleFontSizes,
  computeRosterLongestChars,
  computeSmartSchedulePresetSizes,
  DEFAULT_ANNOUNCEMENT_TEXT,
  DEFAULT_ANNOUNCEMENT_TITLE,
  DEFAULT_PRAYER_TEXT,
  DEFAULT_PRAYER_TITLE,
  DEFAULT_ROSTER_ROWS,
  DEFAULT_ROSTER_TEXT,
  DEFAULT_ROSTER_TITLE,
  formatRosterToText,
  getDefaultBackgroundForScheduleKind,
  loadDefaultScheduleTypography,
  parseRosterContent,
  resolveInitialScheduleSlideSubtitle,
  resolveSavedScheduleItemSubtitle,
  saveDefaultScheduleTypography,
  type CustomScheduleKind,
  type RosterRow,
} from '@/src/utils/scheduleSlides';
import type {
  MediaItem,
  MotionBackdropPreset,
  PlaylistItem,
  TextEffectStyle,
  TypographyConfig,
} from '@/src/types';

const BACKGROUND_CHOICES = [
  { label: 'Cahaya Emas', url: '/src/assets/images/bg_worship_light_rays_1795844114752.jpg' },
  { label: 'Lautan Tenang', url: '/src/assets/images/bg_worship_ocean_calm_1795844116168.jpg' },
  { label: 'Gelombang Ungu', url: '/src/assets/images/bg_worship_abstract_waves_1795844117461.jpg' },
  { label: 'Langit Emas', url: '/src/assets/images/bg_worship_golden_sky_1795844115592.jpg' },
];

const SCHEDULE_COLOR_SWATCHES = [
  { label: 'Putih', hex: '#FFFFFF' },
  { label: 'Kuning Emas', hex: '#FEF08A' },
  { label: 'Emas Terang', hex: '#FDE047' },
  { label: 'Biru Langit', hex: '#BAE6FD' },
  { label: 'Hijau Mint', hex: '#BBF7D0' },
  { label: 'Merah Muda', hex: '#FBCFE8' },
];

const DARK_BG_SWATCHES = ['#090D1F', '#0F0720', '#1E1B4B', '#06202B', '#1F0A18', '#09090B'];
const CANVA_FONT_SIZE_PRESETS = [24, 32, 38, 44, 52, 60, 72, 84, 96, 112, 128, 144, 168, 196, 220];
const CANVA_LAYER_LIMITS: Record<ScheduleCanvaLayer, { min: number; max: number }> = {
  title: { min: 20, max: 240 },
  subtitle: { min: 14, max: 160 },
  body: { min: 16, max: 220 },
};

const DEFAULT_SUBTITLE_BY_KIND: Record<CustomScheduleKind, string> = {
  roster: 'Pelayan Ibadah',
  prayer: 'Pokok Doa Bersama',
  announcement: 'Informasi Jemaat',
  sermon: 'Tema Khotbah',
  countdown: 'Persiapan Ibadah',
};

const KIND_OPTIONS: Array<{
  value: CustomScheduleKind;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { value: 'roster', label: 'Jadwal Pelayanan', icon: Users },
  { value: 'prayer', label: 'Doa-Doa', icon: HandHeart },
  { value: 'announcement', label: 'Pengumuman / Warta', icon: Megaphone },
  { value: 'sermon', label: 'Poin Khotbah', icon: FileText },
  { value: 'countdown', label: 'Countdown', icon: CalendarClock },
];

interface ScheduleItemEditorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem: PlaylistItem | null;
  typography?: TypographyConfig;
  mediaItems?: MediaItem[];
  onMediaUploaded?: () => Promise<void> | void;
  onSave: (item: PlaylistItem, options: { sendLive: boolean; isEdit: boolean }) => Promise<void> | void;
}

export function ScheduleItemEditorModal({
  open,
  onOpenChange,
  editingItem,
  mediaItems = [],
  onMediaUploaded,
  onSave,
}: ScheduleItemEditorModalProps) {

  const [kind, setKind] = useState<CustomScheduleKind>('roster');
  const [title, setTitle] = useState(DEFAULT_ROSTER_TITLE);
  const [slideSubtitle, setSlideSubtitle] = useState('');
  const [rawContent, setRawContent] = useState(DEFAULT_ROSTER_TEXT);
  const [rosterRows, setRosterRows] = useState<RosterRow[]>(DEFAULT_ROSTER_ROWS);
  const [rosterInputMode, setRosterInputMode] = useState<'form' | 'text'>('form');
  const [backgroundType, setBackgroundType] = useState<'image' | 'motion' | 'color' | 'video'>('image');
  const [motionPreset, setMotionPreset] = useState<MotionBackdropPreset>('fire_rays');
  const [backgroundColor, setBackgroundColor] = useState('#090D1F');
  const [backgroundUrl, setBackgroundUrl] = useState(getDefaultBackgroundForScheduleKind('roster'));
  const [operatorNotes, setOperatorNotes] = useState('');
  const [previewIdx, setPreviewIdx] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedLayer, setSelectedLayer] = useState<ScheduleCanvaLayer>('body');
  const [showCanvaGuides, setShowCanvaGuides] = useState(true);
  const [colorTarget, setColorTarget] = useState<'body' | 'role' | 'title' | 'subtitle'>('body');
  const [uploadingBg, setUploadingBg] = useState(false);
  const [uploadStatusMsg, setUploadStatusMsg] = useState<string | null>(null);
  const bgVideoInputRef = useRef<HTMLInputElement | null>(null);
  const bgImageInputRef = useRef<HTMLInputElement | null>(null);

  const [hasItemOverride, setHasItemOverride] = useState(false);
  const [scheduleSavedMsg, setScheduleSavedMsg] = useState<string | null>(null);
  const [draftTypography, setDraftTypography] = useState<TypographyConfig>(() =>
    loadDefaultScheduleTypography()
  );

  const availableVideos = useMemo(
    () => mediaItems.filter((m) => m.mediaType === 'video'),
    [mediaItems]
  );
  const availableImages = useMemo(
    () => mediaItems.filter((m) => m.mediaType === 'image'),
    [mediaItems]
  );

  useEffect(() => {
    if (!open) return;
    setPreviewIdx(0);
    setUploadStatusMsg(null);
    setScheduleSavedMsg(null);
    setSelectedLayer('body');
    setColorTarget('body');

    const baseScheduleTyp = loadDefaultScheduleTypography();

    if (editingItem) {
      const existingRaw =
        editingItem.rawLyrics ||
        editingItem.slides.map((s) => s.text).filter(Boolean).join('\n\n') ||
        '';

      const resolvedKind: CustomScheduleKind =
        editingItem.type === 'roster' || editingItem.slides.some((s) => s.sectionType === 'roster')
          ? 'roster'
          : editingItem.type === 'prayer'
          ? 'prayer'
          : editingItem.type === 'sermon'
          ? 'sermon'
          : editingItem.type === 'countdown'
          ? 'countdown'
          : 'announcement';

      const cleanedRaw =
        existingRaw.trim().toLowerCase() === editingItem.title.trim().toLowerCase()
          ? ''
          : existingRaw;

      setKind(resolvedKind);
      setTitle(editingItem.title);
      setSlideSubtitle(resolveInitialScheduleSlideSubtitle(editingItem));
      setRawContent(cleanedRaw);
      const itemBgType = editingItem.backgroundType || 'image';
      setBackgroundType(itemBgType);
      setMotionPreset(editingItem.motionPreset || 'fire_rays');
      setBackgroundColor(editingItem.backgroundColor || '#090D1F');
      setBackgroundUrl(editingItem.backgroundUrl || getDefaultBackgroundForScheduleKind(resolvedKind));
      setOperatorNotes(editingItem.operatorNotes || '');

      const hasExplicitOverride = Boolean(editingItem.customTypography);
      setHasItemOverride(hasExplicitOverride);
      setDraftTypography(
        hasExplicitOverride
          ? { ...baseScheduleTyp, ...editingItem.customTypography, textGlow: false, textGlowIntensity: 0 }
          : baseScheduleTyp
      );

      if (resolvedKind === 'roster') {
        const parsed = parseRosterContent(existingRaw || editingItem.title, editingItem.title);
        setRosterRows(parsed.rows.length > 0 ? parsed.rows : [{ role: 'PDT', person: '' }]);
        setRosterInputMode('form');
      }
      return;
    }

    setKind('roster');
    setTitle(DEFAULT_ROSTER_TITLE);
    setSlideSubtitle(DEFAULT_SUBTITLE_BY_KIND.roster);
    setRosterRows(DEFAULT_ROSTER_ROWS.map((r) => ({ ...r })));
    setRawContent(DEFAULT_ROSTER_TEXT);
    setRosterInputMode('form');
    setBackgroundType('image');
    setMotionPreset('fire_rays');
    setBackgroundColor('#090D1F');
    setBackgroundUrl(getDefaultBackgroundForScheduleKind('roster'));
    setOperatorNotes('');
    setHasItemOverride(false);
    setDraftTypography(baseScheduleTyp);
  }, [open, editingItem]);

  const applyPresetKind = (nextKind: CustomScheduleKind) => {
    setKind(nextKind);
    setPreviewIdx(0);
    if (backgroundType !== 'video' && backgroundType !== 'motion') {
      setBackgroundType('image');
      setBackgroundUrl(getDefaultBackgroundForScheduleKind(nextKind));
    }

    if (editingItem) {
      if (nextKind === 'roster' && rosterRows.length === 0) {
        const parsed = parseRosterContent(rawContent || title, title);
        setRosterRows(
          parsed.rows.length > 0 ? parsed.rows : DEFAULT_ROSTER_ROWS.map((r) => ({ ...r }))
        );
        setRosterInputMode('form');
      }
      return;
    }

    setSlideSubtitle(DEFAULT_SUBTITLE_BY_KIND[nextKind]);

    if (nextKind === 'roster') {
      setTitle(DEFAULT_ROSTER_TITLE);
      setRosterRows(DEFAULT_ROSTER_ROWS.map((r) => ({ ...r })));
      setRawContent(DEFAULT_ROSTER_TEXT);
      setRosterInputMode('form');
    } else if (nextKind === 'prayer') {
      setTitle(DEFAULT_PRAYER_TITLE);
      setRawContent(DEFAULT_PRAYER_TEXT);
    } else if (nextKind === 'announcement') {
      setTitle(DEFAULT_ANNOUNCEMENT_TITLE);
      setRawContent(DEFAULT_ANNOUNCEMENT_TEXT);
    } else if (nextKind === 'sermon') {
      setTitle('POIN KHOTBAH');
      setRawContent(
        '1. Kasih Tuhan Tidak Pernah Berubah\n2. Tetap Setia di Tengah Tantangan\n3. Hidup Menjadi Berkat Bagi Sesama'
      );
    } else {
      setTitle('IBADAH SEGERA DIMULAI');
      setRawContent(
        'Mohon nonaktifkan nada dering ponsel Anda\nMari siapkan hati menyembah Tuhan'
      );
    }
  };

  const patchDraftTyp = (patch: Partial<TypographyConfig>) => {
    setHasItemOverride(true);
    setDraftTypography((prev) => ({ ...prev, ...patch }));
  };

  const setLayerFontPx = (layer: ScheduleCanvaLayer, nextSize: number) => {
    const limits = CANVA_LAYER_LIMITS[layer];
    const clamped = Math.min(limits.max, Math.max(limits.min, Math.round(nextSize)));
    if (layer === 'title') {
      patchDraftTyp({ titleFontSize: clamped });
    } else if (layer === 'subtitle') {
      patchDraftTyp({ subtitleFontSize: clamped });
    } else {
      patchDraftTyp({
        bodyFontSize: clamped,
        textScalingMode: 'fixed',
        autoFitMode: 'fixed',
        autoFitFullScreen: false,
        maxFontSize: clamped,
        manualFontSize: clamped,
        lockFontSize: true,
      });
    }
  };

  const adjustLayerFontSize = (layer: ScheduleCanvaLayer, delta: number) => {
    const cur = layerFontSizes[layer];
    setLayerFontPx(layer, cur + delta);
  };

  const handleSelectCanvaLayer = (layer: ScheduleCanvaLayer) => {
    setSelectedLayer(layer);
    setColorTarget(layer);
  };

  const handleApplySmartPreset = (preset: 'compact' | 'balanced' | 'bold' | 'autofit') => {
    const safeTitle = title.trim() || (kind === 'roster' ? DEFAULT_ROSTER_TITLE : 'Item Schedule');
    const isRosterKind = kind === 'roster';
    const bodyLinesForFit = isRosterKind
      ? rosterRows.map((r) => `${r.role} : ${r.person}`)
      : (activePreviewSlide?.lines || []).filter((l) => l.trim().length > 0);
    const bodyLongestChars = isRosterKind
      ? computeRosterLongestChars(rosterRows)
      : bodyLinesForFit.reduce((maxLen, ln) => {
          const maxWord = ln.split(/\s+/).reduce((m, w) => Math.max(m, w.length), 0);
          return Math.max(maxLen, maxWord);
        }, 0);

    const next = computeSmartSchedulePresetSizes({
      preset,
      isRoster: isRosterKind,
      isHeroTitleOnly: !isRosterKind && bodyLinesForFit.length === 0,
      titleText: safeTitle,
      subtitleText: slideSubtitle.trim(),
      rowOrLineCount: Math.max(1, bodyLinesForFit.length),
      bodyLongestChars,
      maxWidthPct: draftTypography.maxWidthPct ?? 96,
    });

    patchDraftTyp({
      titleFontSize: next.titleFontSize,
      subtitleFontSize: next.subtitleFontSize,
      bodyFontSize: next.bodyFontSize,
      scheduleRowGapPx: next.scheduleRowGapPx,
      scheduleHeaderGapPx: next.scheduleHeaderGapPx,
      manualFontSize: next.bodyFontSize,
      maxFontSize: next.bodyFontSize,
      textScalingMode: 'fixed',
      autoFitMode: 'fixed',
      autoFitFullScreen: preset === 'autofit',
      lockFontSize: true,
    });
  };

  const handleUploadCustomBackground = async (
    e: React.ChangeEvent<HTMLInputElement>,
    expectedKind: 'video' | 'image'
  ) => {
    const file = e.target.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;

    const cleanTitle = file.name.replace(/\.[^.]+$/, '') || 'Latar Kustom';
    const cat = expectedKind === 'video' ? 'Videos' : 'Worship Backgrounds';
    setUploadingBg(true);
    setUploadStatusMsg(null);

    try {
      let nextUrl = '';
      if (isTauriDesktop() || file.size > 30 * 1024 * 1024) {
        const saved = await savePersistentMediaFromFile(file);
        const created = await api.uploadMedia({
          filename: file.name,
          title: cleanTitle,
          category: cat,
          mediaType: expectedKind,
          mimeType: file.type || (expectedKind === 'video' ? 'video/mp4' : 'image/png'),
          dataBase64: '',
          existingUrl: saved.ref,
          fileSize: file.size,
          folder: 'Latar Slide',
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
          category: cat,
          mediaType: expectedKind,
          mimeType: file.type || (expectedKind === 'video' ? 'video/mp4' : 'image/png'),
          dataBase64: dataUrl,
          folder: 'Latar Slide',
        });
        nextUrl = created?.url || dataUrl;
      }

      if (nextUrl) {
        setBackgroundType(expectedKind);
        setBackgroundUrl(nextUrl);
        setUploadStatusMsg(`${expectedKind === 'video' ? 'Video' : 'Gambar'} "${cleanTitle}" siap dipakai.`);
        if (onMediaUploaded) await onMediaUploaded();
      }
    } catch (err) {
      setUploadStatusMsg(err instanceof Error ? err.message : 'Gagal mengunggah latar media.');
    } finally {
      setUploadingBg(false);
    }
  };

  const updateRosterFromRows = (nextHeading: string, nextRows: RosterRow[]) => {
    setTitle(nextHeading);
    setRosterRows(nextRows);
    setRawContent(formatRosterToText(nextHeading, nextRows));
  };

  const updateRosterFromText = (text: string) => {
    setRawContent(text);
    const parsed = parseRosterContent(text, title);
    if (parsed.heading) setTitle(parsed.heading);
    if (parsed.rows.length > 0) setRosterRows(parsed.rows);
  };

  const buildPreviewAndSaveSlides = (itemId: string, safeTitle: string, effectiveRaw: string) => {
    const attachBackground = (sl: PlaylistItem['slides'][number]) => ({
      ...sl,
      backgroundType,
      backgroundUrl: backgroundType === 'image' || backgroundType === 'video' ? backgroundUrl : undefined,
      motionPreset: backgroundType === 'motion' ? motionPreset : undefined,
      backgroundColor: backgroundType === 'color' ? backgroundColor : undefined,
    });

    return buildCustomScheduleSlides(kind, safeTitle, effectiveRaw, itemId, {
      subtitle: slideSubtitle.trim(),
    }).map(attachBackground);
  };

  const generatedSlides = useMemo(() => {
    const safeTitle = title.trim() || (kind === 'roster' ? DEFAULT_ROSTER_TITLE : 'Item Schedule');
    const effectiveRaw =
      kind === 'roster' && rosterInputMode === 'form'
        ? formatRosterToText(safeTitle, rosterRows)
        : rawContent;
    return buildPreviewAndSaveSlides(editingItem?.id || 'preview', safeTitle, effectiveRaw);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    editingItem,
    kind,
    rosterInputMode,
    title,
    slideSubtitle,
    rosterRows,
    rawContent,
    backgroundType,
    backgroundUrl,
    motionPreset,
    backgroundColor,
  ]);

  const activePreviewSlide =
    generatedSlides[Math.min(previewIdx, Math.max(0, generatedSlides.length - 1))] ?? null;

  const handleSubmit = async (sendLive: boolean) => {
    const safeTitle = title.trim() || (kind === 'roster' ? DEFAULT_ROSTER_TITLE : 'Item Schedule');
    const effectiveRaw =
      kind === 'roster' && rosterInputMode === 'form'
        ? formatRosterToText(safeTitle, rosterRows)
        : rawContent;

    const itemId = editingItem?.id || `pl-${kind}-${Date.now()}`;
    const slides = buildPreviewAndSaveSlides(itemId, safeTitle, effectiveRaw);
    const resolvedSubtitle = resolveSavedScheduleItemSubtitle(slideSubtitle, kind);

    const cleanDraftTyp: TypographyConfig = {
      ...draftTypography,
      textGlow: false,
      textGlowIntensity: 0,
    };

    const payload: PlaylistItem = {
      id: itemId,
      type: kind,
      sourceId: editingItem?.sourceId,
      themeId: editingItem?.playlistThemeOverride ? editingItem.themeId : undefined,
      playlistThemeOverride: editingItem?.playlistThemeOverride,
      title: safeTitle,
      subtitle: resolvedSubtitle,
      rawLyrics: effectiveRaw,
      slides,
      backgroundType,
      backgroundUrl: backgroundType === 'image' || backgroundType === 'video' ? backgroundUrl : undefined,
      motionPreset: backgroundType === 'motion' ? motionPreset : undefined,
      backgroundColor: backgroundType === 'color' ? backgroundColor : undefined,
      customTypography: cleanDraftTyp,
      operatorNotes: operatorNotes.trim() || undefined,
    };

    await onSave(payload, { sendLive, isEdit: Boolean(editingItem) });
    onOpenChange(false);
  };

  const isRosterKind = kind === 'roster';
  const activeBodyLinesForMetrics = isRosterKind
    ? rosterRows.filter((r) => r.role.trim() || r.person.trim())
    : (activePreviewSlide?.lines || []).filter((l) => l.trim().length > 0);
  const metricLongestChars = isRosterKind
    ? computeRosterLongestChars(rosterRows)
    : (activeBodyLinesForMetrics as string[]).reduce((maxLen, ln) => {
        const maxWord = ln.split(/\s+/).reduce((m, w) => Math.max(m, w.length), 0);
        return Math.max(maxLen, maxWord);
      }, 0);

  const activeSafePadPct = Math.min(16, Math.max(1, Number(draftTypography.safeAreaPaddingPct ?? 3.5)));

  const computedSizes = computeIndependentScheduleFontSizes({
    typography: draftTypography,
    designWidth: 1920,
    designHeight: 1080,
    safePadPct: activeSafePadPct,
    bottomPadPct: activeSafePadPct,
    textScale: 1,
    titleText: title.trim(),
    subtitleText: slideSubtitle.trim(),
    bodyLongestChars: metricLongestChars,
    isRoster: isRosterKind,
    isHeroTitleOnly: !isRosterKind && activeBodyLinesForMetrics.length === 0,
    rowOrLineCount: Math.max(1, activeBodyLinesForMetrics.length),
    useTwoCols: isRosterKind && activeBodyLinesForMetrics.length >= 11,
  });

  const layerFontSizes: Record<ScheduleCanvaLayer, number> = {
    title: computedSizes.rawTitle,
    subtitle: computedSizes.rawSubtitle,
    body: computedSizes.rawBody,
  };
  const actualLayerDesignPx: Record<ScheduleCanvaLayer, number> = {
    title: computedSizes.actualTitleDesignPx,
    subtitle: computedSizes.actualSubtitleDesignPx,
    body: computedSizes.actualBodyDesignPx,
  };
  const layerClamped: Record<ScheduleCanvaLayer, boolean> = {
    title: computedSizes.titleClamped,
    subtitle: computedSizes.subtitleClamped,
    body: computedSizes.bodyClamped,
  };

  const activeLayerSizePx = layerFontSizes[selectedLayer];
  const activeLayerActualPx = actualLayerDesignPx[selectedLayer];
  const activeLayerClamped = layerClamped[selectedLayer];
  const activeLayerLimits = CANVA_LAYER_LIMITS[selectedLayer];
  const activeLayerFontFamily =
    selectedLayer === 'title'
      ? draftTypography.titleFontFamily || draftTypography.fontFamily
      : selectedLayer === 'subtitle'
      ? draftTypography.subtitleFontFamily || draftTypography.fontFamily
      : draftTypography.fontFamily;
  const activeLayerWeight =
    selectedLayer === 'title'
      ? draftTypography.titleFontWeight ?? 800
      : selectedLayer === 'subtitle'
      ? draftTypography.subtitleFontWeight ?? 500
      : draftTypography.fontWeight;
  const activeLayerIsCustomSize =
    selectedLayer === 'title'
      ? Boolean(draftTypography.titleFontSize)
      : selectedLayer === 'subtitle'
      ? Boolean(draftTypography.subtitleFontSize)
      : Boolean(draftTypography.bodyFontSize);

  const setActiveLayerFontFamily = (font: string) => {
    if (selectedLayer === 'title') {
      patchDraftTyp({ titleFontFamily: font });
    } else if (selectedLayer === 'subtitle') {
      patchDraftTyp({ subtitleFontFamily: font });
    } else {
      patchDraftTyp({ fontFamily: font });
    }
  };

  const toggleActiveLayerBold = () => {
    if (selectedLayer === 'title') {
      patchDraftTyp({ titleFontWeight: activeLayerWeight >= 800 ? 600 : 900 });
    } else if (selectedLayer === 'subtitle') {
      patchDraftTyp({ subtitleFontWeight: activeLayerWeight >= 700 ? 400 : 700 });
    } else {
      patchDraftTyp({ fontWeight: activeLayerWeight >= 800 ? 500 : 800 });
    }
  };

  const resetActiveLayerToAuto = () => {
    if (selectedLayer === 'title') {
      patchDraftTyp({ titleFontSize: null });
    } else if (selectedLayer === 'subtitle') {
      patchDraftTyp({ subtitleFontSize: null });
    } else {
      patchDraftTyp({ bodyFontSize: null });
    }
  };

  const activeWidthPct = Math.min(100, Math.max(40, draftTypography.maxWidthPct ?? 96));
  const activeOverlayPct = Math.round((draftTypography.backgroundOverlayOpacity ?? 0.38) * 100);
  const activeRowGapPx = draftTypography.scheduleRowGapPx ?? (isRosterKind ? 14 : 16);
  const activeHeaderGapPx = draftTypography.scheduleHeaderGapPx ?? 24;
  const activeOffsetYPx = draftTypography.scheduleOffsetY ?? 0;

  const activeSwatchColor =
    colorTarget === 'title'
      ? draftTypography.titleColor || '#FEF08A'
      : colorTarget === 'subtitle'
      ? draftTypography.subtitleColor || '#F1F5F9'
      : colorTarget === 'role'
      ? draftTypography.scheduleRoleColor || '#FDE68A'
      : draftTypography.textColor;

  const setActiveSwatchColor = (hex: string) => {
    if (colorTarget === 'title') {
      patchDraftTyp({ titleColor: hex });
    } else if (colorTarget === 'subtitle') {
      patchDraftTyp({ subtitleColor: hex });
    } else if (colorTarget === 'role') {
      patchDraftTyp({ scheduleRoleColor: hex });
    } else {
      patchDraftTyp({ textColor: hex });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`${isExpanded ? 'max-w-[95vw] w-[95vw]' : 'max-w-5xl'} max-h-[92vh] flex flex-col overflow-hidden p-4 sm:p-5`}>
        <DialogHeader className="pr-9 pb-2 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <DialogTitle className="truncate">
              {editingItem
                ? `Edit Item Schedule — ${editingItem.title}`
                : 'Editor Item Schedule Manual (Jadwal Pelayanan, Doa & Slide)'}
            </DialogTitle>
            <button
              type="button"
              onClick={() => setIsExpanded((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-violet-400/25 bg-[#181136] text-[11px] font-medium text-violet-200 hover:text-white hover:border-violet-400/50 whitespace-nowrap transition-colors"
              title={isExpanded ? 'Kembalikan ukuran normal' : 'Perbesar jendela editor & preview'}
            >
              {isExpanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              {isExpanded ? 'Ukuran Normal' : 'Perbesar Editor'}
            </button>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto pr-1">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* LEFT: FORM / TEXT EDITOR */}
            <div className={`${isExpanded ? 'lg:col-span-6' : 'lg:col-span-7'} space-y-2.5`}>
              <div className="flex flex-wrap gap-1.5">
                {KIND_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = kind === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => applyPresetKind(opt.value)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border whitespace-nowrap transition-all ${
                        active
                          ? 'gw-pill-active text-white border-violet-400/50'
                          : 'border-violet-400/20 bg-[#1A133B]/70 text-violet-200/80 hover:bg-violet-500/15 hover:text-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {opt.label}
                    </button>
                  );
                })}
              </div>

            {/* JUDUL & SUB JUDUL RAPI */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-7 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-medium text-violet-200/80">
                    {kind === 'roster' ? 'Judul Jadwal Ibadah' : 'Judul Utama Slide'}
                  </label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => patchDraftTyp({ titleUppercase: draftTypography.titleUppercase === false })}
                      className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold transition-colors ${
                        draftTypography.titleUppercase !== false
                          ? 'border-violet-400/50 bg-violet-500/25 text-white'
                          : 'border-violet-400/20 bg-[#181136] text-violet-300/75'
                      }`}
                      title="Ganti gaya huruf judul: KAPITAL (AA) vs Normal (Aa)"
                    >
                      {draftTypography.titleUppercase !== false ? 'AA' : 'Aa'}
                    </button>
                    <button
                      type="button"
                      onClick={() => patchDraftTyp({ showTitleDivider: draftTypography.showTitleDivider === false })}
                      className={`px-1.5 py-0.5 rounded border text-[10px] font-medium transition-colors ${
                        draftTypography.showTitleDivider !== false
                          ? 'border-violet-400/50 bg-violet-500/25 text-white'
                          : 'border-violet-400/20 bg-[#181136] text-violet-300/75'
                      }`}
                      title="Tampilkan / sembunyikan garis pemisah di bawah judul"
                    >
                      Garis
                    </button>
                  </div>
                </div>
                <Input
                  value={title}
                  onChange={(e) => {
                    if (kind === 'roster' && rosterInputMode === 'form') {
                      updateRosterFromRows(e.target.value, rosterRows);
                    } else {
                      setTitle(e.target.value);
                    }
                  }}
                  placeholder={kind === 'roster' ? 'Contoh: IBADAH RABU 02-12-2026' : 'Contoh: POIN KHOTBAH'}
                />
              </div>

              <div className="sm:col-span-5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-medium text-violet-200/80">
                    Sub Judul <span className="text-violet-300/55">(Opsional)</span>
                  </label>
                  {slideSubtitle.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSlideSubtitle('')}
                      className="text-[10px] font-medium text-rose-300/90 hover:text-rose-200 hover:underline transition-colors"
                      title="Kosongkan sub judul slide"
                    >
                      Kosongkan
                    </button>
                  )}
                </div>
                <Input
                  value={slideSubtitle}
                  onChange={(e) => setSlideSubtitle(e.target.value)}
                  placeholder="Misal: Yohanes 3:16 / Pdt. ..."
                />
              </div>
            </div>

            {kind === 'roster' ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex rounded-xl border border-violet-400/20 p-0.5 bg-[#0C0820]/90">
                    <button
                      type="button"
                      onClick={() => setRosterInputMode('form')}
                      className={`px-3 py-1 rounded-lg text-[11px] font-medium transition-all ${
                        rosterInputMode === 'form'
                          ? 'bg-violet-600 text-white'
                          : 'text-violet-200/75 hover:text-white'
                      }`}
                    >
                      Form Petugas (Rapi)
                    </button>
                    <button
                      type="button"
                      onClick={() => setRosterInputMode('text')}
                      className={`px-3 py-1 rounded-lg text-[11px] font-medium transition-all ${
                        rosterInputMode === 'text'
                          ? 'bg-violet-600 text-white'
                          : 'text-violet-200/75 hover:text-white'
                      }`}
                    >
                      Mode Teks Cepat
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => updateRosterFromRows(DEFAULT_ROSTER_TITLE, DEFAULT_ROSTER_ROWS.map((r) => ({ ...r })))}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-violet-300 hover:text-white hover:underline"
                  >
                    <Sparkles className="h-3 w-3" /> Isi Contoh Jadwal
                  </button>
                </div>

                {rosterInputMode === 'form' ? (
                  <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                    {rosterRows.map((row, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <Input
                          value={row.role}
                          onChange={(e) => {
                            const next = rosterRows.map((r, i) => (i === idx ? { ...r, role: e.target.value } : r));
                            updateRosterFromRows(title, next);
                          }}
                          placeholder="PERAN (mis. PDT)"
                          className="w-[38%] h-8 text-xs font-semibold uppercase"
                        />
                        <span className="text-violet-300 font-bold">:</span>
                        <Input
                          value={row.person}
                          onChange={(e) => {
                            const next = rosterRows.map((r, i) => (i === idx ? { ...r, person: e.target.value } : r));
                            updateRosterFromRows(title, next);
                          }}
                          placeholder="NAMA PETUGAS"
                          className="flex-1 h-8 text-xs font-medium"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (idx === 0) return;
                            const next = [...rosterRows];
                            [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                            updateRosterFromRows(title, next);
                          }}
                          className="p-1 rounded-lg hover:bg-violet-500/20 text-violet-300/80 hover:text-white"
                          title="Naikkan baris"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (idx >= rosterRows.length - 1) return;
                            const next = [...rosterRows];
                            [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                            updateRosterFromRows(title, next);
                          }}
                          className="p-1 rounded-lg hover:bg-violet-500/20 text-violet-300/80 hover:text-white"
                          title="Turunkan baris"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = rosterRows.filter((_, i) => i !== idx);
                            updateRosterFromRows(title, next.length > 0 ? next : [{ role: '', person: '' }]);
                          }}
                          className="p-1 rounded-lg hover:bg-rose-500/20 text-rose-400"
                          title="Hapus baris"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="w-full h-8 text-xs"
                      onClick={() => updateRosterFromRows(title, [...rosterRows, { role: '', person: '' }])}
                    >
                      <Plus className="h-3.5 w-3.5" /> Tambah Baris Petugas / Doa
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <Textarea
                      rows={5}
                      value={rawContent}
                      onChange={(e) => updateRosterFromText(e.target.value)}
                      placeholder={'IBADAH RABU 02-12-2026\nPDT: D.SIMAMORA\nWL: BUTAR-BUTAR\nMUSIK: MARE-MARE'}
                      className="font-mono text-xs"
                    />
                    <p className="text-[11px] text-violet-200/70">
                      Format: baris pertama = judul ibadah, baris berikutnya <code>PERAN: NAMA</code>. Pisahkan dengan{' '}
                      <code>---</code> untuk multi-slide.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-1.5">
                {kind === 'prayer' && (
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      {
                        label: 'Doa Pembuka',
                        subtitle: 'Mengawali Ibadah',
                        text: 'Mari kita satukan hati menghadap hadirat Tuhan\nMemohon lawatan dan penyertaan Roh Kudus',
                      },
                      { label: "Doa Syafa'at", subtitle: 'Doa Bersama Jemaat', text: DEFAULT_PRAYER_TEXT },
                      {
                        label: 'Doa Persembahan',
                        subtitle: 'Ucapan Syukur',
                        text: 'Ucapan syukur atas berkat dan pemeliharaan Tuhan\nKiranya persembahan ini dipakai bagi kemuliaan nama-Nya',
                      },
                      {
                        label: 'Doa Berkat',
                        subtitle: 'Bilangan 6:24-26',
                        text: 'Tuhan memberkati engkau dan melindungi engkau\nTuhan menyinari engkau dengan wajah-Nya dan memberi engkau damai sejahtera',
                      },
                    ].map((tpl) => (
                      <button
                        key={tpl.label}
                        type="button"
                        onClick={() => {
                          setTitle(tpl.label.toUpperCase());
                          setSlideSubtitle(tpl.subtitle);
                          setRawContent(tpl.text);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-violet-400/20 bg-[#1A133B]/70 text-[11px] text-violet-200 hover:border-violet-400 hover:text-white"
                      >
                        + {tpl.label}
                      </button>
                    ))}
                  </div>
                )}
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-violet-200/75">
                    Isi / Poin Slide <span className="text-violet-300/55">(Kosongkan jika hanya menampilkan Judul &amp; Sub Judul)</span>
                  </label>
                  <Textarea
                    rows={4}
                    value={rawContent}
                    onChange={(e) => setRawContent(e.target.value)}
                    placeholder="Ketik isi poin khotbah, doa, atau pengumuman... (Enter 2x untuk slide baru, kosongkan untuk slide Judul saja)"
                    className="text-xs leading-relaxed"
                  />
                </div>
              </div>
            )}

            {/* CANVA-STYLE CONTEXTUAL TYPOGRAPHY & FONT SIZE STUDIO */}
            <div className="rounded-xl border border-violet-400/30 bg-[#0D0822]/95 p-3 space-y-2.5 shadow-inner">
              {/* Top Row: Layer Switcher Pills + Smart Presets + Default Save */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 rounded-xl border border-violet-400/25 bg-[#160F33] p-0.5">
                  {(
                    [
                      ['title', 'Judul', `${layerFontSizes.title}`],
                      ['subtitle', 'Sub Judul', `${layerFontSizes.subtitle}`],
                      ['body', isRosterKind ? 'Petugas' : 'Isi', `${layerFontSizes.body}`],
                    ] as const
                  ).map(([layerId, label, sizeStr]) => {
                    const active = selectedLayer === layerId;
                    return (
                      <button
                        key={layerId}
                        type="button"
                        onClick={() => handleSelectCanvaLayer(layerId)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all whitespace-nowrap ${
                          active
                            ? 'bg-violet-600 text-white shadow-sm'
                            : 'text-violet-200/75 hover:bg-violet-500/15 hover:text-white'
                        }`}
                      >
                        <span>{label}</span>
                        <span
                          className={`font-mono text-[10px] tabular-nums px-1 rounded ${
                            active ? 'bg-black/25 text-violet-100' : 'text-violet-300/65'
                          }`}
                        >
                          {sizeStr}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {scheduleSavedMsg && (
                    <span className="text-[10px] text-emerald-300 font-medium">
                      {scheduleSavedMsg}
                    </span>
                  )}
                  {hasItemOverride && (
                    <button
                      type="button"
                      onClick={() => {
                        setHasItemOverride(false);
                        setScheduleSavedMsg(null);
                        setDraftTypography(loadDefaultScheduleTypography());
                      }}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-violet-400/30 bg-[#181136] text-[10px] text-violet-200 hover:text-white"
                      title="Kembalikan ke setelan Default Schedule (terpisah dari lagu)"
                    >
                      <RotateCcw className="h-2.5 w-2.5" /> Reset
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const saved = saveDefaultScheduleTypography(draftTypography);
                      setDraftTypography(saved);
                      setHasItemOverride(false);
                      setScheduleSavedMsg('Default tersimpan');
                    }}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-emerald-400/35 bg-emerald-600/20 text-[10px] text-emerald-200 hover:bg-emerald-600/35"
                    title="Simpan gaya ini sebagai Default khusus item Schedule (tidak mengubah Tema Default Lagu)"
                  >
                    Simpan Default
                  </button>
                </div>
              </div>

              {/* Canva Main Toolbar Row: Font Family + Exact Numeric Size Stepper (- [84] +) + Bold + AA + Align */}
              <div className="space-y-1.5 rounded-xl border border-violet-400/20 bg-[#150E32] p-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    value={activeLayerFontFamily}
                    onChange={(e) => setActiveLayerFontFamily(e.target.value)}
                    aria-label="Pilih Font Layer Terpilih"
                    title={`Jenis font khusus untuk ${selectedLayer === 'title' ? 'Judul' : selectedLayer === 'subtitle' ? 'Sub Judul' : 'Isi'}`}
                    className="h-8 rounded-lg border border-violet-400/25 bg-[#0C0820] text-violet-50 px-2 text-xs font-medium flex-1 min-w-[125px] max-w-[165px]"
                  >
                    {WORSHIP_FONT_OPTIONS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>

                  {/* Canva-Style Exact px Size Stepper with Direct Numeric Input */}
                  <div className="inline-flex items-center rounded-lg border border-violet-400/35 bg-[#0C0820] overflow-hidden h-8">
                    <button
                      type="button"
                      onClick={() => adjustLayerFontSize(selectedLayer, -4)}
                      className="h-full px-2 text-violet-100 hover:bg-violet-600/35 transition-colors"
                      title={`Perkecil ukuran (-4px)`}
                      aria-label="Perkecil ukuran font"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="number"
                      min={activeLayerLimits.min}
                      max={activeLayerLimits.max}
                      step={2}
                      value={activeLayerSizePx}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (Number.isFinite(val) && val > 0) {
                          setLayerFontPx(selectedLayer, val);
                        }
                      }}
                      aria-label="Ukuran Font Exact (px)"
                      className="w-11 h-full bg-transparent text-center font-mono text-xs font-bold tabular-nums text-white focus:outline-none focus:bg-violet-950/60"
                    />
                    <button
                      type="button"
                      onClick={() => adjustLayerFontSize(selectedLayer, 4)}
                      className="h-full px-2 text-violet-100 hover:bg-violet-600/35 transition-colors"
                      title={`Perbesar ukuran (+4px)`}
                      aria-label="Perbesar ukuran font"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Quick Size Preset Dropdown */}
                  <select
                    value={CANVA_FONT_SIZE_PRESETS.includes(activeLayerSizePx) ? String(activeLayerSizePx) : ''}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v) && v > 0) setLayerFontPx(selectedLayer, v);
                    }}
                    aria-label="Ukuran Cepat"
                    title="Pilih ukuran cepat standar"
                    className="h-8 rounded-lg border border-violet-400/20 bg-[#0C0820] text-violet-200 px-1.5 text-[11px] font-mono tabular-nums"
                  >
                    <option value="">Size</option>
                    {CANVA_FONT_SIZE_PRESETS.filter(
                      (s) => s >= activeLayerLimits.min && s <= activeLayerLimits.max
                    ).map((s) => (
                      <option key={s} value={s}>
                        {s}px
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={toggleActiveLayerBold}
                    className={`h-8 w-8 rounded-lg border text-xs font-extrabold transition-colors ${
                      activeLayerWeight >= 700
                        ? 'border-violet-400/70 bg-violet-600 text-white'
                        : 'border-violet-400/20 bg-[#0C0820] text-violet-200/80 hover:text-white'
                    }`}
                    title="Tebal Huruf (Bold)"
                  >
                    B
                  </button>

                  {selectedLayer === 'title' && (
                    <button
                      type="button"
                      onClick={() => patchDraftTyp({ titleUppercase: draftTypography.titleUppercase === false })}
                      className={`h-8 px-2 rounded-lg border text-[11px] font-bold transition-colors ${
                        draftTypography.titleUppercase !== false
                          ? 'border-violet-400/70 bg-violet-600 text-white'
                          : 'border-violet-400/20 bg-[#0C0820] text-violet-200/80'
                      }`}
                      title="Huruf Besar Semua (AA) vs Normal (Aa)"
                    >
                      {draftTypography.titleUppercase !== false ? 'AA' : 'Aa'}
                    </button>
                  )}

                  <div className="inline-flex items-center rounded-lg border border-violet-400/20 bg-[#0C0820] overflow-hidden h-8 ml-auto">
                    {(
                      [
                        ['left', AlignLeft, 'Rata Kiri'],
                        ['center', AlignCenter, 'Rata Tengah'],
                        ['right', AlignRight, 'Rata Kanan'],
                      ] as const
                    ).map(([al, Icon, label]) => (
                      <button
                        key={al}
                        type="button"
                        onClick={() => patchDraftTyp({ textAlign: al })}
                        title={label}
                        className={`h-full w-7 flex items-center justify-center transition-colors ${
                          draftTypography.textAlign === al
                            ? 'bg-violet-600 text-white'
                            : 'text-violet-300/75 hover:text-white'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-violet-400/15">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10.5px] text-violet-300/75">Efek:</span>
                    <select
                      value={draftTypography.textEffect || 'none'}
                      onChange={(e) => patchDraftTyp({ textEffect: e.target.value as TextEffectStyle })}
                      aria-label="Pilih Efek Teks"
                      className="h-7 rounded-lg border border-violet-400/20 bg-[#0C0820] text-violet-200 px-2 text-[11px]"
                    >
                      {TEXT_EFFECT_OPTIONS.map((ef) => (
                        <option key={ef.id} value={ef.id}>
                          {ef.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {activeLayerIsCustomSize && (
                    <button
                      type="button"
                      onClick={resetActiveLayerToAuto}
                      className="h-7 px-2.5 rounded-lg border border-violet-400/25 bg-[#0C0820] text-[10.5px] font-medium text-violet-200 hover:border-violet-400/60 hover:text-white transition-colors"
                      title="Kembalikan ukuran layer ini ke Auto"
                    >
                      Reset Auto ({selectedLayer === 'title' ? 'Judul' : selectedLayer === 'subtitle' ? 'Sub Judul' : isRosterKind ? 'Petugas' : 'Isi'})
                    </button>
                  )}
                </div>
              </div>

              {/* Direct Slider + Actual Size Feedback for Selected Layer */}
              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                  <span className="text-violet-200/85 font-medium">
                    Skala Cepat{' '}
                    <strong className="text-white">
                      {selectedLayer === 'title' ? 'Judul' : selectedLayer === 'subtitle' ? 'Sub Judul' : isRosterKind ? 'Petugas' : 'Isi'}
                    </strong>
                    {activeLayerClamped && (
                      <span className="ml-2 rounded bg-amber-500/20 border border-amber-400/40 px-1.5 py-0.5 text-[10px] text-amber-200 font-medium">
                        Pas layar: {activeLayerActualPx}px
                      </span>
                    )}
                  </span>
                  <span className="font-mono tabular-nums text-violet-200">
                    {activeLayerSizePx}px
                  </span>
                </div>
                <Slider
                  value={[activeLayerSizePx]}
                  min={activeLayerLimits.min}
                  max={activeLayerLimits.max}
                  step={2}
                  onValueChange={([v]) => setLayerFontPx(selectedLayer, v)}
                />
              </div>

              {/* One-Click Canva Smart Size Presets + Vertical Position + Style Flags */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <div className="flex flex-wrap items-center gap-1">
                  {(
                    [
                      ['compact', 'Kecil'],
                      ['balanced', 'Seimbang'],
                      ['bold', 'Besar'],
                      ['autofit', 'Pas Layar'],
                    ] as const
                  ).map(([pid, plabel]) => (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => handleApplySmartPreset(pid)}
                      className={`inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border text-[10.5px] font-semibold transition-all ${
                        pid === 'autofit'
                          ? 'border-emerald-400/45 bg-emerald-600/20 text-emerald-100 hover:bg-emerald-600/35'
                          : 'border-violet-400/25 bg-[#181136] text-violet-100 hover:bg-violet-600/30 hover:border-violet-400/50'
                      }`}
                    >
                      {pid === 'autofit' && <Wand2 className="h-3 w-3" />}
                      {plabel}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="inline-flex items-center rounded-lg border border-violet-400/25 bg-[#181136] overflow-hidden text-[10px]">
                    {(
                      [
                        ['top', 'Atas'],
                        ['middle', 'Tengah'],
                        ['bottom', 'Bawah'],
                      ] as const
                    ).map(([va, vaLabel], idx) => (
                      <button
                        key={va}
                        type="button"
                        onClick={() => patchDraftTyp({ verticalAlign: va, scheduleOffsetY: 0 })}
                        className={`h-7 px-2 whitespace-nowrap ${idx > 0 ? 'border-l border-violet-400/20' : ''} ${
                          (draftTypography.verticalAlign || 'middle') === va
                            ? 'bg-violet-600 text-white font-semibold'
                            : 'text-violet-300/75 hover:text-white'
                        }`}
                      >
                        {vaLabel}
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex items-center rounded-lg border border-violet-400/25 bg-[#181136] overflow-hidden text-[10.5px]">
                    <button
                      type="button"
                      onClick={() => patchDraftTyp({ textShadow: !draftTypography.textShadow })}
                      className={`h-7 px-2 ${
                        draftTypography.textShadow ? 'bg-violet-500/25 text-violet-100 font-medium' : 'text-violet-300/60'
                      }`}
                    >
                      Shadow
                    </button>
                    <button
                      type="button"
                      onClick={() => patchDraftTyp({ textOutline: !draftTypography.textOutline })}
                      className={`h-7 px-2 border-l border-violet-400/20 ${
                        draftTypography.textOutline ? 'bg-violet-500/25 text-violet-100 font-medium' : 'text-violet-300/60'
                      }`}
                    >
                      Outline
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        patchDraftTyp({
                          textBackgroundOpacity: draftTypography.textBackgroundOpacity > 0 ? 0 : 0.48,
                        })
                      }
                      className={`h-7 px-2 border-l border-violet-400/20 ${
                        draftTypography.textBackgroundOpacity > 0
                          ? 'bg-violet-500/25 text-violet-100 font-medium'
                          : 'text-violet-300/60'
                      }`}
                    >
                      Kotak
                    </button>
                  </div>
                </div>
              </div>

              {/* Warna Target + Swatches */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-violet-400/15">
                <div className="inline-flex items-center rounded-lg border border-violet-400/25 bg-[#181136] overflow-hidden text-[10px]">
                  {(
                    [
                      ['body', isRosterKind ? 'Nama' : 'Isi'],
                      ...(isRosterKind ? ([['role', 'Peran']] as const) : []),
                      ['title', 'Judul'],
                      ['subtitle', 'Sub Judul'],
                    ] as const
                  ).map(([targetId, targetLabel], idx) => (
                    <button
                      key={targetId}
                      type="button"
                      onClick={() => setColorTarget(targetId)}
                      className={`h-7 px-2.5 whitespace-nowrap ${idx > 0 ? 'border-l border-violet-400/20' : ''} ${
                        colorTarget === targetId
                          ? 'bg-violet-600 text-white font-semibold'
                          : 'text-violet-200/75 hover:text-white'
                      }`}
                    >
                      {targetLabel}
                    </button>
                  ))}
                </div>

                <div className="inline-flex items-center gap-1.5 px-2 h-7 rounded-lg border border-violet-400/25 bg-[#181136]">
                  {SCHEDULE_COLOR_SWATCHES.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      onClick={() => setActiveSwatchColor(sw.hex)}
                      title={`Warna: ${sw.label}`}
                      className={`h-4 w-4 rounded-sm border transition-transform ${
                        activeSwatchColor.toUpperCase() === sw.hex
                          ? 'border-violet-400 scale-110 ring-1 ring-violet-400'
                          : 'border-white/30'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    />
                  ))}
                  <input
                    type="color"
                    value={activeSwatchColor.startsWith('#') ? activeSwatchColor : '#FFFFFF'}
                    onChange={(e) => setActiveSwatchColor(e.target.value)}
                    title="Pilih Warna Kustom"
                    aria-label="Pilih Warna Teks Kustom"
                    className="h-4 w-5 cursor-pointer bg-transparent border-0 p-0"
                  />
                </div>
              </div>

              {/* Spacing & Layout Sliders (Clean 5-column grid including Margin Tepi) */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1 border-t border-violet-400/15">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-violet-200/80">
                    <span>Jarak Baris</span>
                    <span className="font-mono tabular-nums text-violet-100">{activeRowGapPx}px</span>
                  </div>
                  <Slider
                    value={[activeRowGapPx]}
                    min={2}
                    max={48}
                    step={2}
                    onValueChange={([v]) => patchDraftTyp({ scheduleRowGapPx: v })}
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-violet-200/80">
                    <span>Jarak Judul</span>
                    <span className="font-mono tabular-nums text-violet-100">{activeHeaderGapPx}px</span>
                  </div>
                  <Slider
                    value={[activeHeaderGapPx]}
                    min={4}
                    max={80}
                    step={2}
                    onValueChange={([v]) => patchDraftTyp({ scheduleHeaderGapPx: v })}
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-violet-200/80">
                    <span>Lebar Area</span>
                    <span className="font-mono tabular-nums text-violet-100">{activeWidthPct}%</span>
                  </div>
                  <Slider
                    value={[activeWidthPct]}
                    min={40}
                    max={100}
                    step={1}
                    onValueChange={([v]) => patchDraftTyp({ maxWidthPct: v })}
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-violet-200/80">
                    <span>Margin Tepi</span>
                    <span className="font-mono tabular-nums text-violet-100">{activeSafePadPct}%</span>
                  </div>
                  <Slider
                    value={[activeSafePadPct]}
                    min={1}
                    max={12}
                    step={0.5}
                    onValueChange={([v]) => patchDraftTyp({ safeAreaPaddingPct: v })}
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-violet-200/80">
                    <span>Gelap Latar</span>
                    <span className="font-mono tabular-nums text-violet-100">{activeOverlayPct}%</span>
                  </div>
                  <Slider
                    value={[activeOverlayPct]}
                    min={0}
                    max={85}
                    step={1}
                    onValueChange={([v]) => patchDraftTyp({ backgroundOverlayOpacity: Number((v / 100).toFixed(2)) })}
                  />
                </div>
              </div>
            </div>

            {/* LATAR BELAKANG SLIDE (Motion / Video / Gambar / Warna) & CATATAN */}
            <div className="rounded-xl border border-violet-400/20 bg-[#0D0822]/75 p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-[11px] font-semibold text-violet-200/85">Latar Belakang Slide</label>
                <div className="inline-flex rounded-lg border border-violet-400/25 bg-[#0A061B] overflow-hidden text-[11px]">
                  {(
                    [
                      ['motion', 'Motion', Sparkles],
                      ['video', 'Video', Film],
                      ['image', 'Gambar', ImageIcon],
                      ['color', 'Warna', Palette],
                    ] as const
                  ).map(([tId, tLabel, TIcon]) => (
                    <button
                      key={tId}
                      type="button"
                      onClick={() => setBackgroundType(tId)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 whitespace-nowrap transition-colors ${
                        backgroundType === tId
                          ? 'bg-violet-600 text-white font-semibold'
                          : 'text-violet-200/75 hover:text-white'
                      }`}
                    >
                      <TIcon className="w-3 h-3" />
                      {tLabel}
                    </button>
                  ))}
                </div>
              </div>

              <input
                ref={bgVideoInputRef}
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => void handleUploadCustomBackground(e, 'video')}
              />
              <input
                ref={bgImageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handleUploadCustomBackground(e, 'image')}
              />

              {backgroundType === 'motion' ? (
                <select
                  value={motionPreset}
                  onChange={(e) => setMotionPreset(e.target.value as MotionBackdropPreset)}
                  aria-label="Preset Motion Latar Schedule"
                  className="w-full h-9 rounded-lg border border-violet-400/25 bg-[#0D0822] px-2.5 text-xs text-white"
                >
                  {MOTION_BACKDROP_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              ) : backgroundType === 'video' ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-violet-200/75">
                      {availableVideos.length > 0
                        ? `Pilih dari ${availableVideos.length} video pustaka atau unggah baru:`
                        : 'Belum ada video di pustaka — unggah video MP4/WebM sebagai latar:'}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={uploadingBg}
                      onClick={() => bgVideoInputRef.current?.click()}
                      className="h-7 px-2.5 text-[11px]"
                    >
                      <Upload className="h-3 w-3" /> {uploadingBg ? 'Mengunggah...' : 'Upload Video'}
                    </Button>
                  </div>

                  {availableVideos.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-[86px] overflow-y-auto pr-1">
                      {availableVideos.map((vid) => {
                        const selected = backgroundType === 'video' && backgroundUrl === vid.url;
                        return (
                          <button
                            key={vid.id}
                            type="button"
                            onClick={() => {
                              setBackgroundType('video');
                              setBackgroundUrl(vid.url);
                            }}
                            className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-left text-[11px] truncate transition-all ${
                              selected
                                ? 'border-violet-400 bg-violet-600/30 text-white'
                                : 'border-violet-400/20 bg-[#150E30] text-violet-200/80 hover:border-violet-400/50 hover:text-white'
                            }`}
                            title={vid.title}
                          >
                            <Film className="h-3.5 w-3.5 shrink-0 text-violet-300" />
                            <span className="truncate">{vid.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : backgroundType === 'color' ? (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="color"
                    value={backgroundColor}
                    onChange={(e) => setBackgroundColor(e.target.value)}
                    className="w-9 h-8 rounded cursor-pointer bg-transparent border border-violet-400/30"
                  />
                  {DARK_BG_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setBackgroundColor(hex)}
                      className={`h-7 w-7 rounded-lg border transition-transform ${
                        backgroundColor.toUpperCase() === hex.toUpperCase()
                          ? 'border-violet-400 scale-105 ring-1 ring-violet-400'
                          : 'border-white/20'
                      }`}
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                  <span className="text-xs font-mono text-violet-200 ml-1">{backgroundColor}</span>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-violet-200/75">Pilih preset gambar atau unggah foto sendiri:</span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={uploadingBg}
                      onClick={() => bgImageInputRef.current?.click()}
                      className="h-7 px-2.5 text-[11px]"
                    >
                      <Upload className="h-3 w-3" /> {uploadingBg ? 'Mengunggah...' : 'Upload Gambar'}
                    </Button>
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-[88px] overflow-y-auto pr-1">
                    {BACKGROUND_CHOICES.map((bg) => (
                      <button
                        key={bg.url}
                        type="button"
                        onClick={() => {
                          setBackgroundType('image');
                          setBackgroundUrl(bg.url);
                        }}
                        className={`relative h-10 rounded-lg overflow-hidden border-2 transition-all ${
                          backgroundUrl === bg.url
                            ? 'border-violet-400 ring-1 ring-violet-400'
                            : 'border-violet-400/25 opacity-80 hover:opacity-100'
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
                        onClick={() => {
                          setBackgroundType('image');
                          setBackgroundUrl(img.url);
                        }}
                        className={`relative h-10 rounded-lg overflow-hidden border-2 transition-all ${
                          backgroundUrl === img.url
                            ? 'border-violet-400 ring-1 ring-violet-400'
                            : 'border-violet-400/25 opacity-80 hover:opacity-100'
                        }`}
                        title={img.title}
                      >
                        <img src={img.thumbnailUrl || img.url} alt={img.title} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {uploadStatusMsg && (
                <p className="text-[11px] text-emerald-300">{uploadStatusMsg}</p>
              )}

              <div className="pt-1 border-t border-violet-400/15 flex items-center gap-2">
                <label className="text-[11px] font-medium text-violet-200/75 whitespace-nowrap">Catatan Stage</label>
                <Input
                  value={operatorNotes}
                  onChange={(e) => setOperatorNotes(e.target.value)}
                  placeholder="Opsional, tampil di Stage Display"
                  className="h-8 text-xs flex-1"
                />
              </div>
            </div>
          </div>

          {/* RIGHT: INTERACTIVE CANVA-STYLE 16:9 PROJECTOR CANVAS */}
          <div className={`${isExpanded ? 'lg:col-span-6' : 'lg:col-span-5'} flex flex-col justify-between space-y-3 lg:sticky lg:top-0 lg:self-start`}>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                  <MousePointerClick className="h-3.5 w-3.5 text-violet-400" />
                  Kanvas Interaktif (16:9)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowCanvaGuides((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10.5px] font-medium transition-colors ${
                      showCanvaGuides
                        ? 'border-violet-400/50 bg-violet-500/20 text-violet-100'
                        : 'border-violet-400/20 bg-[#0D0822] text-violet-300/75 hover:text-white'
                    }`}
                    title={showCanvaGuides ? 'Sembunyikan garis bantu untuk preview bersih' : 'Tampilkan garis bantu & handle resize'}
                  >
                    {showCanvaGuides ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                    {showCanvaGuides ? 'Garis Bantu' : 'Bersih'}
                  </button>
                  {activeOffsetYPx !== 0 && (
                    <button
                      type="button"
                      onClick={() => patchDraftTyp({ scheduleOffsetY: 0 })}
                      className="rounded-lg border border-fuchsia-400/40 bg-fuchsia-500/15 px-2 py-0.5 text-[10px] font-mono text-fuchsia-200 hover:bg-fuchsia-500/25"
                      title="Kembalikan posisi vertikal ke tengah"
                    >
                      Y:0
                    </button>
                  )}
                  <span className="text-[11px] font-mono text-violet-300 tabular-nums">
                    {generatedSlides.length} slide
                  </span>
                </div>
              </div>

              <ScheduleCanvaStage
                slide={activePreviewSlide}
                peerSlides={generatedSlides}
                nextSlideText={
                  generatedSlides[Math.min(previewIdx + 1, generatedSlides.length - 1)]?.text || null
                }
                backgroundType={backgroundType}
                backgroundUrl={
                  backgroundType === 'image' || backgroundType === 'video' ? backgroundUrl : undefined
                }
                motionPreset={backgroundType === 'motion' ? motionPreset : undefined}
                backgroundColor={backgroundType === 'color' ? backgroundColor : undefined}
                typography={draftTypography}
                scale={isExpanded ? 0.25 : 0.185}
                selectedLayer={selectedLayer}
                onSelectLayer={handleSelectCanvaLayer}
                showGuides={showCanvaGuides}
                layerFontSizes={layerFontSizes}
                layerClamped={layerClamped}
                actualLayerDesignPx={actualLayerDesignPx}
                onResizeLayerFont={setLayerFontPx}
                onChangeOffsetY={(nextY) => patchDraftTyp({ scheduleOffsetY: nextY })}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-violet-200/75">
                <span>
                  Klik <strong>Judul</strong>, <strong>Sub Judul</strong>, atau <strong>Isi</strong> di kanvas, lalu tarik sudut untuk ubah ukuran.
                </span>
              </div>

              {generatedSlides.length > 1 && (
                <div className="flex flex-wrap gap-1">
                  {generatedSlides.map((sl, i) => (
                    <button
                      key={sl.id}
                      type="button"
                      onClick={() => setPreviewIdx(i)}
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono transition-all ${
                        previewIdx === i
                          ? 'bg-violet-600 text-white'
                          : 'bg-[#181136] border border-violet-400/20 text-violet-200/80'
                      }`}
                    >
                      Slide {i + 1}
                    </button>
                  ))}
                </div>
              )}

              <p className="text-[11px] text-violet-200/60 leading-relaxed">
                Editor Schedule terpisah penuh dari Tema Default Lagu — perubahan font, ukuran, warna, atau posisi tidak memengaruhi lagu.
              </p>
            </div>
          </div>
        </div>
        </div>

        <div className="shrink-0 flex flex-wrap justify-end gap-2 pt-3 mt-2 border-t border-violet-400/20">
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => void handleSubmit(false)}>
            {editingItem ? 'Simpan Perubahan' : 'Tambah ke Schedule'}
          </Button>
          <Button type="button" variant="live" size="sm" onClick={() => void handleSubmit(true)}>
            <Send className="h-3.5 w-3.5" /> Simpan &amp; Live
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
