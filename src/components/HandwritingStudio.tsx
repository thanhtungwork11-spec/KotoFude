import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eraser,
  Eye,
  EyeOff,
  Grid,
  Hand,
  HelpCircle,
  Keyboard,
  PenTool,
  Play,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  Volume2,
  AlertTriangle,
  X,
} from 'lucide-react';
import type {
  BrushType,
  GradingStrictness,
  TabletSettings,
  UserProgress,
  WritingMode,
} from '../types';
import { HIRAGANA_BASIC, KATAKANA_BASIC } from '../data/kana';
import { KANJI_N5 } from '../data/kanji';
import { getStrokeEntry } from './StrokePreviewSvg';
import {
  gradeSingleStroke,
  gradeWholeCharacter,
  sampleKanjiVGPath,
  type Point2D,
} from '../utils/strokeGrader';
import { speakJapanese } from '../utils/audio';
import { HankoStamp } from './JapaneseMotifs';

interface HandwritingStudioProps {
  initialChar?: string;
  progress: UserProgress;
  onUpdateTabletSettings: (patch: Partial<TabletSettings>) => void;
  onRecordPractice: (char: string, score: number) => void;
}

interface DrawPoint {
  x: number; // canvas CSS px
  y: number;
  pressure: number;
  time: number;
}

interface DrawnStroke {
  points: DrawPoint[];
  brush: BrushType;
  baseWidth: number;
}

type CharBankTab = 'hiragana' | 'katakana' | 'confusable' | 'kanji';

const CONFUSABLE_CHARS = ['シ', 'ツ', 'ソ', 'ン', 'ぬ', 'め', 'わ', 'れ', 'ね', 'る', 'ろ', 'は', 'ほ', 'あ', 'お', 'ク', 'ケ'];

const CANVAS_SIZE = 420; // CSS px (scaled by DPR internally)

function drawCalligraphicStroke(
  ctx: CanvasRenderingContext2D,
  points: DrawPoint[],
  brush: BrushType,
  baseWidth: number,
  color: string
) {
  if (points.length === 0) return;

  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = brush === 'pencil' ? 0.78 : 0.96;

  if (points.length === 1) {
    const r = Math.max(1.5, (baseWidth * (0.45 + points[0].pressure * 0.75)) / 2);
    ctx.beginPath();
    ctx.arc(points[0].x, points[0].y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  for (let i = 1; i < points.length; i++) {
    const p0 = points[i - 1];
    const p1 = points[i];
    const dt = Math.max(1, p1.time - p0.time);
    const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
    const velocity = dist / dt; // px/ms

    const avgP = (p0.pressure + p1.pressure) / 2;
    let width = baseWidth;

    if (brush === 'fude') {
      // Authentic calligraphic pressure + velocity tapering
      const speedFactor = Math.max(0.55, Math.min(1.18, 1.12 - velocity * 0.28));
      const pressureFactor = 0.28 + Math.pow(avgP, 0.85) * 1.25;
      // Taper slightly on the last 3 points for brush lift
      const tailFactor = i >= points.length - 3 ? 0.78 : 1;
      width = Math.max(2, baseWidth * pressureFactor * speedFactor * tailFactor);
    } else if (brush === 'gel') {
      width = Math.max(2, baseWidth * 0.65 * (0.8 + avgP * 0.35));
    } else {
      // Pencil
      width = Math.max(1.5, baseWidth * 0.55 * (0.65 + avgP * 0.65));
    }

    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    if (i < points.length - 1) {
      const midX = (p0.x + p1.x) / 2;
      const midY = (p0.y + p1.y) / 2;
      ctx.quadraticCurveTo(p0.x, p0.y, midX, midY);
    } else {
      ctx.lineTo(p1.x, p1.y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** High-DPI free-practice cell with authentic Japanese 十字リーダー writing grid */
const SHEET_CELL_RES = 240;

const PracticeSheetCell: React.FC<{
  char: string;
  showGuide: boolean;
  brush: BrushType;
  strokeWidth: number;
  penOnly: boolean;
  isDark: boolean;
  clearTrigger: number;
  index: number;
}> = ({ char, showGuide, brush, strokeWidth, penOnly, isDark, clearTrigger, index }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const currentPtsRef = useRef<DrawPoint[]>([]);
  const strokesRef = useRef<DrawnStroke[]>([]);
  const [hasInk, setHasInk] = useState(false);
  const entry = getStrokeEntry(char);
  const cellBrushWidth = Math.max(5, Math.round(strokeWidth * 0.68));

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, SHEET_CELL_RES, SHEET_CELL_RES);

    const ink = isDark ? '#F3EEE4' : '#181715';
    for (const s of strokesRef.current) {
      drawCalligraphicStroke(ctx, s.points, s.brush, s.baseWidth, ink);
    }
    if (currentPtsRef.current.length > 0) {
      drawCalligraphicStroke(ctx, currentPtsRef.current, brush, cellBrushWidth, ink);
    }
  }, [brush, cellBrushWidth, isDark]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = SHEET_CELL_RES * dpr;
    canvas.height = SHEET_CELL_RES * dpr;
    redraw();
  }, [redraw]);

  useEffect(() => {
    strokesRef.current = [];
    currentPtsRef.current = [];
    setHasInk(false);
    redraw();
  }, [char, clearTrigger, redraw]);

  const toLocal = (e: React.PointerEvent<HTMLCanvasElement> | PointerEvent): DrawPoint => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const scaleX = SHEET_CELL_RES / rect.width;
    const scaleY = SHEET_CELL_RES / rect.height;
    const rawP = e.pointerType === 'pen' ? e.pressure : 0.52;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
      pressure: rawP > 0 ? rawP : 0.5,
      time: performance.now(),
    };
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (penOnly && e.pointerType !== 'pen') return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    currentPtsRef.current = [toLocal(e)];
    redraw();
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    if (penOnly && e.pointerType !== 'pen') return;
    const coalesced = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
    for (const ev of coalesced) {
      currentPtsRef.current.push(toLocal(ev));
    }
    redraw();
  };

  const handleUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    if (currentPtsRef.current.length > 0) {
      strokesRef.current.push({
        points: currentPtsRef.current,
        brush,
        baseWidth: cellBrushWidth,
      });
      setHasInk(true);
    }
    currentPtsRef.current = [];
    redraw();
  };

  const handleClearOne = (e: React.MouseEvent) => {
    e.stopPropagation();
    strokesRef.current = [];
    currentPtsRef.current = [];
    setHasInk(false);
    redraw();
  };

  return (
    <div className="group relative aspect-square rounded-lg border border-[#D4CBB8] dark:border-sumi-dark-border bg-[#FFFDF8] dark:bg-[#191816] overflow-hidden shadow-[inset_0_0_0_1px_rgba(24,23,21,0.03)]">
      {/* Authentic Japanese 十字リーダー (4-quadrant writing grid + inner frame + optional ghost) */}
      <svg
        viewBox="0 0 109 109"
        className="absolute inset-0 w-full h-full pointer-events-none select-none"
      >
        <rect
          x="6.5"
          y="6.5"
          width="96"
          height="96"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.45"
          strokeOpacity="0.55"
          className="text-border-washi dark:text-sumi-dark-border"
        />
        <line
          x1="54.5"
          y1="0"
          x2="54.5"
          y2="109"
          stroke="currentColor"
          strokeWidth="0.65"
          strokeDasharray="2.5 2.5"
          className="text-vermilion/28 dark:text-vermilion/35"
        />
        <line
          x1="0"
          y1="54.5"
          x2="109"
          y2="54.5"
          stroke="currentColor"
          strokeWidth="0.65"
          strokeDasharray="2.5 2.5"
          className="text-vermilion/28 dark:text-vermilion/35"
        />
        <line
          x1="6.5"
          y1="6.5"
          x2="102.5"
          y2="102.5"
          stroke="currentColor"
          strokeWidth="0.3"
          strokeDasharray="1.5 3.5"
          strokeOpacity="0.35"
          className="text-border-washi dark:text-sumi-dark-border"
        />
        <line
          x1="102.5"
          y1="6.5"
          x2="6.5"
          y2="102.5"
          stroke="currentColor"
          strokeWidth="0.3"
          strokeDasharray="1.5 3.5"
          strokeOpacity="0.35"
          className="text-border-washi dark:text-sumi-dark-border"
        />
        {showGuide && entry && (
          <g
            fill="none"
            stroke="currentColor"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-sumi/13 dark:text-sumi-dark-text/15"
          >
            {entry.s.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        )}
      </svg>

      <span className="absolute top-1 left-1.5 text-[9px] font-mono text-sumi-subtle/70 pointer-events-none select-none">
        {index}
      </span>

      {hasInk && (
        <button
          type="button"
          onClick={handleClearOne}
          title="Xóa riêng ô này"
          className="opacity-0 group-hover:opacity-100 focus:opacity-100 absolute top-1 right-1 z-20 w-5 h-5 rounded-md bg-washi-surface/90 dark:bg-sumi-dark-card/90 border border-border-washi dark:border-sumi-dark-border text-sumi-muted hover:text-vermilion flex items-center justify-center transition-opacity"
        >
          <X className="w-3 h-3" />
        </button>
      )}

      <canvas
        ref={canvasRef}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
        className="writing-canvas relative z-10 w-full h-full cursor-crosshair"
      />
    </div>
  );
};

