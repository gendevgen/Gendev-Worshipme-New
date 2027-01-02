import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type {
  MediaItem,
  MotionBackdropPreset,
  MotionEngineConfig,
  SlideContent,
  Song,
  SongSectionLayoutKey,
  TypographyConfig,
  TypographyStyleId,
  WorshipTheme,
} from '@/src/types';
import {
  DEFAULT_IMAGE_MOTION_URL,
  getMotionPresetDefaults,
  isMotionEngine2Preset,
  resolveMotionEngineConfig,
} from '@/src/components/MotionCanvasRenderer';
import { useWorshipStore } from '@/src/stores/useWorshipStore';
import { api } from '@/src/services/api';
import { isTauriDesktop, saveFileToTauriStorage } from '@/src/services/platform';
import { savePersistentMediaFromFile } from '@/src/utils/persistentMediaDb';
import {
  EXAMPLE_THEME_LYRICS,
  computeOptimalFitPatchForSlide,
  computeSlideAwareLayout,
  generateSlidesFromLyrics,
  resolveDesignResolution,
  splitLongStanzasSmartly,
} from '@/src/utils/dynamicLyrics';
import { TYPOGRAPHY_STYLE_LIBRARY } from '@/src/utils/typographyLibrary';
import { isVipFourEffect, isVipFourTheme } from '@/src/utils/vipFourThemes';
import {
  downloadThemeJsonFile,
  exportThemeToJson,
  parseImportedThemesJson,
} from '@/src/utils/themePortability';
import {
  applyLayoutPresetToTypography,
  buildCompatibleThemePayload,
  createHistoryStack,
  deepClone,
  findBuiltInDefaultTheme,
  mergeThemeStyleKeepingLayout,
  pushHistoryState,
  readSongForUnifiedEditor,
  readThemeForUnifiedEditor,
  redoHistoryState,
  undoHistoryState,
  type HistoryStack,
} from '@/src/utils/unifiedEditorAdapter';
import { preloadThemeAssets } from '@/src/utils/themeAssetPreloader';
import {
  SECTION_PREVIEW_SAMPLES,
  detectSlideSectionKey,
} from '@/src/utils/sectionLayout';
import { UnifiedEditorTopBar, type UnifiedEditorMode } from './editor/UnifiedEditorTopBar';
import {
  UnifiedEditorLeftSidebar,
  type LeftSidebarTabId,
} from './editor/UnifiedEditorLeftSidebar';
import {
  UnifiedEditorCanvasStage,
  type UnifiedLayerId,
} from './editor/UnifiedEditorCanvasStage';
import { UnifiedEditorRightInspector } from './editor/UnifiedEditorRightInspector';

const DEFAULT_SAMPLE_LYRICS = EXAMPLE_THEME_LYRICS;

interface EditorSnapshot {
  theme: WorshipTheme;
  motionConfig: MotionEngineConfig;
  song: Song | null;
}

export interface UnifiedVisualEditorModalProps {
  open: boolean;
  initialMode: UnifiedEditorMode;
  initialTheme?: WorshipTheme | null;
  initialSong?: Song | null;
  allThemes: WorshipTheme[];
  mediaItems: MediaItem[];
  onClose: () => void;
  onSaveTheme: (theme: WorshipTheme, setAsDefaultAll: boolean) => Promise<void> | void;
  onSaveSong?: (song: Song, slides: SlideContent[], appliedTheme?: WorshipTheme) => Promise<void> | void;
  onDeleteTheme?: (themeId: string) => Promise<void> | void;
  onResetBuiltInTheme?: (themeId: string) => Promise<void> | void;
  onOpenAiThemeStudio?: () => void;
  onNotify?: (msg: string) => void;
}

