import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { speakJapanese } from '../utils/audio';

/**
 * 1. Carved Vermilion Shuin / Hanko Woodblock Stamp
 * Supports an animated "slam onto Washi paper" with ink ripple!
 */
export const HankoStamp: React.FC<{
  text: string;
  sub?: string;
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
  className?: string;
}> = ({ text, sub, size = 'md', animated = false, className = '' }) => {
  const dims =
    size === 'sm'
      ? 'w-9 h-9 text-xs rounded-[6px] border-[1.75px]'
      : size === 'lg'
        ? 'w-16 h-16 text-2xl rounded-xl border-[2.5px]'
        : 'w-11 h-11 text-sm rounded-lg border-2';

  return (
    <div className={`relative inline-flex items-center justify-center select-none ${className}`}>
      {animated && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-xl border-2 border-vermilion/50 animate-ink-ripple"
        />
      )}
      <div
        className={`${dims} ${
          animated ? 'animate-hanko-slam' : ''
        } border-vermilion text-vermilion bg-vermilion/[0.06] dark:bg-vermilion/[0.12] flex flex-col items-center justify-center font-bold leading-none shadow-[inset_0_0_0_1.5px_rgba(200,62,43,0.18)]`}
        style={{ fontFamily: 'var(--font-display-jp)' }}
      >
        <span>{text}</span>
        {sub && <span className="text-[8px] font-mono tracking-tighter mt-0.5">{sub}</span>}
      </div>
    </div>
  );
};

/**
 * 2. Odometer Rolling Counter (taste-skill dealt moment: counter-rolls)
 * Smoothly rolls up to target integer once when entering viewport.
 */
export const RollingCounter: React.FC<{
  value: number;
  suffix?: string;
  durationMs?: number;
  className?: string;
}> = ({ value, suffix = '', durationMs = 1050, className = '' }) => {
  const [display, setDisplay] = useState<number>(value);
  const ref = useRef<HTMLSpanElement | null>(null);
  const hasRunRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || hasRunRef.current) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(value);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !hasRunRef.current) {
          hasRunRef.current = true;
          const start = performance.now();
          const tick = (now: number) => {
            const p = Math.min(1, (now - start) / durationMs);
            // cubic-bezier(.22,1,.36,1) approximation easeOutQuint
            const eased = 1 - Math.pow(1 - p, 4);
            setDisplay(Math.round(eased * value));
            if (p < 1) requestAnimationFrame(tick);
          };
          setDisplay(0);
          requestAnimationFrame(tick);
          io.disconnect();
        }
      },
      { threshold: 0.35 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [value, durationMs]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {display}
      {suffix}
    </span>
  );
};

/**
 * 3. Scroll-Scrubbed Word-Highlight Manifesto (taste-skill moment: word-highlight)
 * Words transition from muted stone to deep Sumi ink (and Vermilion on accented words)
 * smoothly scrubbed to scroll position.
 */
export const WordHighlightStatement: React.FC<{
  segments: { text: string; accent?: boolean }[];
  jpVertical?: string;
}> = ({ segments, jpVertical = '一画ずつ、美しく' }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const words = segments.flatMap((seg) =>
    seg.text
      .trim()
      .split(/\s+/)
      .map((w) => ({ word: w, accent: Boolean(seg.accent) }))
  );

  const [litCount, setLitCount] = useState<number>(words.length);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setLitCount(words.length);
      return;
    }

    const update = () => {
      const el = containerRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const start = vh * 0.86;
      const end = vh * 0.36;
      const t = Math.max(0, Math.min(1, (start - r.top) / Math.max(1, start - end + r.height * 0.55)));
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      setLitCount(atBottom ? words.length : Math.round(t * words.length));
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [words.length]);

  return (
    <div ref={containerRef} className="relative flex items-center justify-between gap-8">
      <p className="font-serif-jp text-2xl sm:text-4xl lg:text-[2.65rem] font-semibold leading-[1.42] tracking-tight max-w-4xl">
        {words.map((item, idx) => {
          const isOn = idx < litCount;
          return (
            <React.Fragment key={idx}>
              <span
                className={`transition-colors duration-200 ${
                  isOn
                    ? item.accent
                      ? 'text-vermilion'
                      : 'text-sumi dark:text-sumi-dark-text'
                    : 'text-sumi/22 dark:text-sumi-dark-text/20'
                }`}
              >
                {item.word}
              </span>{' '}
            </React.Fragment>
          );
        })}
      </p>

      {/* Vertical Japanese Calligraphy Scroll Column on Desktop */}
      <div
        aria-hidden="true"
        className="hidden lg:flex flex-col items-center gap-3 shrink-0 pr-2 select-none"
      >
        <span className="w-px h-10 bg-vermilion/40" />
        <span className="tategaki text-xl text-sumi-muted/70 dark:text-sumi-dark-muted/70">
          {jpVertical}
        </span>
        <HankoStamp text="道" size="sm" />
      </div>
    </div>
  );
};

