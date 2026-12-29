import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  ExternalLink,
  EyeOff,
  Film,
  Heart,
  HelpCircle,
  Home,
  Lock,
  MessageSquare,
  Monitor,
  MonitorOff,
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
} from '@/src/utils/consoleCommandBridge';
import type { AppPage } from '@/src/types';

const StudioToast = React.memo(function StudioToast() {
  const toastMessage = useToastMessage();
  if (!toastMessage) return null;
  return (
    <div className="fixed bottom-16 right-4 z-[300] rounded-xl border border-violet-400/35 bg-[#171036]/96 px-4 py-2.5 text-xs font-medium text-white shadow-[0_10px_30px_rgba(8,4,28,0.85)]">
      {toastMessage}
    </div>
  );
});

const PRIMARY_NAV: Array<{
  id: AppPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'easyworship', label: 'Beranda', icon: Home },
  { id: 'media-library', label: 'Media', icon: Film },
  { id: 'worship-planner', label: 'Playlist', icon: CalendarDays },
  { id: 'ai-studio', label: 'Chatbot AI', icon: MessageSquare },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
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
    notify,
    autoSaveEnabled,
    setAutoSaveEnabled,
    saveAllState,
    refreshAllState,
    lastSavedAt,
    wsConnected,
  } = useWorshipStore();

  const isFullConsole = activePage === 'easyworship';
  const desktopMode = isTauriDesktop();
  const [projectorOpen, setProjectorOpen] = useState(false);
  const [savingAll, setSavingAll] = useState(false);
  const [refreshingAll, setRefreshingAll] = useState(false);
  const [consoleFlags, setConsoleFlags] = useState<ConsoleToolbarFlags>({
    ytOpen: false,
    ytHasResults: false,
    alertBarOpen: false,
    typoOpen: false,
  });

  const mainRef = useRef<HTMLElement | null>(null);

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
    <div className="relative h-screen w-full overflow-hidden flex flex-col gw-cosmic-bg text-slate-100">
      {/* Subtle Top Atmospheric Worship Sky Layer */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[310px] overflow-hidden z-0">
        <img
          src="/src/assets/images/bg_worship_light_rays_1795844114752.jpg"
          alt=""
          decoding="async"
          className="w-full h-full object-cover object-center opacity-35 saturate-150 scale-105"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(16,8,44,0.42) 0%, rgba(15,8,40,0.72) 55%, #090617 100%)',
          }}
        />
      </div>

      {/* TOP STUDIO HEADER */}
      <header className="relative z-30 shrink-0 border-b border-white/[0.08] bg-[#090617]/95 backdrop-blur-xl">
        {/* Tier 1: Clean 3-Zone Primary Navigation (Wordmark — Frameless Tabs — Projector CTA) */}
        <div className="h-[44px] px-3 sm:px-4 flex items-center justify-between gap-6 border-b border-white/[0.06]">
          {/* Left: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActivePage('easyworship')}
            title={wsConnected ? 'Gendev Worship — Sinkronisasi Real-Time Aktif' : 'Gendev Worship — Mode Offline Lokal'}
            className="flex items-center gap-2.5 text-left shrink-0 group cursor-pointer rounded-md py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70"
          >
            <span className="h-6.5 w-6.5 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 ring-1 ring-white/20 flex items-center justify-center transition-transform duration-150 group-hover:scale-[1.04]">
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-white" fill="currentColor" aria-hidden="true">
                <path d="M10.5 2h3v6.5H20v3h-6.5V22h-3V11.5H4v-3h6.5V2z" />
              </svg>
            </span>
            <span className="hidden lg:inline font-display text-[13.5px] font-semibold tracking-[-0.02em] text-white whitespace-nowrap">
              Gendev Worship
            </span>
          </button>

          {/* Center: Frameless Typographic Navigation Tabs with Crisp Bottom Accent */}
          <nav
            aria-label="Navigasi Utama"
            className="flex items-center gap-1 sm:gap-2 h-full overflow-x-auto no-scrollbar max-w-full"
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
                  className={`group relative inline-flex items-center gap-1.5 h-full px-2.5 sm:px-3 text-[12.5px] tracking-[-0.01em] whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-400/70 ${
                    active
                      ? 'text-white font-semibold'
                      : 'text-slate-400 font-medium hover:text-slate-100'
                  }`}
                >
                  <Icon
                    className={`h-[14px] w-[14px] shrink-0 transition-colors duration-150 ${
                      active ? 'text-violet-300' : 'text-slate-500 group-hover:text-slate-300'
                    }`}
                  />
                  <span>{item.label}</span>
                  {active && (
                    <span
                      className="pointer-events-none absolute inset-x-2 bottom-0 h-[2px] rounded-t-full bg-violet-400"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: Projector Output Action + Quiet Help Icon */}
          <div className="flex items-center gap-2 shrink-0">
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
              className={`inline-flex items-center gap-2 h-7 px-3 rounded-lg text-[11.5px] font-semibold whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 ${
                projectorOpen
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400/40'
                  : 'bg-white/[0.06] hover:bg-white/[0.11] text-slate-200 border border-white/[0.1]'
              }`}
            >
              <Tv2 className={`h-3.5 w-3.5 shrink-0 ${projectorOpen ? 'text-white' : 'text-slate-400'}`} />
              <span>Proyektor</span>
              <span
                className={`font-mono text-[10px] tracking-wider uppercase ${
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
              className={`inline-flex items-center justify-center h-7 w-7 rounded-lg whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70 ${
                activePage === 'help'
                  ? 'bg-violet-500/20 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              <HelpCircle className="h-[15px] w-[15px] shrink-0" />
            </button>
          </div>
        </div>

        {/* Tier 2: Balanced 3-Group Broadcast Command Deck */}
        <div className="h-[36px] px-3 sm:px-4 bg-[#06040E]/92 flex items-center justify-between gap-3 overflow-x-auto no-scrollbar">
          {/* Left Group: Segmented Screen Output Overrides + Inline Safe Live Guard */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-0.5 p-[2px] rounded-lg bg-white/[0.03] border border-white/[0.07]">
              {/* Split Logo Toggle + Edit Settings */}
              <div className="inline-flex items-center">
                <button
                  type="button"
                  onClick={() => void updateLive({ isLogoScreen: !liveState.isLogoScreen, isBlackScreen: false })}
                  title="Layar Logo Gereja (Pintasan: G)"
                  aria-label="Layar Logo Gereja (G)"
                  aria-pressed={liveState.isLogoScreen}
                  className={`inline-flex items-center gap-1.5 h-[24px] pl-2 pr-1.5 rounded-l-[5px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70 ${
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
                  className="inline-flex items-center justify-center h-[24px] w-[20px] rounded-r-[5px] border-l border-white/[0.06] text-slate-500 hover:text-white hover:bg-white/[0.07] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70"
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
                className={`inline-flex items-center gap-1.5 h-[24px] px-2 rounded-[5px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/70 ${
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
                className={`inline-flex items-center gap-1.5 h-[24px] px-2 rounded-[5px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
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
                className={`relative inline-flex items-center gap-1.5 h-[24px] px-2 rounded-[5px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ${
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
                className={`inline-flex items-center gap-1.5 h-[24px] px-2 rounded-[5px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/70 ${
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
                className={`inline-flex items-center justify-center h-[24px] w-[26px] rounded-[5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 ${
                  canUndoLive
                    ? 'text-slate-300 hover:text-white hover:bg-white/[0.08] cursor-pointer'
                    : 'text-slate-600 opacity-50 cursor-not-allowed'
                }`}
              >
                <RotateCcw className="h-3 w-3 shrink-0" />
              </button>
            </div>

            {/* Unified Mode Aman Ibadah Capsule (expands inline with Kirim Gaya / Darurat 60d) */}
            <div
              className={`inline-flex items-center rounded-lg p-[2px] gap-0.5 transition-all duration-150 shrink-0 ${
                safeLiveMode && !safeLiveGuardActive
                  ? 'bg-amber-500/14 border border-amber-400/45'
                  : safeLiveMode
                  ? 'bg-emerald-500/12 border border-emerald-400/35'
                  : 'bg-white/[0.03] border border-white/[0.07]'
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
                className={`relative inline-flex items-center gap-1.5 h-[24px] px-2 rounded-[5px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 ${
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
                  {safeLiveMode && !safeLiveGuardActive
                    ? `Darurat ${safeLiveOverrideSecondsLeft}d`
                    : safeLiveMode
                    ? 'Aman Ibadah'
                    : 'Mode Aman'}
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
                    className={`inline-flex items-center gap-1 h-[24px] px-2 rounded-[5px] text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 ${
                      hasPendingSafeLiveChanges
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        : 'text-emerald-200 hover:bg-emerald-500/25 hover:text-white'
                    }`}
                  >
                    <Send className="h-3 w-3 shrink-0" />
                    <span>Kirim Gaya</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => activateSafeLiveOverride(60)}
                    aria-label="Buka Darurat 60d"
                    title="Buka akses edit langsung ke Live selama 60 detik untuk perbaikan teknis mendesak"
                    className="inline-flex items-center gap-1 h-[24px] px-2 rounded-[5px] text-[11px] font-medium text-amber-200 hover:bg-amber-500/25 hover:text-amber-100 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
                  >
                    <Clock className="h-3 w-3 shrink-0" />
                    <span className="tabular-nums">Darurat 60d</span>
                  </button>
                </>
              )}

              {safeLiveMode && !safeLiveGuardActive && (
                <button
                  type="button"
                  onClick={() => cancelSafeLiveOverride()}
                  aria-label="Kunci Aman Lagi"
                  title="Selesai perbaikan darurat — kunci kembali Mode Aman Ibadah sekarang"
                  className="inline-flex items-center gap-1 h-[24px] px-2 rounded-[5px] text-[11px] font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70"
                >
                  <ShieldCheck className="h-3 w-3 shrink-0" />
                  <span>Kunci Lagi</span>
                </button>
              )}
            </div>
          </div>

          {/* Right Group: Studio Tools + Save Utilities (Calm Monochrome on Idle) */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => triggerConsoleAction('toggle_youtube')}
                title="Cari YouTube / Karaoke atau tempel link YouTube"
                aria-label="Cari YouTube atau Karaoke"
                aria-pressed={consoleFlags.ytOpen}
                className={`relative inline-flex items-center gap-1.5 h-[26px] px-2 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70 ${
                  consoleFlags.ytOpen
                    ? 'bg-rose-500/20 text-rose-100'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <Youtube className={`h-3.5 w-3.5 shrink-0 ${consoleFlags.ytOpen ? 'text-rose-400' : 'text-slate-400'}`} />
                <span>YouTube</span>
                {consoleFlags.ytHasResults && (
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-400" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => triggerConsoleAction('toggle_typo')}
                title="Gaya Teks Sementara (Preview & Live saja, tidak mengubah default tema)"
                aria-label="Pengaturan Gaya Teks dan Font"
                aria-pressed={consoleFlags.typoOpen}
                className={`inline-flex items-center gap-1.5 h-[26px] px-2 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70 ${
                  consoleFlags.typoOpen
                    ? 'bg-violet-500/22 text-violet-100'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <Sliders className={`h-3.5 w-3.5 shrink-0 ${consoleFlags.typoOpen ? 'text-violet-300' : 'text-slate-400'}`} />
                <span>Gaya Teks</span>
              </button>

              <button
                type="button"
                onClick={() => triggerConsoleAction('open_hdmi')}
                title="Pilih Output Monitor HDMI"
                aria-label="Pilih Output Monitor HDMI"
                className="inline-flex items-center gap-1.5 h-[26px] px-2 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer text-slate-400 hover:text-white hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70"
              >
                <Monitor className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>HDMI</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  const res = await openOutputWindow('stage', {
                    monitorId: settings.display.stageMonitorId || 'display-3',
                    fullscreen: false,
                  });
                  notify(res.message);
                }}
                title="Buka Stage Display untuk Worship Leader"
                aria-label="Buka Stage Display"
                className="inline-flex items-center gap-1.5 h-[26px] px-2 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer text-slate-400 hover:text-white hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70"
              >
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>Stage</span>
              </button>
            </div>

            <span className="h-3.5 w-px bg-white/[0.1] shrink-0" aria-hidden="true" />

            <div className="inline-flex items-center gap-0.5">
              <button
                type="button"
                disabled={savingAll}
                onClick={() => void handleSaveAll()}
                aria-label={savingAll ? 'Menyimpan semua data' : 'Simpan semua pengaturan, tema & jadwal'}
                className={`inline-flex items-center gap-1.5 h-[26px] px-2 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer text-slate-300 hover:text-white hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70 ${
                  savingAll ? 'opacity-60' : ''
                }`}
                title={
                  lastSavedAt
                    ? `Simpan Semua (terakhir ${new Date(lastSavedAt).toLocaleTimeString('id-ID')})`
                    : 'Simpan Semua Pengaturan, Tema, Gaya Teks & Jadwal'
                }
              >
                <Save className={`h-3.5 w-3.5 shrink-0 text-slate-400 ${savingAll ? 'animate-pulse text-violet-300' : ''}`} />
                <span>Simpan</span>
              </button>

              <button
                type="button"
                aria-pressed={autoSaveEnabled}
                aria-label={autoSaveEnabled ? 'Auto Save Aktif' : 'Auto Save Nonaktif'}
                onClick={() => void setAutoSaveEnabled(!autoSaveEnabled)}
                className={`inline-flex items-center gap-1.5 h-[26px] px-2 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 ${
                  autoSaveEnabled
                    ? 'text-emerald-300 hover:bg-emerald-500/12'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                }`}
                title={autoSaveEnabled ? 'Auto Save: AKTIF (klik untuk matikan)' : 'Auto Save: NONAKTIF (klik untuk aktifkan)'}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                    autoSaveEnabled ? 'bg-emerald-400' : 'bg-slate-600'
                  }`}
                  aria-hidden="true"
                />
                <span>Auto</span>
              </button>

              <button
                type="button"
                disabled={refreshingAll}
                onClick={() => void handleRefreshAll()}
                className="inline-flex items-center justify-center h-[26px] w-[26px] rounded-md transition-colors cursor-pointer text-slate-400 hover:text-white hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70"
                title="Muat ulang seluruh data"
                aria-label="Muat ulang seluruh data"
              >
                <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${refreshingAll ? 'animate-spin text-violet-300' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT VIEWPORT */}
      <main
        ref={mainRef}
        className={`relative z-10 flex-1 min-h-0 w-full mx-auto ${
          isFullConsole
            ? 'px-2 sm:px-2.5 py-1.5 max-w-none flex flex-col overflow-y-auto md:overflow-hidden'
            : 'overflow-y-auto p-4 md:p-6 max-w-[1440px]'
        }`}
      >
        {children}
      </main>

      {/* COMPACT SLEEK LIVE PLAYBACK & TRANSPORT CONTROL BAR */}
      <footer className="relative z-30 h-10 shrink-0 px-2.5 sm:px-3.5 border-t border-violet-400/18 bg-[#0B081A]/96 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
        {/* Left: Compact Live Slide / Media Transport */}
        <div className="flex items-center gap-2 min-w-0 shrink-0">
          <div className="hidden md:flex items-center gap-2 max-w-[220px] pr-2 border-r border-violet-400/20">
            <span
              className={`h-2 w-2 rounded-full shrink-0 ${
                liveState.item || liveState.activeMediaUrl
                  ? 'bg-emerald-400'
                  : 'bg-violet-400/60'
              }`}
            />
            <span className="text-xs font-medium text-violet-100 truncate">{activeItemTitle}</span>
            {activeSlideCount > 0 && !liveState.activeMediaUrl && (
              <span className="text-[11px] font-mono text-violet-300/80 tabular-nums shrink-0">
                {activeSlideIndex + 1}/{activeSlideCount}
              </span>
            )}
          </div>

          <div className="inline-flex items-center gap-1 rounded-xl border border-violet-400/25 bg-[#19113A]/75 p-0.5">
            <button
              type="button"
              onClick={() => {
                if (hasSyncedLiveItem || liveState.item) void prevLiveSlide();
                else prevPreviewSlide();
              }}
              className="h-7 px-2 rounded-lg text-[11px] font-medium text-violet-100 hover:bg-violet-500/25 inline-flex items-center gap-1 transition-colors"
              title="Slide Sebelumnya (←)"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Prev</span>
            </button>
            <button
              type="button"
              onClick={() => void takePreviewToLive()}
              className="h-7 px-2.5 rounded-lg text-[11px] font-semibold gw-btn-live inline-flex items-center gap-1 transition-all"
              title="Tayangkan Preview ke Live Output (F5)"
            >
              <Send className="h-3 w-3" />
              <span>Go Live</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (hasSyncedLiveItem || liveState.item) void nextLiveSlide();
                else nextPreviewSlide();
              }}
              className="h-7 px-2 rounded-lg text-[11px] font-medium text-violet-100 hover:bg-violet-500/25 inline-flex items-center gap-1 transition-colors"
              title="Slide Berikutnya (→ / Spasi)"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {liveState.activeMediaUrl && (
            <div className="inline-flex items-center gap-1 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-2 h-8 shrink-0">
              <button
                type="button"
                onClick={() => void updateLive({ mediaIsPlaying: !liveState.mediaIsPlaying })}
                className="text-emerald-300 hover:text-white p-1"
                title={liveState.mediaIsPlaying ? 'Jeda Media Live' : 'Putar Media Live'}
              >
                {liveState.mediaIsPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => fadeOutLiveAudio()}
                className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/20 text-amber-200 hover:bg-amber-500/35 transition-colors"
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
                className="text-violet-300 hover:text-rose-400 p-1"
                title="Hentikan Media & Kembali ke Slide"
              >
                <Square className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>

        {/* Center: Compact Live Screen Output Toggles */}
        <div className="inline-flex items-center gap-1 rounded-xl border border-violet-400/20 bg-[#171036]/75 p-0.5 shrink-0">
          <button
            type="button"
            onClick={() => void updateLive({ isLogoScreen: !liveState.isLogoScreen, isBlackScreen: false })}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 transition-all ${
              liveState.isLogoScreen
                ? 'bg-violet-600 text-white'
                : 'text-violet-200/80 hover:text-white hover:bg-violet-500/20'
            }`}
            title="Layar Logo Gereja (G)"
          >
            <Sparkles className="h-3 w-3" />
            <span>Logo (G)</span>
          </button>
          <button
            type="button"
            onClick={() => void updateLive({ isBlackScreen: !liveState.isBlackScreen })}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 transition-all ${
              liveState.isBlackScreen
                ? 'bg-rose-600 text-white'
                : 'text-violet-200/80 hover:text-white hover:bg-violet-500/20'
            }`}
            title="Layar Hitam Total (B)"
          >
            <MonitorOff className="h-3 w-3" />
            <span>Black (B)</span>
          </button>
          <button
            type="button"
            onClick={() => void updateLive({ isClearScreen: !liveState.isClearScreen })}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 transition-all ${
              liveState.isClearScreen
                ? 'bg-amber-500 text-white'
                : 'text-violet-200/80 hover:text-white hover:bg-violet-500/20'
            }`}
            title="Bersihkan Teks (C)"
          >
            <EyeOff className="h-3 w-3" />
            <span>Clear (C)</span>
          </button>
          <button
            type="button"
            onClick={() => void updateLive({ isLiveLocked: !liveState.isLiveLocked })}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 transition-all ${
              liveState.isLiveLocked
                ? 'bg-rose-600 text-white'
                : 'text-violet-200/80 hover:text-white hover:bg-violet-500/20'
            }`}
            title="Kunci Output Live Total (L)"
          >
            {liveState.isLiveLocked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
            <span>{liveState.isLiveLocked ? 'Locked' : 'Lock (L)'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (safeLiveMode && !safeLiveGuardActive) cancelSafeLiveOverride();
              else setSafeLiveMode(!safeLiveMode);
            }}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 transition-all ${
              safeLiveMode && !safeLiveGuardActive
                ? 'bg-amber-500 text-slate-950 font-semibold'
                : safeLiveMode
                ? 'bg-emerald-600 text-white'
                : 'text-violet-200/80 hover:text-white hover:bg-emerald-500/20'
            }`}
            title="Mode Aman Ibadah: Lindungi Live dari salah klik pengaturan, font & tema"
          >
            {safeLiveMode && !safeLiveGuardActive ? (
              <ShieldAlert className="h-3 w-3" />
            ) : (
              <ShieldCheck className="h-3 w-3" />
            )}
            <span>
              {safeLiveMode && !safeLiveGuardActive
                ? `Darurat ${safeLiveOverrideSecondsLeft}d`
                : safeLiveMode
                ? 'Aman ON'
                : 'Aman'}
            </span>
          </button>
        </div>

        {/* Right: Brand Signature matching Reference */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0 pl-2">
          <span className="h-7 w-7 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center">
            <Heart className="h-3.5 w-3.5 text-white fill-white/80" />
          </span>
          <div className="leading-tight">
            <div className="text-[11px] font-semibold text-white">Gendev Worship v1.0</div>
            <div className="text-[10px] text-violet-200/70">Untuk Kemuliaan Tuhan</div>
          </div>
        </div>
      </footer>

      {/* Non-intrusive Isolated Studio Toast */}
      <StudioToast />
    </div>
  );
}
