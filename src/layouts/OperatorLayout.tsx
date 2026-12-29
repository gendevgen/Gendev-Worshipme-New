import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  ExternalLink,
  EyeOff,
  Film,
  Heart,
  HelpCircle,
  LayoutGrid,
  Lock,
  Maximize2,
  MessageSquare,
  Minimize2,
  Monitor,
  MonitorOff,
  Music2,
  Palette,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  Square,
  Tv2,
  Unlock,
  Wrench,
  Youtube,
} from 'lucide-react';
import { useToastMessage, useWorshipStore } from '@/src/stores/useWorshipStore';
import { isTauriDesktop } from '@/src/services/platform';
import {
  isOutputWindowOpen,
  openOutputWindow,
  subscribeOutputWindowStatus,
  toggleOutputWindow,
} from '@/src/services/outputWindowManager';
import {
  dispatchConsoleHeaderAction,
  subscribeConsoleToolbarFlags,
  type ConsoleHeaderAction,
  type ConsoleToolbarFlags,
  type ConsoleWorkspaceTab,
} from '@/src/utils/consoleCommandBridge';
import { getOrRotateDailyBannerVerse } from '@/src/utils/dailyBannerVerse';
import { applyUiThemeToDocument, resolveUiTheme, UI_THEMES, type UiThemeId } from '@/src/utils/uiThemes';
import type { AppPage } from '@/src/types';

const StudioToast = React.memo(function StudioToast() {
  const toastMessage = useToastMessage();
  if (!toastMessage) return null;
  return (
    <div className="fixed bottom-16 right-4 z-[300] rounded-xl border border-[var(--gw-border)] bg-[var(--gw-popover-bg)] px-4 py-2.5 text-xs font-medium text-[var(--gw-text-strong)] shadow-[var(--gw-popover-shadow)]">
      {toastMessage}
    </div>
  );
});

const PRIMARY_NAV: Array<{
  id: AppPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'worship-planner', label: 'Playlist', icon: CalendarDays },
  { id: 'ai-studio', label: 'Chatbot AI', icon: MessageSquare },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
];

const WORKSPACE_TABS: Array<{
  id: Exclude<ConsoleWorkspaceTab, 'console'>;
  action: ConsoleHeaderAction;
  label: string;
  tooltip: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'songs', action: 'tab_songs', label: 'Lagu', tooltip: 'Perpustakaan Lagu', icon: Music2 },
  { id: 'bible', action: 'tab_bible', label: 'Alkitab', tooltip: 'Alkitab 66 Kitab Offline', icon: BookOpen },
  { id: 'media', action: 'tab_media', label: 'Media & Tema', tooltip: 'Media & Tema Latar', icon: Film },
  { id: 'stage_lan', action: 'tab_stage_lan', label: 'Stage HP', tooltip: 'Stage HP (LAN)', icon: Tv2 },
];

