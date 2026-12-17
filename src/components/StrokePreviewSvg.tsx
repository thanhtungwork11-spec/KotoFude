import React, { useEffect, useState } from 'react';
import rawStrokes from '../data/kanjivg-strokes.json';
import type { KanjiVGEntry } from '../types';

const STROKES_DB = rawStrokes as unknown as Record<string, KanjiVGEntry>;

interface StrokePreviewSvgProps {
  char: string;
  size?: number;
  autoPlay?: boolean;
  loop?: boolean;
  showNumbers?: boolean;
  showGrid?: boolean;
  playTrigger?: number;
  strokeDurationMs?: number;
  className?: string;
}

/**
 * Renders an authentic KanjiVG calligraphy specimen with progressive wet-ink
 * stroke-dashoffset drawing (each stroke glides smoothly from start to finish).
 */
export const StrokePreviewSvg: React.FC<StrokePreviewSvgProps> = ({
  char,
  size = 180,
  autoPlay = false,
  loop = false,
  showNumbers = true,
  showGrid = true,
  playTrigger = 0,
  strokeDurationMs = 430,
  className = '',
}) => {
  const entry = STROKES_DB[char];
  const [drawnIdx, setDrawnIdx] = useState<number>(entry ? entry.s.length : 0);
  const [activeIdx, setActiveIdx] = useState<number>(-1);
  const [runKey, setRunKey] = useState<number>(0);

  useEffect(() => {
    if (!entry) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if ((!autoPlay && playTrigger === 0) || prefersReduced) {
      setDrawnIdx(entry.s.length);
      setActiveIdx(-1);
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    const startCycle = () => {
      if (cancelled) return;
      setRunKey((k) => k + 1);
      setDrawnIdx(0);
      setActiveIdx(-1);

      let idx = 0;
      const step = () => {
        if (cancelled) return;
        if (idx >= entry.s.length) {
          setActiveIdx(-1);
          if (loop) {
            timer = setTimeout(startCycle, 1600);
          }
          return;
        }
        setActiveIdx(idx);
        setDrawnIdx(idx + 1);
        idx += 1;
        timer = setTimeout(step, strokeDurationMs + 70);
      };

      timer = setTimeout(step, 90);
    };

    startCycle();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [char, autoPlay, loop, playTrigger, entry, strokeDurationMs]);

  if (!entry) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`flex items-center justify-center rounded-2xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/50 dark:bg-sumi-dark-surface font-serif-jp text-6xl ${className}`}
      >
        {char}
      </div>
    );
  }

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative rounded-2xl border border-border-washi dark:border-sumi-dark-border bg-[#FFFDF8] dark:bg-[#191816] shadow-inner overflow-hidden select-none ${className}`}
    >
      {/* Subtle corner calligraphy registration marks */}
      <span className="pointer-events-none absolute top-2 left-2 w-2.5 h-2.5 border-t border-l border-vermilion/40" />
      <span className="pointer-events-none absolute top-2 right-2 w-2.5 h-2.5 border-t border-r border-vermilion/40" />
      <span className="pointer-events-none absolute bottom-2 left-2 w-2.5 h-2.5 border-b border-l border-vermilion/40" />
      <span className="pointer-events-none absolute bottom-2 right-2 w-2.5 h-2.5 border-b border-r border-vermilion/40" />

      <svg
        key={`${char}-${runKey}`}
        viewBox="0 0 109 109"
        className="w-full h-full"
        aria-label={`Thứ tự nét chữ ${char} (${entry.s.length} nét)`}
      >
        {/* Traditional Japanese 4-quadrant writing grid (十字リーダー) */}
        {showGrid && (
          <g stroke="currentColor" className="text-border-washi dark:text-sumi-dark-border">
            <line x1="54.5" y1="6" x2="54.5" y2="103" strokeWidth="0.55" strokeDasharray="2.5 2.5" />
            <line x1="6" y1="54.5" x2="103" y2="54.5" strokeWidth="0.55" strokeDasharray="2.5 2.5" />
            <line x1="6" y1="6" x2="103" y2="103" strokeWidth="0.3" strokeDasharray="1.5 3.5" strokeOpacity="0.45" />
            <line x1="103" y1="6" x2="6" y2="103" strokeWidth="0.3" strokeDasharray="1.5 3.5" strokeOpacity="0.45" />
            <rect x="6" y="6" width="97" height="97" fill="none" strokeWidth="0.55" strokeOpacity="0.7" />
          </g>
        )}

        {/* Ghost faint full character */}
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-sumi/9 dark:text-sumi-dark-text/10"
        >
          {entry.s.map((d, i) => (
            <path key={`ghost-${i}`} d={d} />
          ))}
        </g>

        {/* Wet-ink progressively drawn strokes */}
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {entry.s.map((d, i) => {
            const isVisible = i < drawnIdx;
            const isCurrent = i === activeIdx;
            return (
              <path
                key={`stroke-${i}`}
                d={d}
                pathLength={100}
                strokeWidth={isCurrent ? 4.6 : 4.0}
                style={{
                  strokeDasharray: 100,
                  strokeDashoffset: isVisible ? 0 : 100,
                  transition: isVisible
                    ? `stroke-dashoffset ${strokeDurationMs}ms cubic-bezier(0.22, 1, 0.36, 1), stroke 220ms ease`
                    : 'none',
                }}
                className={
                  isCurrent
                    ? 'stroke-vermilion'
                    : 'stroke-sumi dark:stroke-sumi-dark-text'
                }
              />
            );
          })}
        </g>

        {/* Stroke numbers */}
        {showNumbers &&
          entry.n.slice(0, drawnIdx).map(([x, y], i) => (
            <text
              key={`num-${i}`}
              x={x}
              y={y}
              fontSize="6.2"
              fontFamily="var(--font-mono)"
              fontWeight="700"
              className={
                i === activeIdx
                  ? 'fill-vermilion'
                  : 'fill-indigo-jp dark:fill-kintsugi'
              }
            >
              {i + 1}
            </text>
          ))}
      </svg>
    </div>
  );
};

export function hasStrokeData(char: string): boolean {
  return Boolean(STROKES_DB[char]);
}

export function getStrokeEntry(char: string): KanjiVGEntry | undefined {
  return STROKES_DB[char];
}