/**
 * 4. Pulsing Node-and-Line Han-Viet Conversion Diagram (taste-skill diagrams.md)
 * Shows signal comets traveling from Vietnamese Han-Viet -> Rule #19 -> Japanese On'yomi -> N5 Jukugo.
 * Includes pause button per taste-skill motion.md rule (>5s loop gets 32px pause disc).
 */
export const HanVietPulseDiagram: React.FC = () => {
  const [paused, setPaused] = useState(false);
  const [cycleKey, setCycleKey] = useState(0);

  const lanes = [
    { hv: 'NIÊN', kanji: '年', on: 'ネン', word: '来年 (らいねん)', reading: 'らいねん', vi: 'Năm sau', y: 58 },
    { hv: 'ĐIỆN', kanji: '電', on: 'デン', word: '電車 (でんしゃ)', reading: 'でんしゃ', vi: 'Tàu điện', y: 140 },
    { hv: 'THIÊN', kanji: '天', on: 'テン', word: '天気 (てんき)', reading: 'てんき', vi: 'Thời tiết', y: 222 },
  ];

  return (
    <div
      onMouseEnter={() => {
        if (!paused) setCycleKey((k) => k + 1);
      }}
      className="relative rounded-2xl border border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-surface p-5 overflow-hidden"
    >
      <div className="flex items-center justify-between mb-3">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-vermilion font-semibold">
            Sơ đồ chuyển âm trực quan • Bấm từ để nghe
          </span>
          <h4 className="font-serif-jp font-bold text-base text-sumi dark:text-sumi-dark-text">
            Từ âm Hán-Việt suy ra âm On & Từ ghép N5 trong 1 nhịp
          </h4>
        </div>

        {/* 32px Pause Disc per taste-skill motion.md */}
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? 'Tiếp tục hiệu ứng dòng chảy' : 'Tạm dừng hiệu ứng dòng chảy'}
          title={paused ? 'Chạy mạch tín hiệu' : 'Tạm dừng'}
          className="w-8 h-8 rounded-full border border-border-washi dark:border-sumi-dark-border bg-washi-surface dark:bg-sumi-dark-card flex items-center justify-center text-sumi-muted hover:text-vermilion transition-colors"
        >
          {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
        </button>
      </div>

      <svg
        key={cycleKey}
        viewBox="0 0 640 280"
        className="w-full h-auto select-none"
        role="img"
        aria-label="Sơ đồ chuyển âm Hán-Việt vần -iên sang âm On -en trong tiếng Nhật"
      >
        {/* Connecting Hairlines + Animated Vermilion Comets */}
        {lanes.map((lane, i) => {
          const leftPath = `M 140 ${lane.y} C 195 ${lane.y}, 200 140, 248 140`;
          const rightPath = `M 392 140 C 440 140, 445 ${lane.y}, 495 ${lane.y}`;
          return (
            <g key={lane.kanji}>
              <path
                d={leftPath}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                className="text-border-washi dark:text-sumi-dark-border"
              />
              <path
                d={rightPath}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                className="text-border-washi dark:text-sumi-dark-border"
              />
              {!paused && (
                <>
                  <path
                    d={leftPath}
                    fill="none"
                    stroke="#C83E2B"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    className="animate-diagram-comet"
                    style={{ animationDelay: `${i * 320}ms` }}
                  />
                  <path
                    d={rightPath}
                    fill="none"
                    stroke="#C83E2B"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    className="animate-diagram-comet"
                    style={{ animationDelay: `${480 + i * 320}ms` }}
                  />
                </>
              )}
            </g>
          );
        })}

        {/* Left Nodes: Hán-Việt Input */}
        {lanes.map((lane) => (
          <g
            key={`in-${lane.kanji}`}
            onClick={() => speakJapanese(lane.on, 0.88)}
            className="cursor-pointer"
          >
            <rect
              x="12"
              y={lane.y - 24}
              width="128"
              height="48"
              rx="12"
              className="fill-washi-surface dark:fill-sumi-dark-card stroke-border-washi dark:stroke-sumi-dark-border"
              strokeWidth="1.2"
            />
            <text
              x="34"
              y={lane.y + 7}
              fontSize="22"
              fontWeight="700"
              fontFamily="var(--font-display-jp)"
              className="fill-sumi dark:fill-sumi-dark-text"
            >
              {lane.kanji}
            </text>
            <text
              x="66"
              y={lane.y - 2}
              fontSize="11"
              fontWeight="700"
              fontFamily="var(--font-mono)"
              className="fill-vermilion"
            >
              {lane.hv}
            </text>
            <text
              x="66"
              y={lane.y + 13}
              fontSize="10"
              fontFamily="var(--font-sans)"
              className="fill-sumi-muted dark:fill-sumi-dark-muted"
            >
              vần -iên
            </text>
          </g>
        ))}

        {/* Center Core Hub: Rule #19 */}
        <g>
          <rect
            x="248"
            y="102"
            width="144"
            height="76"
            rx="16"
            className="fill-sumi dark:fill-[#2C2824]"
          />
          <rect
            x="252"
            y="106"
            width="136"
            height="68"
            rx="13"
            fill="none"
            stroke="#C83E2B"
            strokeOpacity="0.55"
            strokeWidth="1"
          />
          <text
            x="320"
            y="131"
            textAnchor="middle"
            fontSize="10"
            fontFamily="var(--font-mono)"
            fontWeight="600"
            fill="#E8A598"
          >
            QUY TẮC #19
          </text>
          <text
            x="320"
            y="154"
            textAnchor="middle"
            fontSize="16"
            fontFamily="var(--font-mono)"
            fontWeight="700"
            fill="#FFFDF9"
          >
            -iên → エン
          </text>
        </g>

        {/* Right Nodes: Output On'yomi + Jukugo */}
        {lanes.map((lane) => (
          <g
            key={`out-${lane.kanji}`}
            onClick={() => speakJapanese(lane.reading, 0.9)}
            className="cursor-pointer"
          >
            <rect
              x="495"
              y={lane.y - 26}
              width="133"
              height="52"
              rx="12"
              className="fill-washi-surface dark:fill-sumi-dark-card stroke-vermilion/35"
              strokeWidth="1.2"
            />
            <text
              x="510"
              y={lane.y - 4}
              fontSize="13"
              fontWeight="700"
              fontFamily="var(--font-jp)"
              className="fill-vermilion"
            >
              {lane.on} • {lane.word.split(' ')[0]}
            </text>
            <text
              x="510"
              y={lane.y + 14}
              fontSize="11"
              fontFamily="var(--font-sans)"
              className="fill-sumi-muted dark:fill-sumi-dark-muted"
            >
              {lane.vi} 🔊
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};

/**
 * 5. Serene Kyoto Ambient Sakura / Gold-Ink Dust Layer
 * Pure CSS GPU transform, optional toggle, zero pointer interference.
 */
const PETALS = [
  { left: '7%', size: 9, duration: '19s', delay: '0s' },
  { left: '22%', size: 7, duration: '24s', delay: '4s' },
  { left: '41%', size: 10, duration: '21s', delay: '9s' },
  { left: '63%', size: 8, duration: '26s', delay: '2s' },
  { left: '79%', size: 9, duration: '22s', delay: '7s' },
  { left: '91%', size: 7, duration: '25s', delay: '12s' },
];

export const SakuraAmbientLayer: React.FC<{ enabled?: boolean }> = ({ enabled = true }) => {
  if (!enabled) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {PETALS.map((p, idx) => (
        <span
          key={idx}
          style={{
            left: p.left,
            width: p.size,
            height: p.size * 1.35,
            animationDuration: p.duration,
            animationDelay: p.delay,
          }}
          className="animate-sakura absolute -top-6 rounded-tl-full rounded-br-full rounded-tr-sm rounded-bl-sm bg-vermilion/18 dark:bg-vermilion/22"
        />
      ))}
    </div>
  );
};