export function UnifiedVisualEditorModal({
  open,
  initialMode,
  initialTheme,
  initialSong,
  allThemes,
  mediaItems,
  onClose,
  onSaveTheme,
  onSaveSong,
  onDeleteTheme,
  onResetBuiltInTheme,
  onOpenAiThemeStudio,
  onNotify,
}: UnifiedVisualEditorModalProps) {
  const { settings } = useWorshipStore();
  const [mode, setMode] = useState<UnifiedEditorMode>(initialMode);
  const [leftTab, setLeftTab] = useState<LeftSidebarTabId>(
    initialMode === 'song' ? 'content' : 'layout'
  );
  const [originalTheme, setOriginalTheme] = useState<WorshipTheme | null>(null);
  const [originalSong, setOriginalSong] = useState<Song | null>(null);

  const [history, setHistory] = useState<HistoryStack<EditorSnapshot>>(() => {
    const t = readThemeForUnifiedEditor(initialTheme);
    const mc = resolveMotionEngineConfig(
      isMotionEngine2Preset(t.motionPreset) ? t.motionPreset : 'prism_immersive',
      t.motionConfig
    );
    return createHistoryStack<EditorSnapshot>({
      theme: t,
      motionConfig: mc,
      song: readSongForUnifiedEditor(initialSong),
    });
  });

  const [sampleLyrics, setSampleLyrics] = useState(DEFAULT_SAMPLE_LYRICS);
  const [slideIndex, setSlideIndex] = useState(0);
  const [previewSectionKey, setPreviewSectionKey] = useState<SongSectionLayoutKey | null>(null);
  const [previewResolution, setPreviewResolution] = useState<string>(
    settings.display.projectorResolution || '1920x1080'
  );
  const [zoomPct, setZoomPct] = useState(100);
  const [showGrid, setShowGrid] = useState(false);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [previewOnly, setPreviewOnly] = useState(false);
  const [motionPaused, setMotionPaused] = useState(false);
  const [animNonce, setAnimNonce] = useState(0);
  const [selectedLayers, setSelectedLayers] = useState<UnifiedLayerId[]>(['primary']);
  const [lockedLayers, setLockedLayers] = useState<Partial<Record<UnifiedLayerId, boolean>>>({});
  const [hiddenLayers, setHiddenLayers] = useState<Partial<Record<UnifiedLayerId, boolean>>>({});
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [inlineMsg, setInlineMsg] = useState<string | null>(null);

  const showMsg = useCallback(
    (msg: string) => {
      setInlineMsg(msg);
      onNotify?.(msg);
    },
    [onNotify]
  );

  useEffect(() => {
    if (!inlineMsg) return;
    const t = window.setTimeout(() => setInlineMsg(null), 3200);
    return () => window.clearTimeout(t);
  }, [inlineMsg]);

  // Initialize cleanly on open (never mutates original stored data)
  useEffect(() => {
    if (!open) return;
    const t = readThemeForUnifiedEditor(initialTheme);
    const mc = resolveMotionEngineConfig(
      isMotionEngine2Preset(t.motionPreset) ? t.motionPreset : 'prism_immersive',
      t.motionConfig
    );
    const s = readSongForUnifiedEditor(initialSong);
    setOriginalTheme(initialTheme ? deepClone(initialTheme) : null);
    setOriginalSong(initialSong ? deepClone(initialSong) : null);
    setMode(initialMode);
    setLeftTab(initialMode === 'song' ? 'content' : isVipFourTheme(t) ? 'assets' : 'layout');
    setHistory(createHistoryStack({ theme: t, motionConfig: mc, song: s }));
    setSlideIndex(0);
    setPreviewSectionKey(null);
    setIsDirty(false);
    setPreviewOnly(false);
    setLockedLayers({});
    setHiddenLayers({});
    setSelectedLayers(isVipFourEffect(t.typography.textEffect) ? ['vip_line1'] : ['primary']);

    setSampleLyrics(DEFAULT_SAMPLE_LYRICS);
  }, [open, initialMode, initialTheme, initialSong]);

  const snapshot = history.present;
  const theme = snapshot.theme;
  const motionConfig = snapshot.motionConfig;
  const songDraft = snapshot.song;
  const isVip = isVipFourEffect(theme.typography.textEffect) || Boolean(theme.isVip);

  useEffect(() => {
    if (!open) return;
    preloadThemeAssets(theme);
  }, [open, theme.id, theme.backgroundUrl, theme.typography.fontFamily, theme.typography.textEffect]);

  const mutateSnapshot = useCallback(
    (updater: (prev: EditorSnapshot) => EditorSnapshot, recordHistory = true) => {
      setIsDirty(true);
      setHistory((prev) => {
        const next = updater(prev.present);
        if (recordHistory) return pushHistoryState(prev, next);
        return { ...prev, present: next };
      });
    },
    []
  );

  const handleCommitHistorySnapshot = useCallback(() => {
    setHistory((prev) => ({
      ...prev,
      past: [...prev.past.slice(-39), deepClone(prev.present)],
      future: [],
    }));
  }, []);

  const handleUpdateTheme = useCallback(
    (patch: Partial<WorshipTheme>, recordHistory = true) => {
      mutateSnapshot(
        (prev) => ({
          ...prev,
          theme: { ...prev.theme, ...patch },
        }),
        recordHistory
      );
    },
    [mutateSnapshot]
  );

  const handleUpdateTypography = useCallback(
    (patch: Partial<TypographyConfig>, recordHistory = true) => {
      mutateSnapshot(
        (prev) => {
          const nextTyp: TypographyConfig = { ...prev.theme.typography, ...patch };
          const switchedToVip =
            patch.textEffect && isVipFourEffect(patch.textEffect) && !isVipFourEffect(prev.theme.typography.textEffect);
          if (switchedToVip) {
            setSelectedLayers(['vip_line1']);
          }
          return {
            ...prev,
            theme: {
              ...prev.theme,
              isVip: isVipFourEffect(nextTyp.textEffect) ? true : prev.theme.isVip,
              typography: nextTyp,
            },
          };
        },
        recordHistory
      );
    },
    [mutateSnapshot]
  );

  const handleUpdateMotionConfig = useCallback(
    (patch: Partial<MotionEngineConfig>, recordHistory = true) => {
      mutateSnapshot(
        (prev) => ({
          ...prev,
          motionConfig: { ...prev.motionConfig, ...patch },
        }),
        recordHistory
      );
    },
    [mutateSnapshot]
  );

  const handleUpdateSongDraft = useCallback(
    (patch: Partial<Song>) => {
      mutateSnapshot((prev) => {
        if (!prev.song) return prev;
        return { ...prev, song: { ...prev.song, ...patch } };
      }, true);
    },
    [mutateSnapshot]
  );

  const handleUndo = useCallback(() => {
    setHistory((prev) => undoHistoryState(prev));
    setIsDirty(true);
  }, []);

  const handleRedo = useCallback(() => {
    setHistory((prev) => redoHistoryState(prev));
    setIsDirty(true);
  }, []);

  // Lock body scroll & wire keyboard shortcuts (Esc, Undo/Redo, Arrow nudge)
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !isInput) {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !isInput) {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (isInput || previewOnly) return;

      const step = e.shiftKey ? 5 : 1;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        const activeLayer = selectedLayers[0];
        if (!activeLayer || lockedLayers[activeLayer] || activeLayer === 'background' || activeLayer === 'overlay') {
          return;
        }
        e.preventDefault();
        if (isVip) {
          const dx = e.key === 'ArrowLeft' ? -step * 8 : e.key === 'ArrowRight' ? step * 8 : 0;
          const dy = e.key === 'ArrowUp' ? -step * 8 : e.key === 'ArrowDown' ? step * 8 : 0;
          const clampX = (v: number) => Math.min(900, Math.max(-900, v));
          const clampY = (v: number) => Math.min(500, Math.max(-500, v));
          const moveBoth =
            selectedLayers.includes('vip_line1') && selectedLayers.includes('vip_line2');
          if (moveBoth) {
            handleUpdateTypography({
              vipLine1OffsetX: clampX((theme.typography.vipLine1OffsetX ?? 0) + dx),
              vipLine1OffsetY: clampY((theme.typography.vipLine1OffsetY ?? 0) + dy),
              vipLine2OffsetX: clampX((theme.typography.vipLine2OffsetX ?? 0) + dx),
              vipLine2OffsetY: clampY((theme.typography.vipLine2OffsetY ?? 0) + dy),
            });
          } else if (activeLayer === 'vip_line2') {
            handleUpdateTypography({
              vipLine2OffsetX: clampX((theme.typography.vipLine2OffsetX ?? 0) + dx),
              vipLine2OffsetY: clampY((theme.typography.vipLine2OffsetY ?? 0) + dy),
            });
          } else {
            handleUpdateTypography({
              vipLine1OffsetX: clampX((theme.typography.vipLine1OffsetX ?? 0) + dx),
              vipLine1OffsetY: clampY((theme.typography.vipLine1OffsetY ?? 0) + dy),
            });
          }
          return;
        }
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        handleUpdateTypography({
          offsetX: Math.min(30, Math.max(-30, (theme.typography.offsetX ?? 0) + dx)),
          offsetY: Math.min(30, Math.max(-30, (theme.typography.offsetY ?? 0) + dy)),
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [
    open,
    onClose,
    handleUndo,
    handleRedo,
    previewOnly,
    selectedLayers,
    lockedLayers,
    isVip,
    theme.typography.offsetX,
    theme.typography.offsetY,
    theme.typography.vipLine1OffsetX,
    theme.typography.vipLine1OffsetY,
    theme.typography.vipLine2OffsetX,
    theme.typography.vipLine2OffsetY,
    handleUpdateTypography,
  ]);

  const designDims = useMemo(() => resolveDesignResolution(previewResolution), [previewResolution]);

  const activeLyricsSource =
    mode === 'song' && songDraft ? songDraft.rawLyrics || '' : sampleLyrics;

  const slides: SlideContent[] = useMemo(() => {
    const generated = generateSlidesFromLyrics(
      activeLyricsSource || DEFAULT_SAMPLE_LYRICS,
      theme.typography.displayMode,
      theme.typography.longTextPolicy
    );
    const list: SlideContent[] =
      generated.length > 0
        ? generated
        : [
            {
              id: 'unified-fallback',
              label: 'Preview',
              text: activeLyricsSource.trim() || 'Dari semula tlah Kau tetapkan\nHidupku dalam tanganMu dalam rencanaMu Tuhan',
              lines: [activeLyricsSource.trim() || 'Dari semula tlah Kau tetapkan\nHidupku dalam tanganMu dalam rencanaMu Tuhan'],
            },
          ];

    return list.map((s) => ({
      ...s,
      backgroundType: theme.backgroundType,
      backgroundUrl:
        theme.backgroundType === 'image' || theme.backgroundType === 'video'
          ? theme.backgroundUrl
          : undefined,
      backgroundColor: theme.backgroundColor,
      motionPreset: theme.backgroundType === 'motion' ? theme.motionPreset : 'none',
      motionConfig:
        theme.backgroundType === 'motion' && isMotionEngine2Preset(theme.motionPreset)
          ? motionConfig
          : undefined,
      customMotionPalette:
        theme.backgroundType === 'motion' && !isMotionEngine2Preset(theme.motionPreset)
          ? theme.customMotionPalette
          : undefined,
    }));
  }, [
    activeLyricsSource,
    theme.typography.displayMode,
    theme.typography.longTextPolicy,
    theme.backgroundType,
    theme.backgroundUrl,
    theme.backgroundColor,
    theme.motionPreset,
    theme.customMotionPalette,
    motionConfig,
  ]);

  const safeSlideIdx = Math.min(Math.max(0, slideIndex), Math.max(0, slides.length - 1));
  const previewSlideOverride = useMemo<SlideContent | null>(() => {
    if (!previewSectionKey) return null;
    const matched = slides.find((s) => detectSlideSectionKey(s) === previewSectionKey);
    if (matched) return matched;
    const baseSample = SECTION_PREVIEW_SAMPLES[previewSectionKey];
    return {
      ...baseSample,
      backgroundType: theme.backgroundType,
      backgroundUrl:
        theme.backgroundType === 'image' || theme.backgroundType === 'video'
          ? theme.backgroundUrl
          : undefined,
      backgroundColor: theme.backgroundColor,
      motionPreset: theme.backgroundType === 'motion' ? theme.motionPreset : 'none',
      motionConfig:
        theme.backgroundType === 'motion' && isMotionEngine2Preset(theme.motionPreset)
          ? motionConfig
          : undefined,
      customMotionPalette:
        theme.backgroundType === 'motion' && !isMotionEngine2Preset(theme.motionPreset)
          ? theme.customMotionPalette
          : undefined,
    };
  }, [
    previewSectionKey,
    slides,
    theme.backgroundType,
    theme.backgroundUrl,
    theme.backgroundColor,
    theme.motionPreset,
    theme.customMotionPalette,
    motionConfig,
  ]);
  const activeSlide = previewSlideOverride || slides[safeSlideIdx] || slides[0];

  const computedLayout = useMemo(() => {
    if (!activeSlide) {
      return { fontSize: theme.typography.maxFontSize, overflowsMinFont: false };
    }
    return computeSlideAwareLayout(
      activeSlide.text || '',
      activeSlide,
      slides,
      (s) => s.text || '',
      theme.typography,
      designDims.width,
      designDims.height
    );
  }, [activeSlide, slides, theme.typography, designDims.width, designDims.height]);

  const activeRawLines = (activeSlide?.text || '')
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const activeWordCount = (activeSlide?.text || '').trim().split(/\s+/).filter(Boolean).length;
  const suggestSplit =
    activeRawLines.length >= 3 ||
    activeWordCount >= 14 ||
    ('lines' in computedLayout && Array.isArray(computedLayout.lines) && computedLayout.lines.length >= 4);

  const handleFitToMargin = useCallback(() => {
    const patch = computeOptimalFitPatchForSlide(
      activeSlide?.text || '',
      theme.typography,
      designDims,
      slides
    );
    handleUpdateTypography(patch);
    showMsg('Teks & ukuran disesuaikan bersih ke dalam batas margin aman.');
  }, [activeSlide?.text, theme.typography, designDims, slides, handleUpdateTypography, showMsg]);

  const handleSmartSplitLyrics = useCallback(() => {
    const source = mode === 'song' && songDraft ? songDraft.rawLyrics || '' : sampleLyrics;
    const res = splitLongStanzasSmartly(source);
    if (!res.changed) {
      showMsg('Susunan bait lirik sudah ringkas (maksimal 2 baris per slide).');
      return;
    }
    if (mode === 'song' && songDraft) {
      handleUpdateSongDraft({ rawLyrics: res.lyrics });
    } else {
      setSampleLyrics(res.lyrics);
    }
    setSlideIndex(0);
    showMsg(`${res.splitCount} bait panjang berhasil dipecah rapi per 2 baris.`);
  }, [mode, songDraft, sampleLyrics, handleUpdateSongDraft, showMsg]);

  if (!open || typeof document === 'undefined') return null;

  const handleSelectLayer = (layer: UnifiedLayerId, multi = false) => {
    setSelectedLayers((prev) => {
      if (multi) {
        return prev.includes(layer)
          ? prev.length > 1
            ? prev.filter((l) => l !== layer)
            : prev
          : [...prev, layer];
      }
      return [layer];
    });
  };

  const handleToggleLockLayer = (layer: UnifiedLayerId) => {
    setLockedLayers((prev) => ({ ...prev, [layer]: !prev[layer] }));
  };

  const handleToggleHideLayer = (layer: UnifiedLayerId) => {
    const nextHidden = !hiddenLayers[layer];
    setHiddenLayers((prev) => ({ ...prev, [layer]: nextHidden }));
    if (layer === 'vip_line1') {
      handleUpdateTypography({ vipHideLine1: nextHidden });
    } else if (layer === 'vip_line2') {
      handleUpdateTypography({ vipHideLine2: nextHidden });
    } else if (layer === 'primary') {
      handleUpdateTypography({
        customLayoutZones: {
          ...(theme.typography.customLayoutZones || {}),
          [theme.typography.displayMode]: {
            ...(theme.typography.customLayoutZones?.[theme.typography.displayMode] || {}),
            visible: !nextHidden,
          },
        },
      });
    } else if (layer === 'overlay') {
      handleUpdateTypography({ backgroundOverlayOpacity: nextHidden ? 0 : 0.35 });
    }
  };

  const handleSelectMotion2Preset = (presetId: MotionBackdropPreset) => {
    const defaults = isMotionEngine2Preset(presetId)
      ? getMotionPresetDefaults(presetId)
      : motionConfig;
    const hasCustomBase =
      motionConfig.baseMediaType &&
      motionConfig.baseMediaType !== 'none' &&
      Boolean(motionConfig.baseMediaUrl) &&
      motionConfig.baseMediaUrl !== DEFAULT_IMAGE_MOTION_URL;

    mutateSnapshot((prev) => ({
      ...prev,
      theme: {
        ...prev.theme,
        backgroundType: 'motion',
        motionPreset: presetId,
        customMotionPalette: undefined,
      },
      motionConfig: hasCustomBase
        ? {
            ...defaults,
            baseMediaType: motionConfig.baseMediaType,
            baseMediaUrl: motionConfig.baseMediaUrl,
            imageMotionStyle: motionConfig.imageMotionStyle || 'ken_burns',
            canvasOverlayOpacity: presetId === 'image_motion' ? 0.2 : 0.72,
          }
        : defaults,
    }));
  };

  const handleApplyLayoutPreset = (presetId: string) => {
    const nextTyp = applyLayoutPresetToTypography(theme.typography, presetId, theme.typography.displayMode);
    handleUpdateTypography(nextTyp);
    showMsg('Preset layout diterapkan tanpa mengubah gaya visual tema.');
  };

  const handleSwitchThemeVisual = (nextTheme: WorshipTheme, preserveLayout = false) => {
    preloadThemeAssets(nextTheme);
    const preparedRaw = readThemeForUnifiedEditor(nextTheme);
    const prepared = preserveLayout
      ? mergeThemeStyleKeepingLayout(theme, preparedRaw)
      : preparedRaw;
    const mc = resolveMotionEngineConfig(
      isMotionEngine2Preset(prepared.motionPreset) ? prepared.motionPreset : 'prism_immersive',
      prepared.motionConfig
    );
    mutateSnapshot((prev) => ({
      ...prev,
      theme: prepared,
      motionConfig: mc,
    }));
    setSelectedLayers(isVipFourEffect(prepared.typography.textEffect) ? ['vip_line1'] : ['primary']);
    showMsg(
      preserveLayout
        ? `Gaya visual "${nextTheme.name}" diterapkan (layout dipertahankan).`
        : `Tema "${prepared.name}" diterapkan.`
    );
  };

  const handleApplyTypographyStyle = (styleId: TypographyStyleId) => {
    const found = TYPOGRAPHY_STYLE_LIBRARY.find((s) => s.id === styleId);
    if (!found) return;
    handleUpdateTypography({ ...found.patch, typographyStyleId: styleId });
    setAnimNonce((n) => n + 1);
    showMsg(`Gaya tipografi "${found.name}" diterapkan.`);
  };

  const persistLocalMediaFile = async (file: File): Promise<{ url: string; isVideo: boolean }> => {
    const isVideo =
      file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogv)$/i.test(file.name);
    const persisted = await savePersistentMediaFromFile(file);
    let finalUrl = persisted.ref;

    if (isTauriDesktop()) {
      try {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('read failed'));
          reader.readAsDataURL(file);
        });
        const b64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
        const savedPath = await saveFileToTauriStorage('themes', file.name, b64);
        if (savedPath) finalUrl = savedPath;
      } catch {
        // fallback to IndexedDB ref
      }
    } else if (file.size <= 14 * 1024 * 1024) {
      try {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('read failed'));
          reader.readAsDataURL(file);
        });
        const b64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
        const uploaded = await api.uploadMedia({
          filename: file.name,
          title: file.name,
          category: isVideo ? 'Videos' : 'Worship Backgrounds',
          mediaType: isVideo ? 'video' : 'image',
          mimeType: file.type || (isVideo ? 'video/mp4' : 'image/jpeg'),
          dataBase64: b64,
          folder: 'Themes',
        });
        if (uploaded?.url) finalUrl = uploaded.url;
      } catch {
        // offline fallback
      }
    }
    return { url: finalUrl, isVideo };
  };

  const handleUploadBgFile = async (
    file: File,
    target: 'background' | 'motion_base' | 'pure_motion'
  ) => {
    setUploading(true);
    try {
      const { url, isVideo } = await persistLocalMediaFile(file);
      if (target === 'background') {
        handleUpdateTheme({
          backgroundType: isVideo ? 'video' : 'image',
          backgroundUrl: url,
        });
        showMsg(`Latar "${file.name}" diterapkan.`);
      } else {
        const activePreset = isMotionEngine2Preset(theme.motionPreset)
          ? theme.motionPreset
          : 'image_motion';
        mutateSnapshot((prev) => ({
          ...prev,
          theme: { ...prev.theme, backgroundType: 'motion', motionPreset: activePreset },
          motionConfig: {
            ...prev.motionConfig,
            baseMediaType: isVideo ? 'video' : 'image',
            baseMediaUrl: url,
            imageMotionStyle: prev.motionConfig.imageMotionStyle || 'ken_burns',
            canvasOverlayOpacity: activePreset === 'image_motion' ? 0.15 : 0.7,
          },
        }));
        showMsg(`Media "${file.name}" dipasang pada Motion Engine.`);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleExportJson = () => {
    const payload = buildCompatibleThemePayload(theme, {
      motionConfigOverride: isMotionEngine2Preset(theme.motionPreset) ? motionConfig : null,
      preserveOriginalUnknown: originalTheme,
    });
    downloadThemeJsonFile(payload.name, exportThemeToJson(payload));
    showMsg(`Tema "${payload.name}" diekspor ke JSON.`);
  };

  const handleImportJsonFile = async (file: File) => {
    try {
      const raw = await file.text();
      const parsed = parseImportedThemesJson(raw);
      const first = readThemeForUnifiedEditor(parsed[0]);
      const mc = resolveMotionEngineConfig(
        isMotionEngine2Preset(first.motionPreset) ? first.motionPreset : 'prism_immersive',
        first.motionConfig
      );
      mutateSnapshot((prev) => ({ ...prev, theme: first, motionConfig: mc }));
      showMsg(`Berhasil memuat tema "${first.name}".`);
    } catch (err) {
      showMsg(err instanceof Error ? err.message : 'File JSON tema tidak valid.');
    }
  };

  const handleRestoreDefault = async () => {
    const builtIn = findBuiltInDefaultTheme(theme.id);
    if (builtIn) {
      const mc = resolveMotionEngineConfig(
        isMotionEngine2Preset(builtIn.motionPreset) ? builtIn.motionPreset : 'prism_immersive',
        builtIn.motionConfig
      );
      mutateSnapshot((prev) => ({
        ...prev,
        theme: builtIn,
        motionConfig: mc,
        song: originalSong ? deepClone(originalSong) : prev.song,
      }));
      if (onResetBuiltInTheme) {
        await onResetBuiltInTheme(builtIn.id);
      }
      setIsDirty(false);
      showMsg('Pengaturan dikembalikan ke bawaan asli.');
      return;
    }

    if (originalTheme || originalSong) {
      const restoredTheme = readThemeForUnifiedEditor(originalTheme);
      const mc = resolveMotionEngineConfig(
        isMotionEngine2Preset(restoredTheme.motionPreset)
          ? restoredTheme.motionPreset
          : 'prism_immersive',
        restoredTheme.motionConfig
      );
      mutateSnapshot(() => ({
        theme: restoredTheme,
        motionConfig: mc,
        song: originalSong ? deepClone(originalSong) : null,
      }));
      setIsDirty(false);
      showMsg('Perubahan dibatalkan, kembali ke pengaturan sebelum diedit.');
    }
  };

  const handleSave = async (asNew = false, setAsDefaultAll = false) => {
    setSaving(true);
    try {
      const builtTheme = buildCompatibleThemePayload(theme, {
        asNewCopy: asNew,
        motionConfigOverride:
          theme.backgroundType === 'motion' && isMotionEngine2Preset(theme.motionPreset)
            ? motionConfig
            : null,
        preserveOriginalUnknown: originalTheme,
      });

      if (mode === 'song' && songDraft && onSaveSong && !asNew) {
        const nextSlides = generateSlidesFromLyrics(
          songDraft.rawLyrics || '',
          builtTheme.typography.displayMode,
          builtTheme.typography.longTextPolicy
        );
        await onSaveSong(songDraft, nextSlides, builtTheme);
        if (isDirty) {
          await onSaveTheme(builtTheme, false);
        }
        setIsDirty(false);
        showMsg(`Lagu "${songDraft.title}" & tampilan berhasil disimpan.`);
        onClose();
        return;
      }

      await onSaveTheme(builtTheme, setAsDefaultAll);
      setIsDirty(false);
      if (asNew) {
        setOriginalTheme(deepClone(builtTheme));
        handleUpdateTheme({ id: builtTheme.id, name: builtTheme.name, isBuiltIn: false }, false);
        showMsg(`Tersimpan sebagai "${builtTheme.name}".`);
      } else {
        showMsg(
          setAsDefaultAll
            ? `Tema "${builtTheme.name}" disimpan & dijadikan default.`
            : `Tema "${builtTheme.name}" berhasil disimpan.`
        );
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateUnknownKey = (scope: 'theme' | 'typography', key: string, rawValue: string) => {
    let parsed: unknown = rawValue;
    try {
      if (rawValue === 'true') parsed = true;
      else if (rawValue === 'false') parsed = false;
      else if (rawValue !== '' && !Number.isNaN(Number(rawValue)) && /^-?\d+(\.\d+)?$/.test(rawValue)) {
        parsed = Number(rawValue);
      } else if (rawValue.startsWith('{') || rawValue.startsWith('[')) {
        parsed = JSON.parse(rawValue);
      }
    } catch {
      parsed = rawValue;
    }

    if (scope === 'theme') {
      handleUpdateTheme({ [key]: parsed } as Partial<WorshipTheme>);
    } else {
      handleUpdateTypography({ [key]: parsed } as Partial<TypographyConfig>);
    }
  };

  const titleText = mode === 'song' && songDraft ? songDraft.title : theme.name;
  const canDeleteTheme =
    Boolean(onDeleteTheme) &&
    Boolean(initialTheme?.id) &&
    !initialTheme?.isBuiltIn &&
    !isVipFourTheme(theme);

  return createPortal(
    <div
      className="fixed inset-0 z-[150] flex flex-col bg-[#080A10] text-slate-100"
      role="dialog"
      aria-modal="true"
      aria-label="Unified Visual Editor"
    >
      <UnifiedEditorTopBar
        mode={mode}
        canSwitchMode={Boolean(songDraft)}
        hasSongTarget={Boolean(songDraft)}
        onModeChange={(m) => {
          setMode(m);
          setLeftTab(m === 'song' ? 'content' : 'layout');
        }}
        title={titleText}
        isVip={isVip}
        isDirty={isDirty}
        canUndo={history.past.length > 0}
        canRedo={history.future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        zoomPct={zoomPct}
        onZoomChange={setZoomPct}
        showGrid={showGrid}
        onToggleGrid={() => setShowGrid((v) => !v)}
        snapEnabled={snapEnabled}
        onToggleSnap={() => setSnapEnabled((v) => !v)}
        previewOnly={previewOnly}
        onTogglePreviewOnly={() => setPreviewOnly((v) => !v)}
        saving={saving}
        onSave={() => void handleSave(false, false)}
        onSaveAs={() => void handleSave(true, false)}
        onSaveDefaultAll={() => void handleSave(false, true)}
        onRestoreDefault={() => void handleRestoreDefault()}
        onClose={onClose}
      />

      {inlineMsg && (
        <div className="pointer-events-none fixed top-15 left-1/2 -translate-x-1/2 z-[180] rounded-lg border border-indigo-400/40 bg-slate-950/95 px-3.5 py-1.5 text-xs text-indigo-100 shadow-xl">
          {inlineMsg}
        </div>
      )}

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {!previewOnly && (
          <UnifiedEditorLeftSidebar
            activeTab={leftTab}
            onTabChange={setLeftTab}
            editorMode={mode}
            theme={theme}
            allThemes={allThemes}
            songDraft={songDraft}
            sampleLyrics={sampleLyrics}
            onChangeSampleLyrics={(next) => {
              setSampleLyrics(next);
              setSlideIndex(0);
            }}
            onUpdateSongDraft={handleUpdateSongDraft}
            slides={slides}
            slideIndex={safeSlideIdx}
            onSelectSlide={setSlideIndex}
            mediaItems={mediaItems}
            selectedLayers={selectedLayers}
            lockedLayers={lockedLayers}
            hiddenLayers={hiddenLayers}
            onSelectLayer={handleSelectLayer}
            onToggleLockLayer={handleToggleLockLayer}
            onToggleHideLayer={handleToggleHideLayer}
            onUpdateTheme={handleUpdateTheme}
            onUpdateTypography={handleUpdateTypography}
            onSelectMotion2Preset={handleSelectMotion2Preset}
            onApplyLayoutPreset={handleApplyLayoutPreset}
            onSwitchThemeVisual={handleSwitchThemeVisual}
            onUploadBgFile={handleUploadBgFile}
            uploading={uploading}
            onExportJson={handleExportJson}
            onImportJsonFile={(f) => void handleImportJsonFile(f)}
            onOpenAiThemeStudio={
              onOpenAiThemeStudio
                ? () => {
                    onClose();
                    onOpenAiThemeStudio();
                  }
                : undefined
            }
            onDeleteTheme={
              canDeleteTheme && onDeleteTheme
                ? () => {
                    void onDeleteTheme(theme.id);
                    onClose();
                  }
                : undefined
            }
            canDeleteTheme={canDeleteTheme}
            onSmartSplitLyrics={handleSmartSplitLyrics}
            onNotify={showMsg}
          />
        )}

        <UnifiedEditorCanvasStage
          theme={theme}
          motionConfig={motionConfig}
          slides={slides}
          slideIndex={safeSlideIdx}
          onSlideIndexChange={(nextIdx) => {
            setPreviewSectionKey(null);
            setSlideIndex(nextIdx);
          }}
          previewResolution={previewResolution}
          onResolutionChange={setPreviewResolution}
          designDims={designDims}
          computedFontSize={computedLayout.fontSize}
          overflowsMinFont={computedLayout.overflowsMinFont}
          suggestSplit={suggestSplit}
          zoomPct={zoomPct}
          showGrid={showGrid}
          snapEnabled={snapEnabled}
          previewOnly={previewOnly}
          motionPaused={motionPaused}
          onToggleMotionPaused={() => setMotionPaused((v) => !v)}
          animNonce={animNonce}
          onReplayAnimation={() => setAnimNonce((n) => n + 1)}
          selectedLayers={selectedLayers}
          lockedLayers={lockedLayers}
          onSelectLayer={handleSelectLayer}
          onUpdateTypography={handleUpdateTypography}
          onCommitHistorySnapshot={handleCommitHistorySnapshot}
          onFitToMargin={handleFitToMargin}
          onSmartSplitLyrics={handleSmartSplitLyrics}
          previewSectionKey={previewSectionKey}
          previewSlideOverride={previewSlideOverride}
          onPreviewSectionChange={(nextKey) => {
            setPreviewSectionKey(nextKey);
            setAnimNonce((n) => n + 1);
          }}
        />

        {!previewOnly && (
          <UnifiedEditorRightInspector
            theme={theme}
            motionConfig={motionConfig}
            activeSlide={activeSlide}
            previewSectionKey={previewSectionKey}
            selectedLayers={selectedLayers}
            onSelectLayer={handleSelectLayer}
            onUpdateTheme={handleUpdateTheme}
            onUpdateTypography={handleUpdateTypography}
            onUpdateMotionConfig={handleUpdateMotionConfig}
            onResetMotionConfig={() => {
              if (isMotionEngine2Preset(theme.motionPreset)) {
                handleUpdateMotionConfig(getMotionPresetDefaults(theme.motionPreset));
                showMsg('Motion Engine dikembalikan ke bawaan preset.');
              }
            }}
            onUpdateUnknownThemeKey={(k, v) => handleUpdateUnknownKey('theme', k, v)}
            onUpdateUnknownTypographyKey={(k, v) => handleUpdateUnknownKey('typography', k, v)}
            onApplyTypographyStyle={handleApplyTypographyStyle}
            onReplayAnimation={() => setAnimNonce((n) => n + 1)}
            onFitToMargin={handleFitToMargin}
          />
        )}
      </div>
    </div>,
    document.body
  );
}