export const HandwritingStudio: React.FC<HandwritingStudioProps> = ({
  initialChar = 'あ',
  progress,
  onUpdateTabletSettings,
  onRecordPractice,
}) => {
  const settings = progress.tabletSettings;
  const isDark = progress.theme === 'dark';

  const [selectedChar, setSelectedChar] = useState<string>(initialChar);
  const [bankTab, setBankTab] = useState<CharBankTab>(() => {
    if (KANJI_N5.some((k) => k.char === initialChar)) return 'kanji';
    if (KATAKANA_BASIC.some((k) => k.char === initialChar)) return 'katakana';
    return 'hiragana';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [mode, setMode] = useState<WritingMode>('guided');

  // Guided & Recall Canvas state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const activeStrokePtsRef = useRef<DrawPoint[]>([]);
  const [completedStrokes, setCompletedStrokes] = useState<DrawnStroke[]>([]);
  const [strokeScores, setStrokeScores] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<{
    type: 'idle' | 'ok' | 'error' | 'done';
    text: string;
    score?: number;
  }>({ type: 'idle', text: 'Đặt bút lên ô giấy và bắt đầu từ nét số 1.' });
  const [recallRevealed, setRecallRevealed] = useState(false);

  // Live hardware telemetry for pen tablet feedback
  const [penStatus, setPenStatus] = useState<{
    pointerType: string;
    pressure: number;
    tiltX: number;
    tiltY: number;
  }>({ pointerType: 'chưa chạm', pressure: 0, tiltX: 0, tiltY: 0 });

  // Stroke playback animation state & Full-width Practice Sheet controls
  const [animatingStrokeIdx, setAnimatingStrokeIdx] = useState<number | null>(null);
  const [sheetClearTick, setSheetClearTick] = useState(0);
  const [sheetCols, setSheetCols] = useState<4 | 6 | 8>(6);
  const [sheetRows, setSheetRows] = useState<number>(3);
  const [sheetGuideMode, setSheetGuideMode] = useState<'two' | 'row1' | 'all' | 'none'>('row1');
  const [sheetPickerOpen, setSheetPickerOpen] = useState<boolean>(false);

  useEffect(() => {
    if (initialChar && getStrokeEntry(initialChar)) {
      setSelectedChar(initialChar);
      if (KANJI_N5.some((k) => k.char === initialChar)) setBankTab('kanji');
      else if (KATAKANA_BASIC.some((k) => k.char === initialChar)) setBankTab('katakana');
      else setBankTab('hiragana');
    }
  }, [initialChar]);

  const strokeEntry = useMemo(() => getStrokeEntry(selectedChar), [selectedChar]);
  const totalStrokes = strokeEntry?.s.length ?? 0;

  // Lookup rich metadata for current character
  const charMeta = useMemo(() => {
    const h = HIRAGANA_BASIC.find((x) => x.char === selectedChar);
    if (h) {
      return {
        badge: 'Hiragana',
        primary: h.romaji,
        secondary: h.visualCue,
        detail: h.mnemonic,
        audio: h.char,
        tip: h.confusableTip,
      };
    }
    const k = KATAKANA_BASIC.find((x) => x.char === selectedChar);
    if (k) {
      return {
        badge: 'Katakana',
        primary: k.romaji,
        secondary: k.visualCue,
        detail: k.mnemonic,
        audio: k.char,
        tip: k.confusableTip,
      };
    }
    const kj = KANJI_N5.find((x) => x.char === selectedChar);
    if (kj) {
      return {
        badge: `Kanji N5 • ${kj.hanViet}`,
        primary: `${kj.hanViet} — ${kj.meaning}`,
        secondary: `On: ${kj.onyomi.join(', ') || '—'}  |  Kun: ${kj.kunyomi.join(', ') || '—'}`,
        detail: kj.mnemonic,
        audio: kj.examples[0]?.reading || kj.char,
        tip: kj.examples.map((e) => `${e.word} (${e.reading}: ${e.meaning})`).join(' • '),
      };
    }
    return {
      badge: 'Chữ tiếng Nhật',
      primary: selectedChar,
      secondary: '',
      detail: '',
      audio: selectedChar,
      tip: undefined,
    };
  }, [selectedChar]);

  // Filtered character list for quick switching
  const bankChars = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const matchedH = HIRAGANA_BASIC.filter(
        (x) => x.char.includes(q) || x.romaji.toLowerCase().includes(q)
      ).map((x) => x.char);
      const matchedK = KATAKANA_BASIC.filter(
        (x) => x.char.includes(q) || x.romaji.toLowerCase().includes(q)
      ).map((x) => x.char);
      const matchedJ = KANJI_N5.filter(
        (x) =>
          x.char.includes(q) ||
          x.hanViet.toLowerCase().includes(q) ||
          x.meaning.toLowerCase().includes(q)
      ).map((x) => x.char);
      return [...new Set([...matchedH, ...matchedK, ...matchedJ])];
    }
    if (bankTab === 'hiragana') return HIRAGANA_BASIC.map((x) => x.char);
    if (bankTab === 'katakana') return KATAKANA_BASIC.map((x) => x.char);
    if (bankTab === 'confusable') return CONFUSABLE_CHARS;
    return KANJI_N5.map((x) => x.char);
  }, [bankTab, searchQuery]);

  const resetCanvas = useCallback(
    (customMessage?: string) => {
      setCompletedStrokes([]);
      setStrokeScores([]);
      setRecallRevealed(false);
      activeStrokePtsRef.current = [];
      isDrawingRef.current = false;
      setFeedback({
        type: 'idle',
        text:
          customMessage ||
          (mode === 'guided'
            ? 'Đặt bút tại chấm đỏ số 1 và kéo theo đường nét.'
            : 'Viết chữ từ trí nhớ rồi bấm "Chấm bài & Đối chiếu".'),
      });
    },
    [mode]
  );

  // Reset when character or mode changes
  useEffect(() => {
    resetCanvas();
    setAnimatingStrokeIdx(null);
  }, [selectedChar, mode, resetCanvas]);

  // Redraw main HTML5 canvas
  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    const inkColor = isDark ? '#F2EFE9' : '#1C1B1A';
    for (const s of completedStrokes) {
      drawCalligraphicStroke(ctx, s.points, s.brush, s.baseWidth, inkColor);
    }
    if (activeStrokePtsRef.current.length > 0) {
      drawCalligraphicStroke(
        ctx,
        activeStrokePtsRef.current,
        settings.brushType,
        settings.strokeWidth,
        inkColor
      );
    }
  }, [completedStrokes, isDark, settings.brushType, settings.strokeWidth]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = CANVAS_SIZE * dpr;
    canvas.height = CANVAS_SIZE * dpr;
    redrawCanvas();
  }, [redrawCanvas, mode]);

  // Play stroke order animation sequentially
  const playStrokeAnimation = useCallback(
    (singleStrokeIndex?: number) => {
      if (!strokeEntry) return;
      if (typeof singleStrokeIndex === 'number') {
        setAnimatingStrokeIdx(singleStrokeIndex);
        setTimeout(() => setAnimatingStrokeIdx(null), 950);
        return;
      }

      let idx = 0;
      setAnimatingStrokeIdx(0);
      const timer = setInterval(() => {
        idx += 1;
        if (idx >= strokeEntry.s.length) {
          clearInterval(timer);
          setAnimatingStrokeIdx(null);
        } else {
          setAnimatingStrokeIdx(idx);
        }
      }, 620);
    },
    [strokeEntry]
  );

  const navigateChar = useCallback(
    (delta: number) => {
      if (bankChars.length === 0) return;
      const idx = bankChars.indexOf(selectedChar);
      const nextIdx = idx === -1 ? 0 : (idx + delta + bankChars.length) % bankChars.length;
      setSelectedChar(bankChars[nextIdx]);
    },
    [bankChars, selectedChar]
  );

  const handleUndo = useCallback(() => {
    setCompletedStrokes((prev) => prev.slice(0, -1));
    setStrokeScores((prev) => prev.slice(0, -1));
    setRecallRevealed(false);
    setFeedback({ type: 'idle', text: 'Đã hoàn tác nét vừa rồi.' });
  }, []);

  // Keyboard / Drawing Tablet ExpressKeys shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const key = e.key.toLowerCase();
      if (key === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (key === ' ' || key === 'c') {
        e.preventDefault();
        if (mode === 'sheet') setSheetClearTick((t) => t + 1);
        else resetCanvas();
      } else if (key === 'r') {
        e.preventDefault();
        playStrokeAnimation();
      } else if (key === 'a') {
        e.preventDefault();
        speakJapanese(charMeta.audio, 0.85);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        navigateChar(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        navigateChar(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [charMeta.audio, handleUndo, mode, navigateChar, playStrokeAnimation, resetCanvas]);

  const toCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement> | PointerEvent): DrawPoint => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const scaleX = CANVAS_SIZE / rect.width;
    const scaleY = CANVAS_SIZE / rect.height;
    const isPen = e.pointerType === 'pen';
    const pressure = isPen ? (e.pressure > 0 ? e.pressure : 0.45) : 0.55;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
      pressure,
      time: performance.now(),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (settings.penOnly && e.pointerType !== 'pen') return;
    if (mode === 'guided' && completedStrokes.length >= totalStrokes) return;

    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;

    const pt = toCanvasPoint(e);
    activeStrokePtsRef.current = [pt];
    setPenStatus({
      pointerType: e.pointerType === 'pen' ? 'Bút bảng vẽ' : e.pointerType === 'touch' ? 'Cảm ứng' : 'Chuột',
      pressure: Math.round(pt.pressure * 100),
      tiltX: Math.round(e.tiltX || 0),
      tiltY: Math.round(e.tiltY || 0),
    });
    redrawCanvas();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    if (settings.penOnly && e.pointerType !== 'pen') return;

    const events = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
    for (const ev of events) {
      activeStrokePtsRef.current.push(toCanvasPoint(ev));
    }
    const last = activeStrokePtsRef.current[activeStrokePtsRef.current.length - 1];
    if (last) {
      setPenStatus({
        pointerType: e.pointerType === 'pen' ? 'Bút bảng vẽ' : e.pointerType === 'touch' ? 'Cảm ứng' : 'Chuột',
        pressure: Math.round(last.pressure * 100),
        tiltX: Math.round(e.tiltX || 0),
        tiltY: Math.round(e.tiltY || 0),
      });
    }
    redrawCanvas();
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    const rawPts = activeStrokePtsRef.current;
    activeStrokePtsRef.current = [];
    if (rawPts.length < 2) {
      redrawCanvas();
      return;
    }

    const newStroke: DrawnStroke = {
      points: rawPts,
      brush: settings.brushType,
      baseWidth: settings.strokeWidth,
    };

    if (mode === 'guided' && strokeEntry) {
      const currentIdx = completedStrokes.length;
      const refPath = strokeEntry.s[currentIdx];
      if (!refPath) return;

      // Normalize CSS px (0..CANVAS_SIZE) to KanjiVG (0..109)
      const normalized: Point2D[] = rawPts.map((p) => ({
        x: (p.x / CANVAS_SIZE) * 109,
        y: (p.y / CANVAS_SIZE) * 109,
      }));

      const result = gradeSingleStroke(normalized, refPath, settings.strictness);
      if (result.passed) {
        const nextStrokes = [...completedStrokes, newStroke];
        const nextScores = [...strokeScores, result.score];
        setCompletedStrokes(nextStrokes);
        setStrokeScores(nextScores);

        if (nextStrokes.length >= totalStrokes) {
          const avg = Math.round(
            nextScores.reduce((a, b) => a + b, 0) / Math.max(1, nextScores.length)
          );
          setFeedback({
            type: 'done',
            score: avg,
            text: `Hoàn thành chữ 「${selectedChar}」 với độ chuẩn ${avg}%! Bấm → để chuyển chữ tiếp theo.`,
          });
          onRecordPractice(selectedChar, avg);
          speakJapanese(charMeta.audio, 0.85);
        } else {
          setFeedback({
            type: 'ok',
            score: result.score,
            text: `Nét ${currentIdx + 1}/${totalStrokes}: ${result.feedback} (${result.score}%)`,
          });
        }
      } else {
        setFeedback({
          type: 'error',
          score: result.score,
          text: `Nét ${currentIdx + 1}: ${result.feedback}`,
        });
        // Re-render without failed stroke
        redrawCanvas();
      }
    } else if (mode === 'recall') {
      setCompletedStrokes((prev) => [...prev, newStroke]);
      setFeedback({
        type: 'idle',
        text: `Đã vẽ ${completedStrokes.length + 1} nét (chữ chuẩn có ${totalStrokes} nét). Xong bấm "Chấm bài & Đối chiếu".`,
      });
    }
  };

  const handleGradeRecall = () => {
    if (!strokeEntry) return;
    const normalizedAll: Point2D[][] = completedStrokes.map((s) =>
      s.points.map((p) => ({
        x: (p.x / CANVAS_SIZE) * 109,
        y: (p.y / CANVAS_SIZE) * 109,
      }))
    );
    const res = gradeWholeCharacter(normalizedAll, strokeEntry.s, settings.strictness);
    setRecallRevealed(true);
    setFeedback({
      type: res.score >= 70 ? 'done' : 'error',
      score: res.score,
      text: `Điểm trí nhớ: ${res.score}% — ${res.feedback}`,
    });
    if (completedStrokes.length > 0) {
      onRecordPractice(selectedChar, res.score);
      speakJapanese(charMeta.audio, 0.85);
    }
  };

  // Start point dot of the current guided stroke
  const activeStartPoint = useMemo(() => {
    if (!strokeEntry || mode !== 'guided') return null;
    const idx = completedStrokes.length;
    if (idx >= strokeEntry.s.length) return null;
    const pts = sampleKanjiVGPath(strokeEntry.s[idx], 8);
    return pts[0] ?? null;
  }, [strokeEntry, mode, completedStrokes.length]);

  const activeStrokeIdx = completedStrokes.length;
  const bestRec = progress.writingRecords[selectedChar];
  const isLeftHanded = settings.handedness === 'left';

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header & Mode Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-vermilion font-semibold">
            <PenTool className="w-3.5 h-3.5" />
            書道場 • Phòng Thư pháp Bảng vẽ • Chuẩn KanjiVG
          </div>
          <h1 className="font-serif-jp text-2xl sm:text-3xl font-bold text-sumi dark:text-sumi-dark-text mt-0.5">
            Luyện bút cảm ứng lực & Chấm thứ tự nét
          </h1>
        </div>

        {/* 3 Writing Modes */}
        <div className="inline-flex p-1 rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/70 dark:bg-sumi-dark-surface self-start shrink-0">
          {[
            { id: 'guided' as WritingMode, label: '1. Đồ nét chuẩn' },
            { id: 'recall' as WritingMode, label: '2. Viết trí nhớ' },
            { id: 'sheet' as WritingMode, label: '3. Vở ô vuông' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`whitespace-nowrap px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                mode === m.id
                  ? 'bg-washi-card dark:bg-sumi-dark-card text-vermilion shadow-xs font-semibold'
                  : 'text-sumi-muted dark:text-sumi-dark-muted hover:text-sumi dark:hover:text-sumi-dark-text'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* =====================================================================
          MODE 3: FULL-WIDTH EXPANSIVE JAPANESE PRACTICE NOTEBOOK (漢字練習帳)
         ===================================================================== */}
      {mode === 'sheet' ? (
        <div className="space-y-4">
          {/* Compact Full-Width Pen-Tablet & Notebook Control Ribbon */}
          <div className="washi-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            {/* Left: Current Character + Audio + Prev/Next + Collapsible Char Picker */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="w-12 h-12 rounded-xl border border-vermilion/35 bg-vermilion/[0.06] flex items-center justify-center font-serif-jp text-2xl font-bold text-sumi dark:text-sumi-dark-text">
                {selectedChar}
              </div>
              <div className="pr-1">
                <div className="font-bold text-sm text-sumi dark:text-sumi-dark-text leading-tight">
                  {charMeta.primary}
                </div>
                <div className="text-[11px] font-mono text-sumi-muted dark:text-sumi-dark-muted">
                  {charMeta.badge} • {totalStrokes} nét
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => speakJapanese(charMeta.audio, 0.85)}
                  title="Nghe phát âm (A)"
                  className="p-2 rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion text-sumi dark:text-sumi-dark-text hover:text-vermilion"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigateChar(-1)}
                  title="Chữ trước (←)"
                  className="p-2 rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigateChar(1)}
                  title="Chữ tiếp theo (→)"
                  className="p-2 rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSheetPickerOpen((o) => !o)}
                  className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                    sheetPickerOpen
                      ? 'border-vermilion bg-vermilion text-white'
                      : 'border-border-washi dark:border-sumi-dark-border hover:border-vermilion text-sumi dark:text-sumi-dark-text'
                  }`}
                >
                  Đổi chữ (197)
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${sheetPickerOpen ? 'rotate-180' : ''}`}
                  />
                </button>
              </div>
            </div>

            {/* Right: Pen Brush, Density (4/6/8 cols), Ghost Guide, Palm Rejection, Clear */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Brush Type */}
              <div className="inline-flex p-0.5 rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/65 dark:bg-sumi-dark-surface">
                {[
                  { id: 'fude' as BrushType, label: 'Bút lông' },
                  { id: 'gel' as BrushType, label: 'Gel' },
                  { id: 'pencil' as BrushType, label: 'Chì' },
                ].map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onUpdateTabletSettings({ brushType: b.id })}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      settings.brushType === b.id
                        ? 'bg-washi-card dark:bg-sumi-dark-card text-vermilion font-semibold shadow-xs'
                        : 'text-sumi-muted'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>

              {/* Grid Columns (Cell Size) */}
              <div className="inline-flex p-0.5 rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/65 dark:bg-sumi-dark-surface">
                {([4, 6, 8] as const).map((cols) => (
                  <button
                    key={cols}
                    type="button"
                    onClick={() => setSheetCols(cols)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-medium transition-colors ${
                      sheetCols === cols
                        ? 'bg-washi-card dark:bg-sumi-dark-card text-vermilion font-bold shadow-xs'
                        : 'text-sumi-muted'
                    }`}
                    title={cols === 4 ? 'Ô lớn (4 cột)' : cols === 6 ? 'Ô chuẩn (6 cột)' : 'Nhiều ô (8 cột)'}
                  >
                    {cols} cột
                  </button>
                ))}
              </div>

              {/* Ghost Trace Guide Mode */}
              <select
                value={sheetGuideMode}
                onChange={(e) => setSheetGuideMode(e.target.value as 'two' | 'row1' | 'all' | 'none')}
                className="rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/65 dark:bg-sumi-dark-surface px-2.5 py-1.5 text-xs font-medium"
                title="Chế độ hiện nét mờ để đồ trên các ô"
              >
                <option value="row1">Nét mờ: Hàng 1</option>
                <option value="two">Nét mờ: 2 ô đầu</option>
                <option value="all">Nét mờ: Toàn trang</option>
                <option value="none">Giấy trắng (Không mờ)</option>
              </select>

              {/* Palm Rejection */}
              <button
                type="button"
                onClick={() => onUpdateTabletSettings({ penOnly: !settings.penOnly })}
                title="Chỉ nhận bút cảm ứng (chống tỳ tay)"
                className={`px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                  settings.penOnly
                    ? 'border-indigo-jp bg-indigo-jp/10 text-indigo-jp dark:text-kintsugi font-semibold'
                    : 'border-border-washi dark:border-sumi-dark-border text-sumi-muted'
                }`}
              >
                Chỉ nhận bút: {settings.penOnly ? 'BẬT' : 'TẮT'}
              </button>

              {/* Clear Full Sheet */}
              <button
                type="button"
                onClick={() => setSheetClearTick((t) => t + 1)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-vermilion/40 bg-vermilion/[0.06] hover:bg-vermilion hover:text-white text-vermilion text-xs font-semibold transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Xóa cả trang <kbd className="font-mono text-[10px] opacity-75">Space</kbd>
              </button>
            </div>
          </div>

          {/* Collapsible 197-Character Picker Drawer (Tucked cleanly out of the way while writing!) */}
          {sheetPickerOpen && (
            <div className="animate-fade-up washi-card rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex gap-1 p-1 rounded-xl bg-washi-surface/70 dark:bg-sumi-dark-surface">
                  {[
                    { id: 'hiragana' as CharBankTab, label: 'Hiragana (46)' },
                    { id: 'katakana' as CharBankTab, label: 'Katakana (46)' },
                    { id: 'confusable' as CharBankTab, label: 'Dễ nhầm (17)' },
                    { id: 'kanji' as CharBankTab, label: 'Kanji N5 (105)' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setBankTab(t.id);
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-medium ${
                        bankTab === t.id && !searchQuery
                          ? 'bg-washi-card dark:bg-sumi-dark-card text-vermilion font-semibold shadow-xs'
                          : 'text-sumi-muted'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className="relative w-56">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-sumi-subtle" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm nhanh: a, shi, nhật..."
                    className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-border-washi dark:border-sumi-dark-border bg-washi-surface/50 dark:bg-sumi-dark-surface text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-8 sm:grid-cols-12 md:grid-cols-16 gap-1.5 max-h-44 overflow-y-auto pr-1">
                {bankChars.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => {
                      setSelectedChar(ch);
                      setSheetPickerOpen(false);
                    }}
                    className={`h-9 rounded-lg border font-serif-jp text-lg font-semibold transition-all ${
                      ch === selectedChar
                        ? 'border-vermilion bg-vermilion text-white'
                        : 'border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-surface hover:border-vermilion'
                    }`}
                  >
                    {ch}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Unfolded Full-Width Washi Kanji Practice Sheet (漢字練習帳) */}
          <div className="washi-card rounded-2xl p-4 sm:p-6 space-y-4">
            {/* Decorative Brass Bunchin Bar + Sheet Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-border-washi/70 dark:border-sumi-dark-border">
              <div className="flex items-center gap-3">
                <span className="font-serif-jp text-xs font-bold px-2.5 py-1 rounded-md bg-vermilion/10 text-vermilion">
                  漢字練習帳
                </span>
                <span className="text-xs text-sumi-muted dark:text-sumi-dark-muted">
                  Trang luyện viết 「<strong className="text-sumi dark:text-sumi-dark-text">{selectedChar}</strong>」 —{' '}
                  {sheetCols * sheetRows} ô vuông chuẩn 十字リーダー (di chuột vào góc phải ô để xóa riêng từng ô)
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono text-sumi-subtle">
                <span>Cỡ bút: {settings.strokeWidth}px</span>
                <input
                  type="range"
                  min={8}
                  max={24}
                  value={settings.strokeWidth}
                  onChange={(e) => onUpdateTabletSettings({ strokeWidth: Number(e.target.value) })}
                  className="w-24 accent-vermilion cursor-pointer"
                />
              </div>
            </div>

            {/* Wide Responsive Grid of Authentic Japanese Writing Squares */}
            <div
              className={`grid gap-2 sm:gap-2.5 ${
                sheetCols === 4
                  ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
                  : sheetCols === 6
                    ? 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-6'
                    : 'grid-cols-3 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8'
              }`}
            >
              {/* Cell 1: High-Contrast Reference Model with KanjiVG Stroke Order Numbers */}
              <div className="relative aspect-square rounded-lg border-2 border-vermilion/45 bg-vermilion/[0.04] dark:bg-vermilion/[0.08] p-1.5 flex items-center justify-center">
                <span className="absolute top-1 left-1.5 text-[9px] font-mono font-bold text-vermilion">
                  MẪU ({totalStrokes})
                </span>
                {strokeEntry && (
                  <svg viewBox="0 0 109 109" className="w-full h-full">
                    <rect x="6.5" y="6.5" width="96" height="96" fill="none" stroke="currentColor" strokeWidth="0.45" strokeOpacity="0.5" className="text-border-washi dark:text-sumi-dark-border" />
                    <line x1="54.5" y1="0" x2="54.5" y2="109" stroke="currentColor" strokeWidth="0.6" strokeDasharray="2.5 2.5" className="text-vermilion/30" />
                    <line x1="0" y1="54.5" x2="109" y2="54.5" stroke="currentColor" strokeWidth="0.6" strokeDasharray="2.5 2.5" className="text-vermilion/30" />
                    <g
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-sumi dark:text-sumi-dark-text"
                    >
                      {strokeEntry.s.map((d, i) => (
                        <path key={i} d={d} />
                      ))}
                    </g>
                    {strokeEntry.n.map(([x, y], i) => (
                      <text
                        key={i}
                        x={x}
                        y={y}
                        fontSize="6.8"
                        fontFamily="var(--font-mono)"
                        fontWeight="700"
                        className="fill-vermilion"
                      >
                        {i + 1}
                      </text>
                    ))}
                  </svg>
                )}
              </div>

              {/* Cells 2..N: Expansive Interactive Japanese Grid Squares */}
              {Array.from({ length: sheetCols * sheetRows - 1 }, (_, i) => i + 2).map((cellNum) => {
                const showGuide =
                  sheetGuideMode === 'all'
                    ? true
                    : sheetGuideMode === 'row1'
                      ? cellNum <= sheetCols
                      : sheetGuideMode === 'two'
                        ? cellNum <= 3
                        : false;
                return (
                  <PracticeSheetCell
                    key={cellNum}
                    char={selectedChar}
                    index={cellNum}
                    showGuide={showGuide}
                    brush={settings.brushType}
                    strokeWidth={settings.strokeWidth}
                    penOnly={settings.penOnly}
                    isDark={isDark}
                    clearTrigger={sheetClearTick}
                  />
                );
              })}
            </div>

            {/* Bottom Add More Paper Row Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border-washi/70 dark:border-sumi-dark-border">
              <span className="text-xs text-sumi-muted dark:text-sumi-dark-muted">
                {charMeta.detail}
              </span>
              <div className="flex items-center gap-2">
                {sheetRows > 2 && (
                  <button
                    type="button"
                    onClick={() => setSheetRows((r) => Math.max(2, r - 1))}
                    className="px-3 py-1.5 rounded-xl border border-border-washi dark:border-sumi-dark-border text-xs text-sumi-muted hover:text-sumi"
                  >
                    Bớt 1 hàng
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSheetRows((r) => Math.min(8, r + 1))}
                  disabled={sheetRows >= 8}
                  className="btn-vermilion inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold disabled:opacity-40"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Thêm 1 hàng giấy (+{sheetCols} ô)
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
      /* Main Studio Grid for Mode 1 (Guided) & Mode 2 (Recall) — Supports Right/Left-handed swap! */
      <div className="grid lg:grid-cols-12 gap-5 items-start max-w-6xl mx-auto">
        {/* Canvas Stage */}
        <div className={`lg:col-span-7 space-y-4 ${isLeftHanded ? 'lg:order-2' : 'lg:order-1'}`}>
          {/* Character Info Bar */}
          <div className="washi-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/70 dark:bg-sumi-dark-surface flex items-center justify-center font-serif-jp text-3xl font-bold text-sumi dark:text-sumi-dark-text">
                {mode === 'recall' && !recallRevealed ? '?' : selectedChar}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-vermilion/10 text-vermilion">
                    {charMeta.badge}
                  </span>
                  <span className="text-xs font-mono text-sumi-muted dark:text-sumi-dark-muted">
                    {totalStrokes} nét
                  </span>
                  {bestRec && (
                    <span className="text-xs font-mono text-matcha font-semibold">
                      Cao nhất: {bestRec.bestScore}%
                    </span>
                  )}
                </div>
                <div className="font-bold text-base text-sumi dark:text-sumi-dark-text mt-0.5">
                  {charMeta.primary}
                </div>
                <div className="text-xs text-sumi-muted dark:text-sumi-dark-muted">
                  {charMeta.secondary}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => speakJapanese(charMeta.audio, 0.82)}
                title="Nghe phát âm (Phím A)"
                className="p-2.5 rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion/50 text-sumi dark:text-sumi-dark-text hover:text-vermilion transition-colors"
              >
                <Volume2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigateChar(-1)}
                title="Chữ trước (←)"
                className="p-2.5 rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion/50 text-sumi dark:text-sumi-dark-text hover:text-vermilion transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigateChar(1)}
                title="Chữ tiếp theo (→)"
                className="p-2.5 rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion/50 text-sumi dark:text-sumi-dark-text hover:text-vermilion transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Mode 1 & 2: Single Large High-Precision Writing Pad */}
          <div className="washi-card rounded-2xl p-5 space-y-4">
              {/* Top Mini Status Strip: Pen Telemetry + Live Pressure Gauge + Stroke Progress */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <div className="flex items-center gap-2.5 text-sumi-muted dark:text-sumi-dark-muted">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      penStatus.pointerType === 'Bút bảng vẽ' ? 'bg-matcha' : 'bg-indigo-jp'
                    }`}
                  />
                  <span>{penStatus.pointerType}</span>
                  <div
                    title={`Lực nhấn hiện tại: ${penStatus.pressure}%`}
                    className="hidden sm:flex items-center gap-1.5"
                  >
                    <div className="w-16 h-1.5 rounded-full bg-washi-surface dark:bg-sumi-dark-surface overflow-hidden">
                      <div
                        className="h-full bg-vermilion transition-all duration-75"
                        style={{ width: `${penStatus.pressure}%` }}
                      />
                    </div>
                    <span className="text-[11px]">{penStatus.pressure}%</span>
                  </div>
                  {settings.penOnly && (
                    <span className="px-1.5 py-0.5 rounded bg-indigo-jp/10 text-indigo-jp dark:text-kintsugi">
                      Chống tỳ tay
                    </span>
                  )}
                </div>
                <div className="text-sumi dark:text-sumi-dark-text font-semibold">
                  Nét: {Math.min(completedStrokes.length, totalStrokes)} / {totalStrokes}
                </div>
              </div>

              {/* Traditional Shitajiki Mat & Bunchin Paperweight Framing around Hanshi Paper */}
              <div className="flex flex-col items-center">
                {/* Bunchin (文鎮 — Calligraphy Brass-Inlaid Iron Paperweight) */}
                <div
                  aria-hidden="true"
                  className="mb-2.5 w-48 sm:w-56 h-2.5 rounded-full bg-gradient-to-r from-[#262421] via-[#C69C53] to-[#262421] shadow-sm border border-black/20"
                />

                <div className="relative w-full max-w-[420px] aspect-square rounded-2xl border-2 border-border-washi dark:border-sumi-dark-border bg-[#FFFDF8] dark:bg-[#191816] shadow-[inset_0_1px_4px_rgba(0,0,0,0.06),0_10px_28px_-12px_rgba(24,23,21,0.18)] overflow-hidden">
                  {/* Corner Calligraphy Registration Marks */}
                  <span className="pointer-events-none absolute top-2.5 left-2.5 w-3 h-3 border-t-2 border-l-2 border-vermilion/40 z-20" />
                  <span className="pointer-events-none absolute top-2.5 right-2.5 w-3 h-3 border-t-2 border-r-2 border-vermilion/40 z-20" />
                  <span className="pointer-events-none absolute bottom-2.5 left-2.5 w-3 h-3 border-b-2 border-l-2 border-vermilion/40 z-20" />
                  <span className="pointer-events-none absolute bottom-2.5 right-2.5 w-3 h-3 border-b-2 border-r-2 border-vermilion/40 z-20" />
                  {/* SVG Guide Layer (KanjiVG authentic paths) */}
                  <svg
                    viewBox="0 0 109 109"
                    className="absolute inset-0 w-full h-full pointer-events-none select-none"
                  >
                    {/* Traditional 4-quadrant writing grid */}
                    {settings.showGrid && (
                      <g stroke="currentColor" className="text-border-washi dark:text-sumi-dark-border">
                        <line x1="54.5" y1="0" x2="54.5" y2="109" strokeWidth="0.65" strokeDasharray="3 3" />
                        <line x1="0" y1="54.5" x2="109" y2="54.5" strokeWidth="0.65" strokeDasharray="3 3" />
                        <line x1="0" y1="0" x2="109" y2="109" strokeWidth="0.35" strokeDasharray="2 4" strokeOpacity="0.45" />
                        <line x1="109" y1="0" x2="0" y2="109" strokeWidth="0.35" strokeDasharray="2 4" strokeOpacity="0.45" />
                        <rect x="6" y="6" width="97" height="97" fill="none" strokeWidth="0.5" strokeOpacity="0.6" />
                      </g>
                    )}

                    {/* Mode 1: Guided Ghost Strokes */}
                    {mode === 'guided' && strokeEntry && settings.showGhost && (
                      <g
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="text-sumi/12 dark:text-sumi-dark-text/14"
                      >
                        {strokeEntry.s.map((d, i) => (
                          <path key={`g-${i}`} d={d} />
                        ))}
                      </g>
                    )}

                    {/* Mode 1: Highlight current stroke guide */}
                    {mode === 'guided' &&
                      strokeEntry &&
                      activeStrokeIdx < totalStrokes &&
                      settings.showGhost && (
                        <path
                          d={strokeEntry.s[activeStrokeIdx]}
                          fill="none"
                          stroke="#C83E2B"
                          strokeOpacity="0.32"
                          strokeWidth="4.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeDasharray="2.5 2.5"
                        />
                      )}

                    {/* Active Animated Wet-Ink Replay / Hint Stroke */}
                    {strokeEntry && animatingStrokeIdx !== null && strokeEntry.s[animatingStrokeIdx] && (
                      <path
                        key={`hint-${selectedChar}-${animatingStrokeIdx}`}
                        d={strokeEntry.s[animatingStrokeIdx]}
                        pathLength={100}
                        fill="none"
                        stroke="#C83E2B"
                        strokeWidth="4.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="animate-wet-stroke"
                      />
                    )}

                    {/* Pulsing Start-point indicator for current stroke in Guided mode */}
                    {mode === 'guided' && activeStartPoint && (
                      <g>
                        <circle
                          cx={activeStartPoint.x}
                          cy={activeStartPoint.y}
                          r="4.6"
                          fill="#C83E2B"
                          fillOpacity="0.22"
                        >
                          <animate
                            attributeName="r"
                            values="3.4;5.6;3.4"
                            dur="1.8s"
                            repeatCount="indefinite"
                          />
                        </circle>
                        <circle
                          cx={activeStartPoint.x}
                          cy={activeStartPoint.y}
                          r="2.1"
                          fill="#C83E2B"
                        />
                      </g>
                    )}

                    {/* Stroke Numbers */}
                    {mode === 'guided' &&
                      strokeEntry &&
                      settings.showStrokeNumbers &&
                      strokeEntry.n.map(([x, y], i) => (
                        <text
                          key={`sn-${i}`}
                          x={x}
                          y={y}
                          fontSize="5.8"
                          fontFamily="var(--font-mono)"
                          fontWeight="700"
                          className={
                            i === activeStrokeIdx
                              ? 'fill-vermilion'
                              : i < activeStrokeIdx
                                ? 'fill-matcha/70'
                                : 'fill-sumi-subtle/75'
                          }
                        >
                          {i + 1}
                        </text>
                      ))}

                    {/* Mode 2: Recall Overlay Reference when revealed */}
                    {mode === 'recall' && recallRevealed && strokeEntry && (
                      <g
                        fill="none"
                        stroke="#C83E2B"
                        strokeOpacity="0.58"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        {strokeEntry.s.map((d, i) => (
                          <path key={`rev-${i}`} d={d} />
                        ))}
                      </g>
                    )}
                  </svg>

                  {/* Interactive Pointer Events Canvas */}
                  <canvas
                    ref={canvasRef}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    className="writing-canvas relative z-10 w-full h-full cursor-crosshair"
                  />

                  {/* Carved Vermilion Hanko Seal Slam upon Character Completion! */}
                  {((mode === 'guided' && totalStrokes > 0 && completedStrokes.length >= totalStrokes) ||
                    (mode === 'recall' && recallRevealed)) && (
                    <div className="pointer-events-none absolute bottom-4 right-4 z-30">
                      <HankoStamp
                        text={
                          (feedback.score ?? 85) >= 90
                            ? '極'
                            : (feedback.score ?? 85) >= 75
                              ? '優'
                              : '良'
                        }
                        sub={`${feedback.score ?? 85}%`}
                        size="lg"
                        animated
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Feedback Banner */}
              <div
                className={`rounded-xl px-4 py-3 text-sm flex items-center justify-between gap-3 border ${
                  feedback.type === 'done'
                    ? 'bg-matcha/10 border-matcha/30 text-matcha dark:text-emerald-300'
                    : feedback.type === 'ok'
                      ? 'bg-indigo-jp/10 border-indigo-jp/25 text-indigo-jp dark:text-sky-300'
                      : feedback.type === 'error'
                        ? 'bg-vermilion/10 border-vermilion/30 text-vermilion'
                        : 'bg-washi-surface/70 dark:bg-sumi-dark-surface border-border-washi dark:border-sumi-dark-border text-sumi-muted dark:text-sumi-dark-muted'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {feedback.type === 'done' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                  {feedback.type === 'error' && <AlertTriangle className="w-4 h-4 shrink-0" />}
                  {feedback.type === 'ok' && <Sparkles className="w-4 h-4 shrink-0" />}
                  <span className="font-medium">{feedback.text}</span>
                </div>
                {mode === 'guided' && completedStrokes.length >= totalStrokes && (
                  <button
                    type="button"
                    onClick={() => resetCanvas()}
                    className="shrink-0 px-3 py-1.5 rounded-lg bg-matcha text-white text-xs font-semibold hover:opacity-90"
                  >
                    Viết lại
                  </button>
                )}
              </div>

              {/* Action Buttons Row */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={completedStrokes.length === 0}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion/50 disabled:opacity-40 text-xs sm:text-sm font-medium"
                >
                  <Undo2 className="w-4 h-4" />
                  Hoàn tác <kbd className="text-[10px] font-mono opacity-60">Z</kbd>
                </button>
                <button
                  type="button"
                  onClick={() => resetCanvas()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion/50 text-xs sm:text-sm font-medium"
                >
                  <Eraser className="w-4 h-4" />
                  Xóa giấy <kbd className="text-[10px] font-mono opacity-60">Space</kbd>
                </button>
                {mode === 'guided' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => playStrokeAnimation(activeStrokeIdx)}
                      disabled={activeStrokeIdx >= totalStrokes}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion/50 disabled:opacity-40 text-xs sm:text-sm font-medium"
                    >
                      <HelpCircle className="w-4 h-4 text-vermilion" />
                      Gợi ý nét này
                    </button>
                    <button
                      type="button"
                      onClick={() => playStrokeAnimation()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion/50 text-xs sm:text-sm font-medium"
                    >
                      <Play className="w-4 h-4 text-indigo-jp dark:text-amber-400" />
                      Chạy toàn bộ <kbd className="text-[10px] font-mono opacity-60">R</kbd>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleGradeRecall}
                    className="ml-auto inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-vermilion hover:bg-vermilion-hover text-white text-sm font-semibold transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Chấm bài & Đối chiếu
                  </button>
                )}
              </div>
            </div>

          {/* Mnemonic & Confusable Tip Card */}
          {(charMeta.detail || charMeta.tip) && (
            <div className="washi-card rounded-2xl p-4 space-y-2 text-sm">
              <div className="text-xs font-mono uppercase tracking-wider text-indigo-jp dark:text-amber-400 font-semibold">
                Mẹo ghi nhớ & Lưu ý nét viết
              </div>
              <p className="text-sumi dark:text-sumi-dark-text">{charMeta.detail}</p>
              {charMeta.tip && (
                <p className="text-xs text-vermilion bg-vermilion/8 rounded-lg px-3 py-2 font-medium">
                  {charMeta.tip}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Right / Left Control Sidebar: Tablet Settings + Character Picker */}
        <div className={`lg:col-span-5 space-y-4 ${isLeftHanded ? 'lg:order-1' : 'lg:order-2'}`}>
          {/* Pen Tablet Hardware Settings */}
          <div className="washi-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-jp font-bold text-sm flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-vermilion" />
                Tùy chỉnh Bảng vẽ & Đầu bút
              </h2>
              <button
                type="button"
                onClick={() =>
                  onUpdateTabletSettings({
                    handedness: isLeftHanded ? 'right' : 'left',
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border-washi dark:border-sumi-dark-border text-[11px] font-medium hover:border-vermilion/50"
              >
                <Hand className="w-3.5 h-3.5" />
                {isLeftHanded ? 'Đang: Tay trái' : 'Đang: Tay phải'}
              </button>
            </div>

            {/* Brush Type */}
            <div className="space-y-1.5">
              <div className="text-xs text-sumi-muted dark:text-sumi-dark-muted">Loại đầu bút</div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'fude' as BrushType, label: 'Bút lông Fude' },
                  { id: 'gel' as BrushType, label: 'Bút gel' },
                  { id: 'pencil' as BrushType, label: 'Bút chì' },
                ].map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onUpdateTabletSettings({ brushType: b.id })}
                    className={`py-2 px-2 rounded-xl border text-xs font-medium transition-all ${
                      settings.brushType === b.id
                        ? 'border-vermilion bg-vermilion/10 text-vermilion font-semibold'
                        : 'border-border-washi dark:border-sumi-dark-border text-sumi-muted dark:text-sumi-dark-muted hover:text-sumi'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Stroke Width + Strictness */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-sumi-muted dark:text-sumi-dark-muted">
                  <span>Cỡ nét</span>
                  <span className="font-mono">{settings.strokeWidth}px</span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={24}
                  value={settings.strokeWidth}
                  onChange={(e) => onUpdateTabletSettings({ strokeWidth: Number(e.target.value) })}
                  className="w-full accent-vermilion cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="text-xs text-sumi-muted dark:text-sumi-dark-muted">Độ khó chấm nét</div>
                <select
                  value={settings.strictness}
                  onChange={(e) =>
                    onUpdateTabletSettings({ strictness: e.target.value as GradingStrictness })
                  }
                  className="w-full rounded-lg border border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-surface px-2.5 py-1.5 text-xs font-medium"
                >
                  <option value="relaxed">Thoải mái (Người mới)</option>
                  <option value="normal">Tiêu chuẩn</option>
                  <option value="strict">Nghiêm ngặt (Luyện đẹp)</option>
                </select>
              </div>
            </div>

            {/* Quick Toggles */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => onUpdateTabletSettings({ penOnly: !settings.penOnly })}
                title="Chống tỳ tay (Palm Rejection): chỉ nhận bút cảm ứng bảng vẽ, bỏ qua chạm tay"
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
                  settings.penOnly
                    ? 'border-indigo-jp bg-indigo-jp/10 text-indigo-jp dark:text-sky-300'
                    : 'border-border-washi dark:border-sumi-dark-border text-sumi-muted dark:text-sumi-dark-muted'
                }`}
              >
                <span className="truncate">Chỉ nhận bút</span>
                <span className="font-mono text-[10px] shrink-0">{settings.penOnly ? 'BẬT' : 'TẮT'}</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateTabletSettings({ showGhost: !settings.showGhost })}
                className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
                  settings.showGhost
                    ? 'border-vermilion/40 bg-vermilion/8 text-vermilion'
                    : 'border-border-washi dark:border-sumi-dark-border text-sumi-muted dark:text-sumi-dark-muted'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  {settings.showGhost ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  Nét mờ mẫu
                </span>
                <span className="font-mono text-[10px]">{settings.showGhost ? 'HIỆN' : 'ẨN'}</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateTabletSettings({ showGrid: !settings.showGrid })}
                className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
                  settings.showGrid
                    ? 'border-vermilion/40 bg-vermilion/8 text-vermilion'
                    : 'border-border-washi dark:border-sumi-dark-border text-sumi-muted dark:text-sumi-dark-muted'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <Grid className="w-3.5 h-3.5" />
                  Lưới ô vuông
                </span>
                <span className="font-mono text-[10px]">{settings.showGrid ? 'HIỆN' : 'ẨN'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateTabletSettings({ showStrokeNumbers: !settings.showStrokeNumbers })
                }
                className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
                  settings.showStrokeNumbers
                    ? 'border-vermilion/40 bg-vermilion/8 text-vermilion'
                    : 'border-border-washi dark:border-sumi-dark-border text-sumi-muted dark:text-sumi-dark-muted'
                }`}
              >
                <span>Đánh số nét</span>
                <span className="font-mono text-[10px]">
                  {settings.showStrokeNumbers ? 'HIỆN' : 'ẨN'}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-sumi-muted dark:text-sumi-dark-muted pt-1 border-t border-border-washi dark:border-sumi-dark-border">
              <Keyboard className="w-3.5 h-3.5 shrink-0" />
              <span>Phím tắt: Z (Hoàn tác) • Space (Xóa) • R (Chạy nét) • A (Nghe) • ←/→ (Đổi chữ)</span>
            </div>
          </div>

          {/* Character Bank Picker (197 chars with KanjiVG) */}
          <div className="washi-card rounded-2xl p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-serif-jp font-bold text-sm">Chọn chữ tập viết (197 chữ)</h2>
              <div className="relative flex-1 max-w-[180px]">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-sumi-subtle" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm: a, shi, nhật..."
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-border-washi dark:border-sumi-dark-border bg-washi-surface/50 dark:bg-sumi-dark-surface text-xs"
                />
              </div>
            </div>

            {!searchQuery && (
              <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-washi-surface/70 dark:bg-sumi-dark-surface">
                {[
                  { id: 'hiragana' as CharBankTab, label: 'Hiragana' },
                  { id: 'katakana' as CharBankTab, label: 'Katakana' },
                  { id: 'confusable' as CharBankTab, label: 'Dễ nhầm' },
                  { id: 'kanji' as CharBankTab, label: 'Kanji N5' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setBankTab(t.id)}
                    className={`py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      bankTab === t.id
                        ? 'bg-washi-card dark:bg-sumi-dark-card text-vermilion font-semibold shadow-xs'
                        : 'text-sumi-muted dark:text-sumi-dark-muted'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-6 sm:grid-cols-7 gap-1.5 max-h-[270px] overflow-y-auto pr-1">
              {bankChars.map((ch) => {
                const isSelected = ch === selectedChar;
                const rec = progress.writingRecords[ch];
                return (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setSelectedChar(ch)}
                    className={`relative h-10 rounded-lg border font-serif-jp text-lg font-semibold transition-all ${
                      isSelected
                        ? 'border-vermilion bg-vermilion text-white'
                        : rec && rec.bestScore >= 80
                          ? 'border-matcha/40 bg-matcha/10 text-sumi dark:text-sumi-dark-text hover:border-vermilion'
                          : 'border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-surface text-sumi dark:text-sumi-dark-text hover:border-vermilion/60'
                    }`}
                  >
                    {ch}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      )}
    </div>
  );
};
