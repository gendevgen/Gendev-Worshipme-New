import React from 'react';
import {
  ChevronDown,
  Crown,
  Eye,
  EyeOff,
  Grid3x3,
  Magnet,
  Minus,
  Music2,
  Palette,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Undo2,
  X,
} from 'lucide-react';

export type UnifiedEditorMode = 'theme' | 'song';

interface UnifiedEditorTopBarProps {
  mode: UnifiedEditorMode;
  canSwitchMode: boolean;
  onModeChange: (mode: UnifiedEditorMode) => void;
  title: string;
  isVip: boolean;
  isDirty: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  zoomPct: number;
  onZoomChange: (pct: number) => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  snapEnabled: boolean;
  onToggleSnap: () => void;
  previewOnly: boolean;
  onTogglePreviewOnly: () => void;
  saving: boolean;
  onSave: () => void;
  onSaveAs: () => void;
  onRestoreDefault: () => void;
  onClose: () => void;
  hasSongTarget: boolean;
  onSaveDefaultAll?: () => void;
}

export function UnifiedEditorTopBar({
  mode,
  canSwitchMode,
  onModeChange,
  title,
  isVip,
  isDirty,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  zoomPct,
  onZoomChange,
  showGrid,
  onToggleGrid,
  snapEnabled,
  onToggleSnap,
  previewOnly,
  onTogglePreviewOnly,
  saving,
  onSave,
  onSaveAs,
  onRestoreDefault,
  onClose,
  hasSongTarget,
  onSaveDefaultAll,
}: UnifiedEditorTopBarProps) {
  return (
    <header className="h-13 shrink-0 flex items-center justify-between gap-3 border-b border-slate-800 bg-[#0D1018] px-3 sm:px-4 select-none">
      {/* Left: Editor Identity & Mode Switch */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
            isVip
              ? 'bg-amber-500/20 text-amber-300 border border-amber-400/35'
              : 'bg-indigo-500/20 text-indigo-300 border border-indigo-400/35'
          }`}
        >
          {isVip ? (
            <Crown className="h-4 w-4" />
          ) : mode === 'song' ? (
            <Music2 className="h-4 w-4" />
          ) : (
            <Palette className="h-4 w-4" />
          )}
        </div>

        <div className="min-w-0 flex items-center gap-2">
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-semibold text-slate-100 truncate max-w-[180px] sm:max-w-[260px]">
              {title || (mode === 'song' ? 'Editor Lagu' : 'Editor Tema')}
            </h2>
            <p className="text-[11px] text-slate-400 leading-none truncate">
              {mode === 'song' ? 'Lagu & Layout' : isVip ? 'Tema VIP' : 'Tema & Tipografi'}
              {isDirty ? ' · Belum disimpan' : ''}
            </p>
          </div>

          {canSwitchMode && hasSongTarget && (
            <div className="hidden md:inline-flex items-center rounded-lg border border-slate-700/80 bg-slate-900/90 p-0.5 ml-1">
              <button
                type="button"
                onClick={() => onModeChange('song')}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'song'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Lagu
              </button>
              <button
                type="button"
                onClick={() => onModeChange('theme')}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'theme'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Tema
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Center: Canvas Manipulation Controls */}
      <div className="hidden lg:flex items-center gap-1.5 shrink-0">
        <div className="inline-flex items-center rounded-lg border border-slate-800 bg-slate-900/80 p-0.5">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className="h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-35 transition-colors"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            title="Redo (Ctrl+Shift+Z)"
            aria-label="Redo"
            className="h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-35 transition-colors"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="inline-flex items-center rounded-lg border border-slate-800 bg-slate-900/80 h-8 px-1 gap-0.5">
          <button
            type="button"
            onClick={() => onZoomChange(Math.max(50, zoomPct - 10))}
            aria-label="Perkecil zoom"
            className="h-6 w-6 inline-flex items-center justify-center rounded text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <Minus className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => onZoomChange(100)}
            title="Reset zoom ke 100%"
            className="px-1.5 text-[11px] font-mono tabular-nums text-slate-200 hover:text-white whitespace-nowrap"
          >
            {zoomPct}%
          </button>
          <button
            type="button"
            onClick={() => onZoomChange(Math.min(150, zoomPct + 10))}
            aria-label="Perbesar zoom"
            className="h-6 w-6 inline-flex items-center justify-center rounded text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleGrid}
          title="Tampilkan Grid & Area Aman"
          className={`h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
            showGrid
              ? 'border-indigo-500/60 bg-indigo-500/20 text-indigo-200'
              : 'border-slate-800 bg-slate-900/80 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Grid3x3 className="h-3.5 w-3.5" />
          <span>Grid</span>
        </button>

        <button
          type="button"
          onClick={onToggleSnap}
          title="Smart Snap & Garis Bantu"
          className={`h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
            snapEnabled
              ? 'border-indigo-500/60 bg-indigo-500/20 text-indigo-200'
              : 'border-slate-800 bg-slate-900/80 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Magnet className="h-3.5 w-3.5" />
          <span>Snap</span>
        </button>

        <button
          type="button"
          onClick={onTogglePreviewOnly}
          title="Mode Preview Bersih (seperti Output Proyektor)"
          className={`h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
            previewOnly
              ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
              : 'border-slate-800 bg-slate-900/80 text-slate-400 hover:text-slate-200'
          }`}
        >
          {previewOnly ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span>Preview</span>
        </button>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onRestoreDefault}
          title="Pulihkan Pengaturan Bawaan / Asli"
          className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Pulihkan</span>
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={onSaveAs}
          title="Simpan sebagai salinan baru"
          className="hidden sm:inline-flex h-8 px-2.5 items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900 text-xs font-medium text-slate-200 hover:bg-slate-800 hover:text-white disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
        >
          <span>Simpan Sebagai</span>
          <ChevronDown className="h-3 w-3 opacity-70" />
        </button>

        {onSaveDefaultAll && mode === 'theme' && (
          <button
            type="button"
            disabled={saving}
            onClick={onSaveDefaultAll}
            className="hidden xl:inline-flex h-8 px-3 items-center gap-1.5 rounded-lg border border-indigo-400/40 bg-indigo-500/20 text-xs font-medium text-indigo-100 hover:bg-indigo-500/30 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Jadikan Default</span>
          </button>
        )}

        <button
          type="button"
          disabled={saving}
          onClick={onSave}
          className="h-8 px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Save className="h-3.5 w-3.5" />
          <span>{saving ? 'Menyimpan...' : 'Simpan'}</span>
        </button>

        <button
          type="button"
          onClick={onClose}
          title="Tutup Editor (Esc)"
          aria-label="Tutup Editor"
          className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-400 hover:bg-rose-500/20 hover:border-rose-400/40 hover:text-rose-200 transition-colors shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
