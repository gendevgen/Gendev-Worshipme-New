import React, { useMemo } from 'react';
import { Crown, Film, Sparkles } from 'lucide-react';
import type { WorshipTheme } from '@/src/types';
import { MOTION_BACKDROP_PRESETS } from '@/src/utils/worshipThemes';
import { MOTION_ENGINE_PRESETS } from '@/src/components/MotionCanvasRenderer';
import { isVipFourTheme } from '@/src/utils/vipFourThemes';
import { resolveFontStack } from '@/src/utils/dynamicLyrics';

interface ThemeThumbnailPreviewProps {
  theme: WorshipTheme;
  className?: string;
  compact?: boolean;
}

/**
 * Lightweight zero-lag 16:9 miniature visual preview for theme lists.
 * Uses pure CSS gradients / lazy-loaded images instead of canvases or videos
 * so scrolling 80+ themes stays 60fps even on low-spec church laptops.
 */
export const ThemeThumbnailPreview = React.memo(function ThemeThumbnailPreview({
  theme,
  className = '',
  compact = false,
}: ThemeThumbnailPreviewProps) {
  const typ = theme.typography;
  const isVip = isVipFourTheme(theme);

  const backdropStyle = useMemo<React.CSSProperties>(() => {
    if (theme.backgroundType === 'color') {
      return { backgroundColor: theme.backgroundColor || '#090D1F' };
    }
    if (theme.backgroundType === 'motion') {
      const m2 = MOTION_ENGINE_PRESETS.find((p) => p.id === theme.motionPreset);
      if (m2?.previewGradient) return { background: m2.previewGradient };
      const m1 = MOTION_BACKDROP_PRESETS.find((p) => p.id === theme.motionPreset);
      if (m1?.previewGradient) return { background: m1.previewGradient };
      if (theme.customMotionPalette?.base && theme.customMotionPalette?.glow1) {
        const g2 = theme.customMotionPalette.glow2 || theme.customMotionPalette.base;
        return {
          background: `linear-gradient(135deg, ${theme.customMotionPalette.base}, ${theme.customMotionPalette.glow1}, ${g2})`,
        };
      }
      return { background: 'linear-gradient(135deg, #0b1120 0%, #1e1b4b 55%, #4338ca 100%)' };
    }
    return { backgroundColor: theme.backgroundColor || '#090D1F' };
  }, [
    theme.backgroundType,
    theme.backgroundColor,
    theme.motionPreset,
    theme.customMotionPalette,
  ]);

  const overlayOpacity = Math.min(
    0.72,
    Math.max(0.12, Number(typ.backgroundOverlayOpacity ?? 0.3))
  );
  const textColor = typ.textColor || '#FFFFFF';
  const accentColor = typ.accentColor || '#FACC15';
  const bandColor = typ.vipBandColor || accentColor;
  const resolveContrastInk = (bgHex: string, preferredHex: string): string => {
    const lum = (hex: string): number | null => {
      const clean = (hex || '').replace('#', '').trim();
      const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.slice(0, 6);
      if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
      const r = parseInt(full.slice(0, 2), 16) / 255;
      const g = parseInt(full.slice(2, 4), 16) / 255;
      const b = parseInt(full.slice(4, 6), 16) / 255;
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const bgL = lum(bgHex);
    const fgL = lum(preferredHex);
    if (bgL === null || fgL === null) return preferredHex;
    if (Math.abs(bgL - fgL) >= 0.35) return preferredHex;
    return bgL > 0.55 ? '#0F172A' : '#FFFFFF';
  };
  const vipPillTextColor = resolveContrastInk(bandColor, textColor);
  const isVideo = theme.backgroundType === 'video';
  const isImage = theme.backgroundType === 'image' && Boolean(theme.backgroundUrl);
  const fontStack = resolveFontStack(typ.fontFamily);

  return (
    <div
      className={`relative aspect-video overflow-hidden rounded-md border border-white/10 bg-[#090D1F] select-none shrink-0 ${className}`}
      style={backdropStyle}
      aria-hidden="true"
    >
      {isImage && (
        <img
          src={theme.backgroundUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
          style={{
            objectPosition: theme.backgroundPosition || 'center center',
            objectFit: theme.backgroundSize === 'contain' ? 'contain' : 'cover',
          }}
        />
      )}
      {isVideo && theme.backgroundUrl && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(135deg, #111827 0%, #312e81 55%, #0f172a 100%)',
          }}
        />
      )}

      {/* Overlay tint matching theme config */}
      <div
        className="absolute inset-0"
        style={{ backgroundColor: `rgba(0,0,0,${overlayOpacity.toFixed(2)})` }}
      />

      {/* Miniature Typography / VIP Band Visual */}
      <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-1.5 text-center">
        {isVip ? (
          <div className="flex flex-col items-center justify-center -rotate-3">
            <span
              className="rounded-[2px] px-1.5 py-0.5 leading-none shadow-sm font-bold truncate max-w-full"
              style={{
                backgroundColor: bandColor,
                color: vipPillTextColor,
                fontFamily: fontStack,
                fontSize: compact ? '7px' : '9px',
                boxShadow: `0 1px 0 ${accentColor}`,
              }}
            >
              Smua Baik
            </span>
            <span
              className="mt-0.5 h-[2px] w-7 rounded-full"
              style={{ backgroundColor: accentColor }}
            />
          </div>
        ) : typ.textEffect === 'glass_pill' || typ.textEffect === 'square_frame' ? (
          <span
            className="rounded border px-1.5 py-0.5 leading-none font-bold"
            style={{
              fontFamily: fontStack,
              fontSize: compact ? '8px' : '10px',
              color: textColor,
              borderColor: accentColor,
              backgroundColor: 'rgba(10,12,24,0.52)',
            }}
          >
            Aa
          </span>
        ) : (
          <div className="flex flex-col items-center leading-none">
            <span
              className="font-bold tracking-tight"
              style={{
                fontFamily: fontStack,
                fontSize: compact ? '9px' : '12px',
                color: textColor,
                textShadow: typ.textShadow ? '0 1px 4px rgba(0,0,0,0.85)' : undefined,
              }}
            >
              Aa
            </span>
            <span
              className="mt-0.5 h-[1.5px] w-4 rounded-full opacity-90"
              style={{ backgroundColor: accentColor }}
            />
          </div>
        )}
      </div>

      {/* Tiny corner badge */}
      {isVip ? (
        <span className="absolute top-0.5 right-0.5 inline-flex items-center justify-center rounded bg-black/65 p-[2px] text-amber-300">
          <Crown className={compact ? 'h-2 w-2' : 'h-2.5 w-2.5'} />
        </span>
      ) : theme.backgroundType === 'motion' ? (
        <span className="absolute top-0.5 right-0.5 inline-flex items-center justify-center rounded bg-black/60 p-[2px] text-violet-200">
          <Sparkles className={compact ? 'h-2 w-2' : 'h-2.5 w-2.5'} />
        </span>
      ) : isVideo ? (
        <span className="absolute top-0.5 right-0.5 inline-flex items-center justify-center rounded bg-black/60 p-[2px] text-sky-200">
          <Film className={compact ? 'h-2 w-2' : 'h-2.5 w-2.5'} />
        </span>
      ) : null}
    </div>
  );
});