export function OperatorLayout({ children }: { children: React.ReactNode }) {
  const {
    activePage,
    setActivePage,
    previewState,
    liveState,
    updateLive,
    takePreviewToLive,
    nextLiveSlide,
    prevLiveSlide,
    nextPreviewSlide,
    prevPreviewSlide,
    fadeOutLiveAudio,
    safeLiveMode,
    safeLiveGuardActive,
    safeLiveOverrideSecondsLeft,
    hasPendingSafeLiveChanges,
    pendingSafeLiveSummary,
    canUndoLive,
    liveUndoCount,
    setSafeLiveMode,
    activateSafeLiveOverride,
    cancelSafeLiveOverride,
    pushPreviewStyleToLive,
    undoLive,
    settings,
    updateSettings,
    notify,
    autoSaveEnabled,
    setAutoSaveEnabled,
    saveAllState,
    refreshAllState,
    lastSavedAt,
    wsConnected,
  } = useWorshipStore();

  const activeUiTheme = resolveUiTheme(settings.appearance?.theme);
  const handleSelectUiTheme = (themeId: UiThemeId) => {
    const theme = applyUiThemeToDocument(themeId, true);
    void updateSettings({
      ...settings,
      appearance: {
        ...settings.appearance,
        theme: theme.id,
      },
    });
    notify(`Tema tampilan: ${theme.name}`);
  };

  const isFullConsole = activePage === 'easyworship';
  const desktopMode = isTauriDesktop();
  const [projectorOpen, setProjectorOpen] = useState(false);
  const [savingAll, setSavingAll] = useState(false);
  const [refreshingAll, setRefreshingAll] = useState(false);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [dailyBanner] = useState(() => getOrRotateDailyBannerVerse());
  const [consoleFlags, setConsoleFlags] = useState<ConsoleToolbarFlags>({
    ytOpen: false,
    ytHasResults: false,
    alertBarOpen: false,
    typoOpen: false,
    activeWorkspaceTab: 'console',
    songCount: 0,
    heroCollapsed: true,
    isLayoutCustomized: false,
  });

  const mainRef = useRef<HTMLElement | null>(null);
  const toolsMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!toolsMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(e.target as Node)) {
        setToolsMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setToolsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [toolsMenuOpen]);

  useEffect(() => {
    return subscribeConsoleToolbarFlags(setConsoleFlags);
  }, []);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [activePage]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isEditable) return;
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        void undoLive();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undoLive]);

  const triggerConsoleAction = (action: ConsoleHeaderAction) => {
    if (activePage !== 'easyworship') {
      setActivePage('easyworship');
    }
    dispatchConsoleHeaderAction(action);
  };

  useEffect(() => {
    const unsub = subscribeOutputWindowStatus((snap) => {
      setProjectorOpen(snap.projectorOpen);
    });
    if (!desktopMode) {
      return unsub;
    }
    let active = true;
    const pollStatus = async () => {
      const open = await isOutputWindowOpen('projector');
      if (active) setProjectorOpen(open);
    };
    void pollStatus();
    const timer = window.setInterval(() => void pollStatus(), 1500);
    return () => {
      active = false;
      window.clearInterval(timer);
      unsub();
    };
  }, [desktopMode]);

  const handleToggleProjector = async () => {
    const res = await toggleOutputWindow('projector', {
      monitorId: settings.display.projectorMonitorId || 'display-2',
      fullscreen: settings.display.fullscreenOnLaunch,
      outputPosition: settings.display.outputPosition,
    });
    setProjectorOpen(res.isOpen);
    notify(res.message);
  };

  const handleSaveAll = async () => {
    setSavingAll(true);
    try {
      await saveAllState();
    } finally {
      setSavingAll(false);
    }
  };

  const handleRefreshAll = async () => {
    setRefreshingAll(true);
    try {
      await refreshAllState();
    } finally {
      setRefreshingAll(false);
    }
  };

  const hasSyncedLiveItem = Boolean(
    previewState.item && liveState.item && previewState.item.id === liveState.item.id
  );
  const activeSlideCount =
    (hasSyncedLiveItem ? liveState.item?.slides?.length : previewState.item?.slides?.length) ??
    liveState.item?.slides?.length ??
    0;
  const activeSlideIndex = hasSyncedLiveItem
    ? liveState.slideIndex
    : previewState.item
    ? previewState.slideIndex
    : liveState.slideIndex;
  const activeItemTitle =
    liveState.activeMediaTitle ||
    liveState.item?.title ||
    previewState.item?.title ||
    'Siap Tayang';

  return (
    <div className="relative h-screen w-full overflow-hidden flex flex-col gw-cosmic-bg">
      {/* Subtle Top Atmospheric Worship Sky Layer */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[310px] overflow-hidden z-0">
        <img
          src="/src/assets/images/bg_worship_light_rays_1795844114752.jpg"
          alt=""
          decoding="async"
          className="w-full h-full object-cover object-center saturate-150 scale-105 transition-opacity duration-200"
          style={{ opacity: 'var(--gw-sky-opacity, 0.35)' }}
        />
        <div
          className="absolute inset-0"
          style={{
            background: 'var(--gw-sky-overlay)',
          }}
        />
      </div>

      {/* TOP STUDIO HEADER (Compact 2-Row Broadcast Console: 73px total height) */}
      <header
        className="relative z-30 shrink-0 border-b backdrop-blur-xl"
        style={{
          backgroundColor: 'var(--gw-header-bg)',
          borderColor: 'var(--gw-border-soft)',
        }}
      >
        {/* Row 1: Brand Wordmark — Daily Scripture Banner — Alat Popover · Proyektor · Bantuan */}
        <div
          className="h-[38px] px-2.5 sm:px-3.5 flex items-center justify-between gap-2.5 sm:gap-3.5 border-b"
          style={{ borderColor: 'var(--gw-border-soft)' }}
        >
          {/* Left: Brand Wordmark */}
          <button
            type="button"
            onClick={() => triggerConsoleAction('tab_console')}
            title={wsConnected ? 'Gendev Worship — Sinkronisasi Real-Time Aktif' : 'Gendev Worship — Mode Offline Lokal'}
            className="flex items-center gap-2 text-left shrink-0 group cursor-pointer rounded-md py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70"
          >
            <span className="h-6 w-6 rounded-md bg-gradient-to-br from-violet-500 to-indigo-600 ring-1 ring-white/20 flex items-center justify-center transition-transform duration-150 group-hover:scale-[1.04]">
              <svg viewBox="0 0 24 24" className="h-3 w-3 text-white" fill="currentColor" aria-hidden="true">
                <path d="M10.5 2h3v6.5H20v3h-6.5V22h-3V11.5H4v-3h6.5V2z" />
              </svg>
            </span>
            <span className="hidden lg:inline font-display text-[12.5px] font-semibold tracking-[-0.02em] text-white whitespace-nowrap">
              Gendev Worship
            </span>
          </button>

          {/* Center: Atmospheric Daily Scripture Verse Banner (click to expand / collapse) */}
          <button
            type="button"
            onClick={() => {
              if (activePage === 'easyworship') {
                triggerConsoleAction('toggle_banner');
              } else {
                triggerConsoleAction('tab_console');
              }
            }}
            aria-pressed={activePage === 'easyworship' ? !consoleFlags.heroCollapsed : undefined}
            title={`${dailyBanner.verse.text} — ${dailyBanner.verse.reference}${
              activePage === 'easyworship'
                ? consoleFlags.heroCollapsed
                  ? ' (Klik untuk memperluas Banner Ayat)'
                  : ' (Klik untuk meringkas Banner Ayat)'
                : ' (Klik untuk kembali ke Beranda)'
            }`}
            className={`group flex-1 min-w-0 max-w-4xl mx-auto h-[26px] px-2.5 sm:px-3.5 rounded-md border flex items-center justify-center gap-2 overflow-hidden transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70 ${
              activePage === 'easyworship' && !consoleFlags.heroCollapsed
                ? 'border-violet-400/35 bg-violet-500/12'
                : 'border-white/[0.06] bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/[0.12]'
            }`}
          >
            <span className="font-script text-[14.5px] sm:text-[16px] text-amber-50/90 truncate leading-none pt-0.5">
              {dailyBanner.verse.text}
            </span>
            <span className="hidden sm:inline-block h-2.5 w-px bg-white/[0.16] shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline text-[9.5px] tracking-[0.15em] uppercase font-medium text-violet-200/70 group-hover:text-violet-100 whitespace-nowrap shrink-0">
              {dailyBanner.verse.reference}
            </span>
            {activePage === 'easyworship' && (
              <span className="hidden md:inline-flex items-center text-slate-500 group-hover:text-violet-200 transition-colors shrink-0">
                {consoleFlags.heroCollapsed ? (
                  <Maximize2 className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <Minimize2 className="h-3 w-3 text-violet-300" aria-hidden="true" />
                )}
              </span>
            )}
          </button>

          {/* Right: Status · Alat Popover (Mode Fokus Ibadah) · Proyektor CTA · Help */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span
              role="status"
              aria-label={wsConnected ? 'Siap Digunakan (Real-Time Aktif)' : 'Mode Offline Lokal Aktif'}
              title={wsConnected ? 'Sinkronisasi Real-Time Aktif' : 'Mode Offline Lokal Aktif'}
              className="hidden xl:inline-flex items-center gap-1.5 pr-1 text-[11px] font-medium text-slate-500 whitespace-nowrap shrink-0 select-none"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                  wsConnected ? 'bg-emerald-400' : 'bg-slate-600'
                }`}
                aria-hidden="true"
              />
              <span>{wsConnected ? 'Online' : 'Lokal'}</span>
            </span>

            {/* Alat Popover (lives in Row 1 so dropdown is never clipped by overflow-x-auto) */}
            <div ref={toolsMenuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setToolsMenuOpen((v) => !v)}
                aria-expanded={toolsMenuOpen}
                aria-haspopup="menu"
                aria-label="Menu Alat, Output Layar & Penyimpanan"
                title="Alat Tambahan: YouTube, Gaya Teks, HDMI, Stage, Simpan & Muat Ulang"
                className={`relative inline-flex items-center gap-1 h-[25px] px-2 rounded-md border text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70 ${
                  toolsMenuOpen || consoleFlags.ytOpen || consoleFlags.typoOpen
                    ? 'border-violet-400/40 bg-violet-500/20 text-white'
                    : 'border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.09] text-slate-200'
                }`}
              >
                <Wrench
                  className={`h-3.5 w-3.5 shrink-0 ${
                    toolsMenuOpen || consoleFlags.ytOpen || consoleFlags.typoOpen
                      ? 'text-violet-300'
                      : 'text-slate-400'
                  }`}
                />
                <span>Alat</span>
                {(consoleFlags.ytOpen || consoleFlags.typoOpen || consoleFlags.ytHasResults || !autoSaveEnabled) && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                      !autoSaveEnabled
                        ? 'bg-amber-400'
                        : consoleFlags.ytOpen || consoleFlags.ytHasResults
                        ? 'bg-rose-400'
                        : 'bg-violet-300'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <ChevronDown
                  className={`h-3 w-3 shrink-0 text-slate-400 transition-transform duration-150 ${
                    toolsMenuOpen ? 'rotate-180 text-violet-200' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {toolsMenuOpen && (
                <div
                  role="menu"
                  aria-label="Menu Alat & Utilitas"
                  className="absolute right-0 top-[calc(100%+8px)] z-[120] w-[294px] max-h-[calc(100vh-52px)] overflow-y-auto overscroll-contain rounded-xl border p-1.5 pb-2 space-y-0.5"
                  style={{
                    backgroundColor: 'var(--gw-popover-bg)',
                    borderColor: 'var(--gw-border)',
                    boxShadow: 'var(--gw-popover-shadow)',
                  }}
                >
                  {/* Group 1: Alat Siaran */}
                  <div className="px-2 pt-1 pb-0.5 text-[10px] font-medium tracking-[0.06em] uppercase text-slate-500">
                    Alat Siaran
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setToolsMenuOpen(false);
                      triggerConsoleAction('toggle_youtube');
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[12px] transition-colors cursor-pointer ${
                      consoleFlags.ytOpen
                        ? 'bg-rose-500/18 text-rose-100 font-medium'
                        : 'text-slate-200 hover:bg-[var(--gw-surface-hover)]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Youtube
                        className={`h-3.5 w-3.5 shrink-0 ${
                          consoleFlags.ytOpen ? 'text-rose-400' : 'text-slate-400'
                        }`}
                      />
                      <span>YouTube / Karaoke</span>
                    </span>
                    <span className="text-[10px] font-medium text-slate-400">
                      {consoleFlags.ytOpen ? 'Terbuka' : consoleFlags.ytHasResults ? 'Ada Hasil' : ''}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setToolsMenuOpen(false);
                      triggerConsoleAction('toggle_typo');
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[12px] transition-colors cursor-pointer ${
                      consoleFlags.typoOpen
                        ? 'bg-violet-500/20 text-violet-100 font-medium'
                        : 'text-slate-200 hover:bg-[var(--gw-surface-hover)]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Sliders
                        className={`h-3.5 w-3.5 shrink-0 ${
                          consoleFlags.typoOpen ? 'text-violet-300' : 'text-slate-400'
                        }`}
                      />
                      <span>Gaya Teks & Font</span>
                    </span>
                    <span className="text-[10px] font-medium text-slate-400">
                      {consoleFlags.typoOpen ? 'Terbuka' : ''}
                    </span>
                  </button>

                  <div className="my-1 border-t" style={{ borderColor: 'var(--gw-border-soft)' }} />

                  {/* Group 2: Output Layar */}
                  <div className="px-2 pt-0.5 pb-0.5 text-[10px] font-medium tracking-[0.06em] uppercase text-slate-500">
                    Output Layar
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setToolsMenuOpen(false);
                      triggerConsoleAction('open_hdmi');
                    }}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[12px] text-slate-200 hover:bg-[var(--gw-surface-hover)] transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Monitor className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>Pilih Monitor HDMI</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={async () => {
                      setToolsMenuOpen(false);
                      const res = await openOutputWindow('stage', {
                        monitorId: settings.display.stageMonitorId || 'display-3',
                        fullscreen: false,
                      });
                      notify(res.message);
                    }}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[12px] text-slate-200 hover:bg-[var(--gw-surface-hover)] transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>Buka Stage Display</span>
                    </span>
                  </button>

                  <div className="my-1 border-t" style={{ borderColor: 'var(--gw-border-soft)' }} />

                  {/* Group 3: Data & Sinkronisasi */}
                  <div className="px-2 pt-0.5 pb-0.5 text-[10px] font-medium tracking-[0.06em] uppercase text-slate-500">
                    Data & Penyimpanan
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    disabled={savingAll}
                    onClick={() => {
                      setToolsMenuOpen(false);
                      void handleSaveAll();
                    }}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[12px] text-slate-200 hover:bg-[var(--gw-surface-hover)] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Save className={`h-3.5 w-3.5 shrink-0 text-slate-400 ${savingAll ? 'animate-pulse text-violet-300' : ''}`} />
                      <span>{savingAll ? 'Menyimpan...' : 'Simpan Semua'}</span>
                    </span>
                    {lastSavedAt && (
                      <span className="text-[10px] font-mono text-slate-500 tabular-nums">
                        {new Date(lastSavedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={autoSaveEnabled}
                    onClick={() => void setAutoSaveEnabled(!autoSaveEnabled)}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[12px] text-slate-200 hover:bg-[var(--gw-surface-hover)] transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ml-0.5 mr-0.5 ${
                          autoSaveEnabled ? 'bg-emerald-400' : 'bg-slate-600'
                        }`}
                        aria-hidden="true"
                      />
                      <span>Auto Save</span>
                    </span>
                    <span
                      className={`text-[10px] font-semibold uppercase tracking-wider ${
                        autoSaveEnabled ? 'text-emerald-300' : 'text-slate-500'
                      }`}
                    >
                      {autoSaveEnabled ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    disabled={refreshingAll}
                    onClick={() => {
                      setToolsMenuOpen(false);
                      void handleRefreshAll();
                    }}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[12px] text-slate-200 hover:bg-[var(--gw-surface-hover)] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <RefreshCw
                        className={`h-3.5 w-3.5 shrink-0 text-slate-400 ${
                          refreshingAll ? 'animate-spin text-violet-300' : ''
                        }`}
                      />
                      <span>{refreshingAll ? 'Memuat Ulang...' : 'Muat Ulang Data'}</span>
                    </span>
                  </button>

                  <div className="my-1 border-t" style={{ borderColor: 'var(--gw-border-soft)' }} />

                  {/* Group 4: Quick Software UI Theme Switcher */}
                  <div className="px-2 pt-0.5 pb-1 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-medium tracking-[0.06em] uppercase text-slate-500">
                      <Palette className="h-3 w-3" />
                      <span>Tema Software ({UI_THEMES.length})</span>
                    </span>
                    <span className="text-[10px] font-medium truncate" style={{ color: 'var(--gw-accent-text)' }}>
                      {activeUiTheme.shortName}
                    </span>
                  </div>
                  <div
                    data-testid="alat-theme-grid"
                    className="grid grid-cols-3 gap-1.5 px-1 pb-1"
                  >
                    {UI_THEMES.map((t) => {
                      const selected = activeUiTheme.id === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={selected}
                          data-theme-id={t.id}
                          onClick={() => handleSelectUiTheme(t.id)}
                          title={`${t.name} — ${t.description}`}
                          className={`group gw-keep-dark flex flex-col items-stretch gap-1 p-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                            selected
                              ? 'ring-1 ring-[var(--gw-accent-text)]'
                              : 'hover:brightness-110'
                          }`}
                          style={{
                            backgroundColor: t.swatch.bg,
                            borderColor: selected ? t.swatch.accent : t.swatch.border,
                          }}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="flex items-center gap-1">
                              <span
                                className="h-2.5 w-2.5 rounded-full shrink-0"
                                style={{ background: `linear-gradient(135deg, ${t.swatch.accent}, ${t.swatch.accent2})` }}
                              />
                              <span
                                className="h-2 w-4 rounded-sm border shrink-0"
                                style={{ backgroundColor: t.swatch.surface, borderColor: t.swatch.border }}
                              />
                            </span>
                            {selected && (
                              <Check className="h-3 w-3 shrink-0" style={{ color: t.swatch.accent }} />
                            )}
                          </div>
                          <span
                            className="text-[9.5px] font-semibold leading-tight truncate"
                            style={{ color: t.swatch.text }}
                          >
                            {t.shortName}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => void handleToggleProjector()}
              aria-pressed={projectorOpen}
              aria-label={projectorOpen ? 'Live Output Proyektor: ON' : 'Live Output Proyektor: OFF'}
              title={
                projectorOpen
                  ? 'Live Output (Proyektor): ON — Klik untuk matikan'
                  : 'Live Output (Proyektor): OFF — Klik untuk nyalakan ke Proyektor HDMI'
              }
              className={`inline-flex items-center gap-1.5 h-[25px] px-2.5 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 ${
                projectorOpen
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400/40'
                  : 'bg-white/[0.06] hover:bg-white/[0.11] text-slate-200 border border-white/[0.1]'
              }`}
            >
              <Tv2 className={`h-3 w-3 shrink-0 ${projectorOpen ? 'text-white' : 'text-slate-400'}`} />
              <span>Proyektor</span>
              <span
                className={`font-mono text-[9.5px] tracking-wider uppercase ${
                  projectorOpen ? 'text-emerald-100' : 'text-slate-400'
                }`}
              >
                {projectorOpen ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActivePage('help')}
              aria-current={activePage === 'help' ? 'page' : undefined}
              title="Panduan & Pintasan Keyboard"
              aria-label="Panduan & Pintasan Keyboard"
              className={`inline-flex items-center justify-center h-[25px] w-[25px] rounded-md whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70 ${
                activePage === 'help'
                  ? 'bg-violet-500/20 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5 shrink-0" />
            </button>
          </div>
        </div>

        {/* Row 2: Compact Worship Control Bar (Core Broadcast Overrides + Mode Aman + Calm Segmented Navigation) */}
        <div
          id="gw-top-workspace-tabs"
          className="h-[34px] px-2.5 sm:px-3.5 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar"
          style={{ backgroundColor: 'var(--gw-header-row2-bg)' }}
        >
          {/* Left: Core Live Broadcast Controls + Mode Aman */}
          <div className="flex items-center gap-1.5 2xl:gap-2 shrink-0">
            <div className="inline-flex items-center gap-0.5 h-[25px] p-[2px] rounded-md bg-white/[0.035] border border-white/[0.07]">
              {/* Split Logo Toggle + Edit Settings */}
              <div className="inline-flex items-center h-full">
                <button
                  type="button"
                  onClick={() => void updateLive({ isLogoScreen: !liveState.isLogoScreen, isBlackScreen: false })}
                  title="Layar Logo Gereja (Pintasan: G)"
                  aria-label="Layar Logo Gereja (G)"
                  aria-pressed={liveState.isLogoScreen}
                  className={`inline-flex items-center gap-1 h-full pl-2 pr-1.5 rounded-l-[6px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70 ${
                    liveState.isLogoScreen
                      ? 'bg-violet-500/30 text-white font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.07]'
                  }`}
                >
                  <Sparkles className={`h-3 w-3 shrink-0 ${liveState.isLogoScreen ? 'text-violet-300' : 'text-slate-400'}`} />
                  <span>Logo</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerConsoleAction('edit_logo')}
                  title="Edit Teks & Gambar Layar Logo"
                  aria-label="Edit Teks dan Gambar Layar Logo"
                  className="inline-flex items-center justify-center h-full w-[19px] rounded-r-[6px] border-l border-white/[0.06] text-slate-500 hover:text-white hover:bg-white/[0.07] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70"
                >
                  <Edit3 className="h-2.5 w-2.5 shrink-0" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => void updateLive({ isBlackScreen: !liveState.isBlackScreen })}
                title="Layar Hitam Total (Pintasan: B)"
                aria-label="Layar Hitam Total (B)"
                aria-pressed={liveState.isBlackScreen}
                className={`inline-flex items-center gap-1 h-full px-2 rounded-[6px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/70 ${
                  liveState.isBlackScreen
                    ? 'bg-rose-600 text-white font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.07]'
                }`}
              >
                <MonitorOff className={`h-3 w-3 shrink-0 ${liveState.isBlackScreen ? 'text-white' : 'text-slate-400'}`} />
                <span>Black</span>
              </button>

              <button
                type="button"
                onClick={() => void updateLive({ isClearScreen: !liveState.isClearScreen })}
                title="Bersihkan Teks Saja, Latar Tetap Tampil (Pintasan: C)"
                aria-label="Bersihkan Teks Saja (C)"
                aria-pressed={liveState.isClearScreen}
                className={`inline-flex items-center gap-1 h-full px-2 rounded-[6px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                  liveState.isClearScreen
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.07]'
                }`}
              >
                <EyeOff className={`h-3 w-3 shrink-0 ${liveState.isClearScreen ? 'text-slate-950' : 'text-slate-400'}`} />
                <span>Clear</span>
              </button>

              <button
                type="button"
                onClick={() => triggerConsoleAction('toggle_alert')}
                title={
                  liveState.alertVisible
                    ? 'Live Alert: AKTIF — Klik untuk atur atau matikan Alert Proyektor'
                    : 'Pesan Live Alert Proyektor (mis. Panggilan Parkir / Sekolah Minggu)'
                }
                aria-label="Pesan Live Alert Proyektor"
                aria-pressed={liveState.alertVisible || consoleFlags.alertBarOpen}
                className={`relative inline-flex items-center gap-1 h-full px-2 rounded-[6px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
                  liveState.alertVisible || consoleFlags.alertBarOpen
                    ? 'bg-amber-500/25 text-amber-200 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.07]'
                }`}
              >
                <Bell
                  className={`h-3 w-3 shrink-0 ${
                    liveState.alertVisible || consoleFlags.alertBarOpen ? 'text-amber-300' : 'text-slate-400'
                  }`}
                />
                <span>Alert</span>
                {liveState.alertVisible && (
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-300" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => void updateLive({ isLiveLocked: !liveState.isLiveLocked })}
                title={
                  liveState.isLiveLocked
                    ? 'Live Output Terkunci Total (Pintasan: L) — Klik untuk buka kunci'
                    : 'Kunci Live Total agar semua tombol Live tidak berubah (Pintasan: L)'
                }
                aria-label={liveState.isLiveLocked ? 'Buka Kunci Live (L)' : 'Kunci Live (L)'}
                aria-pressed={liveState.isLiveLocked}
                className={`inline-flex items-center gap-1 h-full px-2 rounded-[6px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/70 ${
                  liveState.isLiveLocked
                    ? 'bg-rose-600 text-white font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.07]'
                }`}
              >
                {liveState.isLiveLocked ? (
                  <Lock className="h-3 w-3 shrink-0 text-white" />
                ) : (
                  <Unlock className="h-3 w-3 shrink-0 text-slate-400" />
                )}
                <span>{liveState.isLiveLocked ? 'Locked' : 'Lock'}</span>
              </button>

              <button
                type="button"
                disabled={!canUndoLive}
                onClick={() => void undoLive()}
                title={
                  canUndoLive
                    ? `Undo Live (${liveUndoCount} riwayat tersimpan) — Kembalikan layar proyektor sebelumnya (Alt+Z)`
                    : 'Undo Live (belum ada riwayat perubahan Live)'
                }
                aria-label="Undo Live Proyektor (Alt+Z)"
                className={`inline-flex items-center justify-center h-full w-[25px] rounded-[6px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 ${
                  canUndoLive
                    ? 'text-slate-300 hover:text-white hover:bg-white/[0.08] cursor-pointer'
                    : 'text-slate-600 opacity-50 cursor-not-allowed'
                }`}
              >
                <RotateCcw className="h-3 w-3 shrink-0" />
              </button>
            </div>

            {/* Unified Mode Aman Ibadah Capsule (compact labels on laptop, full labels on 1536px+) */}
            <div
              className={`inline-flex items-center h-[25px] rounded-md p-[2px] gap-0.5 transition-all duration-150 shrink-0 ${
                safeLiveMode && !safeLiveGuardActive
                  ? 'bg-amber-500/14 border border-amber-400/45'
                  : safeLiveMode
                  ? 'bg-emerald-500/12 border border-emerald-400/35'
                  : 'bg-white/[0.035] border border-white/[0.07]'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  if (safeLiveMode && !safeLiveGuardActive) {
                    cancelSafeLiveOverride();
                  } else {
                    setSafeLiveMode(!safeLiveMode);
                  }
                }}
                title={
                  safeLiveMode && !safeLiveGuardActive
                    ? `Edit Darurat Live (${safeLiveOverrideSecondsLeft}d) — Klik untuk langsung mengunci Mode Aman Ibadah kembali`
                    : safeLiveMode
                    ? hasPendingSafeLiveChanges
                      ? `Mode Aman Ibadah AKTIF — Perubahan (${pendingSafeLiveSummary || 'Gaya/Tema'}) ditahan di Preview. Layar Live tetap aman. Klik untuk mematikan.`
                      : 'Mode Aman Ibadah AKTIF — Pengaturan, font, tema & Alkitab hanya mengubah Preview. Navigasi slide Live tetap lancar. Klik untuk mematikan.'
                    : 'Aktifkan Mode Aman Ibadah sebelum ibadah dimulai agar salah tekan pengaturan/tema tidak mengganggu layar Live'
                }
                aria-label={safeLiveMode ? 'Mode Aman Ibadah Aktif' : 'Aktifkan Mode Aman Ibadah'}
                aria-pressed={safeLiveMode}
                className={`relative inline-flex items-center gap-1 h-full px-2 rounded-[6px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 ${
                  safeLiveMode && !safeLiveGuardActive
                    ? 'bg-amber-500/28 text-amber-100 font-semibold'
                    : safeLiveMode
                    ? 'bg-emerald-500/25 text-emerald-100 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.07]'
                }`}
              >
                {safeLiveMode && !safeLiveGuardActive ? (
                  <ShieldAlert className="h-3 w-3 shrink-0 text-amber-300 animate-pulse" />
                ) : safeLiveMode ? (
                  <ShieldCheck className="h-3 w-3 shrink-0 text-emerald-300" />
                ) : (
                  <Shield className="h-3 w-3 shrink-0 text-slate-400" />
                )}
                <span>
                  {safeLiveMode && !safeLiveGuardActive ? (
                    <>
                      <span className="hidden 2xl:inline">Darurat </span>
                      <span className="tabular-nums">{safeLiveOverrideSecondsLeft}d</span>
                    </>
                  ) : safeLiveMode ? (
                    <>
                      <span>Aman</span>
                      <span className="hidden 2xl:inline"> Ibadah</span>
                    </>
                  ) : (
                    <>
                      <span className="hidden 2xl:inline">Mode </span>
                      <span>Aman</span>
                    </>
                  )}
                </span>
                {safeLiveGuardActive && hasPendingSafeLiveChanges && (
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" aria-hidden="true" />
                )}
              </button>

              {safeLiveMode && safeLiveGuardActive && (
                <>
                  <button
                    type="button"
                    onClick={() => void pushPreviewStyleToLive()}
                    aria-label="Kirim Gaya ke Live"
                    title="Terapkan font, tema, latar belakang & gaya Alkitab dari Preview ke Live tanpa mengganti lagu yang sedang tayang"
                    className={`inline-flex items-center gap-1 h-full px-2 rounded-[6px] text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 ${
                      hasPendingSafeLiveChanges
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        : 'text-emerald-200 hover:bg-emerald-500/25 hover:text-white'
                    }`}
                  >
                    <Send className="h-3 w-3 shrink-0" />
                    <span>
                      Kirim<span className="hidden 2xl:inline"> Gaya</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => activateSafeLiveOverride(60)}
                    aria-label="Buka Darurat 60d"
                    title="Buka akses edit langsung ke Live selama 60 detik untuk perbaikan teknis mendesak"
                    className="inline-flex items-center gap-1 h-full px-2 rounded-[6px] text-[11px] font-medium text-amber-200 hover:bg-amber-500/25 hover:text-amber-100 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
                  >
                    <Clock className="h-3 w-3 shrink-0" />
                    <span className="tabular-nums">
                      <span className="hidden 2xl:inline">Darurat </span>60d
                    </span>
                  </button>
                </>
              )}

              {safeLiveMode && !safeLiveGuardActive && (
                <button
                  type="button"
                  onClick={() => cancelSafeLiveOverride()}
                  aria-label="Kunci Aman Lagi"
                  title="Selesai perbaikan darurat — kunci kembali Mode Aman Ibadah sekarang"
                  className="inline-flex items-center gap-1 h-full px-2 rounded-[6px] text-[11px] font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70"
                >
                  <ShieldCheck className="h-3 w-3 shrink-0" />
                  <span>
                    Kunci<span className="hidden 2xl:inline"> Lagi</span>
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Right: Two Calm Segmented Navigation Tracks + Contextual Actions */}
          <div className="flex items-center gap-1.5 2xl:gap-2 shrink-0">
            {/* Track 1: Live Console & Workspace Panels */}
            <div
              role="tablist"
              aria-label="Panel Kerja Konsol"
              className="inline-flex items-center gap-0.5 h-[25px] p-[2px] rounded-md bg-white/[0.035] border border-white/[0.07] shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activePage === 'easyworship' && consoleFlags.activeWorkspaceTab === 'console'}
                onClick={() => triggerConsoleAction('tab_console')}
                title="Beranda — Konsol Live (Playlist · Preview · Live)"
                className={`inline-flex items-center gap-1.5 px-2 h-full rounded-[6px] text-[11px] whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70 ${
                  activePage === 'easyworship' && consoleFlags.activeWorkspaceTab === 'console'
                    ? 'bg-violet-500/28 text-white font-semibold border border-violet-400/35'
                    : 'text-slate-300 font-medium hover:text-white hover:bg-white/[0.06] border border-transparent'
                }`}
              >
                <LayoutGrid
                  className={`hidden 2xl:block h-3.5 w-3.5 shrink-0 ${
                    activePage === 'easyworship' && consoleFlags.activeWorkspaceTab === 'console'
                      ? 'text-violet-200'
                      : 'text-slate-400'
                  }`}
                />
                <span>Beranda</span>
              </button>

              {WORKSPACE_TABS.map((tab) => {
                const Icon = tab.icon;
                const isSelected =
                  activePage === 'easyworship' && consoleFlags.activeWorkspaceTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      if (isSelected) {
                        triggerConsoleAction('tab_console');
                      } else {
                        triggerConsoleAction(tab.action);
                      }
                    }}
                    title={
                      isSelected
                        ? `Tutup ${tab.tooltip} dan kembali ke Beranda`
                        : `Buka ${tab.tooltip}`
                    }
                    className={`inline-flex items-center gap-1.5 px-2 h-full rounded-[6px] text-[11px] whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70 ${
                      isSelected
                        ? 'bg-violet-500/28 text-white font-semibold border border-violet-400/35'
                        : 'text-slate-300 font-medium hover:text-white hover:bg-white/[0.06] border border-transparent'
                    }`}
                  >
                    <Icon className={`hidden 2xl:block h-3.5 w-3.5 shrink-0 ${isSelected ? 'text-violet-200' : 'text-slate-400'}`} />
                    <span>{tab.label}</span>
                    {tab.id === 'songs' && (
                      <span
                        className={`font-mono text-[10px] tabular-nums ${
                          isSelected ? 'text-violet-100/90' : 'text-slate-500'
                        }`}
                      >
                        {consoleFlags.songCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Track 2: Secondary App Pages (right beside Stage HP) */}
            <nav
              aria-label="Navigasi Utama"
              className="inline-flex items-center gap-0.5 h-[25px] p-[2px] rounded-md bg-white/[0.035] border border-white/[0.07] shrink-0"
            >
              {PRIMARY_NAV.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActivePage(item.id)}
                    title={item.label}
                    aria-label={item.label}
                    aria-current={active ? 'page' : undefined}
                    className={`inline-flex items-center gap-1.5 h-full px-2 rounded-[6px] text-[11px] whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70 ${
                      active
                        ? 'bg-violet-500/28 text-white font-semibold border border-violet-400/35'
                        : 'text-slate-300 font-medium hover:text-white hover:bg-white/[0.06] border border-transparent'
                    }`}
                  >
                    <Icon
                      className={`hidden 2xl:block h-3.5 w-3.5 shrink-0 ${active ? 'text-violet-200' : 'text-slate-400'}`}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {activePage === 'easyworship' && consoleFlags.isLayoutCustomized && (
              <button
                type="button"
                onClick={() => triggerConsoleAction('reset_layout')}
                title="Kembalikan susunan panel ke bawaan"
                aria-label="Reset susunan panel"
                className="inline-flex items-center justify-center h-[25px] w-[25px] rounded-md border border-white/[0.1] bg-white/[0.04] text-slate-300 hover:text-white hover:bg-white/[0.09] shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* MAIN CONTENT VIEWPORT */}
      <main
        ref={mainRef}
        className={`relative z-10 flex-1 min-h-0 w-full mx-auto ${
          isFullConsole
            ? 'px-1.5 sm:px-2 py-1 max-w-none flex flex-col overflow-y-auto md:overflow-hidden'
            : 'overflow-y-auto p-3 md:p-4 max-w-[1440px]'
        }`}
      >
        {children}
      </main>

      {/* FOCUSED COMPACT LIVE TRANSPORT BAR */}
      <footer
        className="relative z-30 h-[32px] shrink-0 px-2.5 sm:px-3.5 border-t grid grid-cols-[1fr_auto_1fr] items-center gap-2.5"
        style={{
          backgroundColor: 'var(--gw-footer-bg)',
          borderColor: 'var(--gw-border-soft)',
        }}
      >
        {/* Left: Active Item Context + Live Media Controls */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0 max-w-[300px]">
            <span
              className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                liveState.item || liveState.activeMediaUrl
                  ? 'bg-emerald-400'
                  : 'bg-slate-600'
              }`}
              aria-hidden="true"
            />
            <span className="text-[11px] font-medium text-slate-100 truncate">{activeItemTitle}</span>
            {activeSlideCount > 0 && !liveState.activeMediaUrl && (
              <span className="text-[10px] font-mono text-slate-400 tabular-nums shrink-0">
                {activeSlideIndex + 1}/{activeSlideCount}
              </span>
            )}
          </div>

          {liveState.activeMediaUrl && (
            <div className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-1.5 h-7 shrink-0">
              <button
                type="button"
                onClick={() => void updateLive({ mediaIsPlaying: !liveState.mediaIsPlaying })}
                className="text-emerald-300 hover:text-white p-1 rounded cursor-pointer"
                title={liveState.mediaIsPlaying ? 'Jeda Media Live' : 'Putar Media Live'}
              >
                {liveState.mediaIsPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              </button>
              <button
                type="button"
                onClick={() => fadeOutLiveAudio()}
                className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-500/20 text-amber-200 hover:bg-amber-500/35 transition-colors cursor-pointer"
                title="Fade Out Audio Proyektor"
              >
                Fade
              </button>
              <button
                type="button"
                onClick={() =>
                  void updateLive({
                    activeMediaUrl: null,
                    activeMediaType: null,
                    activeMediaTitle: null,
                    youtubeVideoId: null,
                    mediaIsPlaying: false,
                    isClearScreen: false,
                  })
                }
                className="text-slate-300 hover:text-rose-400 p-1 rounded cursor-pointer"
                title="Hentikan Media & Kembali ke Slide"
              >
                <Square className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>

        {/* Center: Clean Slide Transport Deck */}
        <div className="inline-flex items-center gap-0.5 h-[24px] rounded-md border border-white/[0.08] bg-white/[0.03] p-[2px] shrink-0">
          <button
            type="button"
            onClick={() => {
              if (hasSyncedLiveItem || liveState.item) void prevLiveSlide();
              else prevPreviewSlide();
            }}
            className="h-full px-2 rounded-[4px] text-[10.5px] font-medium text-slate-200 hover:text-white hover:bg-white/[0.07] inline-flex items-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70"
            title="Slide Sebelumnya (←)"
          >
            <ChevronLeft className="h-3 w-3" />
            <span className="hidden sm:inline">Prev</span>
          </button>
          <button
            type="button"
            onClick={() => void takePreviewToLive()}
            className="h-full px-2.5 rounded-[4px] text-[10.5px] font-semibold gw-btn-live inline-flex items-center gap-1 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/80"
            title="Tayangkan Preview ke Live Output (F5)"
          >
            <Send className="h-2.5 w-2.5" />
            <span>Go Live</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (hasSyncedLiveItem || liveState.item) void nextLiveSlide();
              else nextPreviewSlide();
            }}
            className="h-full px-2 rounded-[4px] text-[10.5px] font-medium text-slate-200 hover:text-white hover:bg-white/[0.07] inline-flex items-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70"
            title="Slide Berikutnya (→ / Spasi)"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="h-3 w-3" />
          </button>
        </div>

        {/* Right: Quiet Brand Signature */}
        <div className="hidden md:flex items-center justify-end gap-1.5 min-w-0 text-[10.5px] text-slate-500">
          <Heart className="h-2.5 w-2.5 text-violet-400/70 shrink-0" aria-hidden="true" />
          <span className="truncate whitespace-nowrap">
            <span className="text-slate-300 font-medium">Gendev Worship</span>
            <span className="mx-1 text-slate-600" aria-hidden="true">·</span>
            <span>Untuk Kemuliaan Tuhan</span>
          </span>
        </div>
      </footer>

      {/* Non-intrusive Isolated Studio Toast */}
      <StudioToast />
    </div>
  );
}
