import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ListChecks,
  PenTool,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  SquareStack,
  Volume2,
} from 'lucide-react';
import type { KanaItem, SrsCard, UserProgress } from '../types';
import type { FlashcardDeckId } from './FlashcardStudio';
import type { QuizTopic } from './PracticeArena';
import {
  ALL_BASIC_KANA,
  CONFUSABLE_GROUPS,
  DAKUTEN_ROWS,
  HIRAGANA_BASIC,
  KATAKANA_BASIC,
  PHONETICS_GUIDES,
  YOON_ROWS,
} from '../data/kana';
import { StrokePreviewSvg } from './StrokePreviewSvg';
import { HankoStamp } from './JapaneseMotifs';
import { speakJapanese } from '../utils/audio';
import { createCard } from '../utils/srs';

interface KanaModuleProps {
  progress: UserProgress;
  onToggleMasteredKana: (char: string) => void;
  onAddSrsCard: (card: SrsCard) => void;
  onOpenFlashcards?: (deck: FlashcardDeckId) => void;
  onOpenQuiz?: (topic: QuizTopic) => void;
  onOpenWriting: (char: string) => void;
  onLogActivity: (points?: number) => void;
}

type KanaTab = 'hiragana' | 'katakana' | 'extras' | 'confusable' | 'quiz';
type QuizFontMode = 'random' | 'gothic' | 'mincho' | 'kyokasho' | 'brush';

const ROW_ORDER = ['a', 'ka', 'sa', 'ta', 'na', 'ha', 'ma', 'ya', 'ra', 'wa', 'n'];
const FONT_STYLES: Record<Exclude<QuizFontMode, 'random'>, { label: string; cls: string }> = {
  gothic: { label: 'Gothic (Noto Sans JP)', cls: 'font-jp' },
  mincho: { label: 'Mincho (Noto Serif JP)', cls: 'font-serif-jp' },
  kyokasho: { label: 'Viết tay SGK (Klee One)', cls: 'font-kyokasho' },
  brush: { label: 'Thư pháp (Yuji Syuku)', cls: 'font-brush' },
};

function buildGojuonGrid(items: KanaItem[]): (KanaItem | null)[][] {
  return ROW_ORDER.map((rowKey) => {
    const rowItems = items.filter((i) => i.row === rowKey);
    const cells: (KanaItem | null)[] = [null, null, null, null, null];
    for (const item of rowItems) {
      cells[item.col] = item;
    }
    return cells;
  });
}

export const KanaModule: React.FC<KanaModuleProps> = ({
  progress,
  onToggleMasteredKana,
  onAddSrsCard,
  onOpenFlashcards,
  onOpenQuiz,
  onOpenWriting,
  onLogActivity,
}) => {
  const [tab, setTab] = useState<KanaTab>('hiragana');
  const [selected, setSelected] = useState<KanaItem>(HIRAGANA_BASIC[0]);
  const [playTick, setPlayTick] = useState(0);
  const [slowAudio, setSlowAudio] = useState(false);

  // Multi-font Quiz state
  const [quizScope, setQuizScope] = useState<'hiragana' | 'katakana' | 'both' | 'confusable'>('hiragana');
  const [quizFontMode, setQuizFontMode] = useState<QuizFontMode>('random');
  const [quizScore, setQuizScore] = useState({ correct: 0, total: 0, streak: 0 });
  const [quizState, setQuizState] = useState<{
    target: KanaItem;
    options: KanaItem[];
    fontKey: Exclude<QuizFontMode, 'random'>;
    picked: string | null;
  } | null>(null);

  const gridItems = useMemo(
    () => buildGojuonGrid(tab === 'katakana' ? KATAKANA_BASIC : HIRAGANA_BASIC),
    [tab]
  );

  const handleSelectKana = (item: KanaItem) => {
    setSelected(item);
    setPlayTick((t) => t + 1);
    speakJapanese(item.char, slowAudio ? 0.65 : 0.92);
  };

  const handleAddToSrs = (item: KanaItem) => {
    const card = createCard({
      id: `kana:${item.char}`,
      type: 'kana',
      front: item.char,
      frontSub: item.script === 'hiragana' ? 'Hiragana' : 'Katakana',
      back: item.romaji,
      backDetail: `${item.visualCue}. ${item.mnemonic}`,
      audioText: item.char,
      writeChar: item.char,
    });
    onAddSrsCard(card);
  };

  const generateQuestion = (
    scope: 'hiragana' | 'katakana' | 'both' | 'confusable' = quizScope,
    fontMode: QuizFontMode = quizFontMode
  ) => {
    let pool: KanaItem[] = HIRAGANA_BASIC;
    if (scope === 'katakana') pool = KATAKANA_BASIC;
    else if (scope === 'both') pool = ALL_BASIC_KANA;
    else if (scope === 'confusable') {
      const confSet = new Set(CONFUSABLE_GROUPS.flatMap((g) => g.chars));
      pool = ALL_BASIC_KANA.filter((k) => confSet.has(k.char));
    }

    const target = pool[Math.floor(Math.random() * pool.length)];
    const distractors = pool
      .filter((k) => k.romaji !== target.romaji)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    const options = [target, ...distractors].sort(() => Math.random() - 0.5);

    const fontKeys: Exclude<QuizFontMode, 'random'>[] = ['gothic', 'mincho', 'kyokasho', 'brush'];
    const fontKey =
      fontMode === 'random'
        ? fontKeys[Math.floor(Math.random() * fontKeys.length)]
        : fontMode;

    setQuizState({ target, options, fontKey, picked: null });
  };

  const handleOpenQuizTab = () => {
    setTab('quiz');
    if (!quizState) generateQuestion(quizScope, quizFontMode);
  };

  const handlePickAnswer = (opt: KanaItem) => {
    if (!quizState || quizState.picked) return;
    const isCorrect = opt.char === quizState.target.char;
    setQuizState({ ...quizState, picked: opt.char });
    setQuizScore((s) => ({
      correct: s.correct + (isCorrect ? 1 : 0),
      total: s.total + 1,
      streak: isCorrect ? s.streak + 1 : 0,
    }));
    speakJapanese(quizState.target.char, 0.9);
    if (isCorrect) onLogActivity(1);
  };

  const isMastered = progress.masteredKana.includes(selected.char);
  const inSrs = Boolean(progress.srsCards[`kana:${selected.char}`]);

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header & Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-vermilion font-semibold">
            五十音 • Giai đoạn 0 • Ngũ thập âm & Phát âm
          </div>
          <h1 className="font-serif-jp text-2xl sm:text-3xl font-bold text-sumi dark:text-sumi-dark-text mt-0.5">
            Hiragana, Katakana & Nhận diện 4 kiểu chữ
          </h1>
        </div>

        <div className="flex flex-wrap gap-1 p-1 rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/70 dark:bg-sumi-dark-surface">
          {[
            { id: 'hiragana' as KanaTab, label: 'Hiragana (46)' },
            { id: 'katakana' as KanaTab, label: 'Katakana (46)' },
            { id: 'extras' as KanaTab, label: 'Biến âm & Phát âm' },
            { id: 'confusable' as KanaTab, label: 'Chữ dễ nhầm' },
            { id: 'quiz' as KanaTab, label: 'Quiz đa Font' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                if (t.id === 'quiz') {
                  handleOpenQuizTab();
                } else {
                  setTab(t.id);
                  if (t.id === 'hiragana') setSelected(HIRAGANA_BASIC[0]);
                  if (t.id === 'katakana') setSelected(KATAKANA_BASIC[0]);
                }
              }}
              className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                tab === t.id
                  ? 'bg-washi-card dark:bg-sumi-dark-card text-vermilion font-semibold shadow-xs'
                  : 'text-sumi-muted dark:text-sumi-dark-muted hover:text-sumi dark:hover:text-sumi-dark-text'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab 1 & 2: Gojuon Chart + Interactive Detail Card */}
      {(tab === 'hiragana' || tab === 'katakana') && (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* 5-column Kana Matrix */}
          <div className="lg:col-span-7 washi-card rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-mono text-sumi-muted dark:text-sumi-dark-muted">
                Bấm từng chữ để nghe phát âm, xem mẹo nhớ & thứ tự nét
              </div>
              <button
                type="button"
                onClick={() => setSlowAudio((s) => !s)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono ${
                  slowAudio
                    ? 'border-vermilion bg-vermilion/10 text-vermilion'
                    : 'border-border-washi dark:border-sumi-dark-border text-sumi-muted'
                }`}
              >
                Tốc độ: {slowAudio ? '0.65x (Chậm)' : '0.95x'}
              </button>
            </div>

            <div className="grid grid-cols-5 gap-2 text-center text-[11px] font-mono text-sumi-subtle pb-1 border-b border-border-washi dark:border-sumi-dark-border">
              <span>A</span>
              <span>I</span>
              <span>U</span>
              <span>E</span>
              <span>O</span>
            </div>

            <div className="space-y-2">
              {gridItems.map((row, rIdx) => (
                <div key={ROW_ORDER[rIdx]} className="grid grid-cols-5 gap-2">
                  {row.map((cell, cIdx) => {
                    if (!cell) {
                      return <div key={`empty-${rIdx}-${cIdx}`} className="h-14 rounded-xl" />;
                    }
                    const active = selected.char === cell.char;
                    const mastered = progress.masteredKana.includes(cell.char);
                    return (
                      <button
                        key={cell.char}
                        type="button"
                        onClick={() => handleSelectKana(cell)}
                        className={`relative h-14 rounded-xl border flex flex-col items-center justify-center transition-all duration-150 ${
                          active
                            ? 'border-vermilion bg-vermilion text-white shadow-sm -translate-y-0.5'
                            : mastered
                              ? 'border-matcha/45 bg-matcha/10 text-sumi dark:text-sumi-dark-text hover:border-vermilion hover:-translate-y-0.5'
                              : 'border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-surface text-sumi dark:text-sumi-dark-text hover:border-vermilion/60 hover:-translate-y-0.5'
                        }`}
                      >
                        <span className="font-serif-jp text-xl font-bold leading-none">
                          {cell.char}
                        </span>
                        <span
                          className={`text-[10px] font-mono mt-1 ${
                            active ? 'text-white/90' : 'text-sumi-muted dark:text-sumi-dark-muted'
                          }`}
                        >
                          {cell.romaji}
                        </span>
                        {mastered && !active && (
                          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-matcha" />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Right: Sticky Inspector Card */}
          <div className="lg:col-span-5 washi-card rounded-2xl p-6 space-y-5 lg:sticky lg:top-20">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-vermilion/10 text-vermilion font-semibold">
                  {selected.script === 'hiragana' ? 'Hiragana' : 'Katakana'}
                </span>
                <div className="flex items-baseline gap-3 mt-1.5">
                  <span className="font-serif-jp text-4xl font-bold">{selected.char}</span>
                  <span className="font-mono text-2xl font-semibold text-indigo-jp dark:text-amber-400">
                    /{selected.romaji}/
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => speakJapanese(selected.char, slowAudio ? 0.65 : 0.92)}
                  className="p-2.5 rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion text-sumi-muted hover:text-vermilion"
                  title="Nghe phát âm"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPlayTick((t) => t + 1)}
                  className="p-2.5 rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion text-sumi-muted hover:text-vermilion"
                  title="Chạy lại thứ tự nét"
                >
                  <Play className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative flex justify-center">
              <StrokePreviewSvg
                char={selected.char}
                size={196}
                autoPlay
                playTrigger={playTick}
                showNumbers
                showGrid
              />
              {isMastered && (
                <div className="absolute bottom-2 right-6">
                  <HankoStamp text="済" sub="THUỘC" size="sm" animated />
                </div>
              )}
            </div>

            {/* 4 Font Comparison Strip */}
            <div className="grid grid-cols-4 gap-2 text-center">
              {(Object.keys(FONT_STYLES) as Exclude<QuizFontMode, 'random'>[]).map((fk) => (
                <div
                  key={fk}
                  className="rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/50 dark:bg-sumi-dark-surface py-2 px-1"
                >
                  <div className={`${FONT_STYLES[fk].cls} text-2xl`}>{selected.char}</div>
                  <div className="text-[9px] text-sumi-subtle mt-0.5 truncate">
                    {fk === 'gothic' ? 'Gothic' : fk === 'mincho' ? 'Mincho' : fk === 'kyokasho' ? 'SGK' : 'Thư pháp'}
                  </div>
                </div>
              ))}
            </div>

            {/* Visual Mnemonic */}
            <div className="rounded-xl bg-washi-surface/70 dark:bg-sumi-dark-surface p-4 space-y-1.5">
              <div className="text-xs font-mono font-semibold text-indigo-jp dark:text-amber-400">
                MẸO NHỚ HÌNH ẢNH: {selected.visualCue}
              </div>
              <p className="text-sm text-sumi dark:text-sumi-dark-text leading-relaxed">
                {selected.mnemonic}
              </p>
              {selected.pronunciationTip && (
                <p className="text-xs text-sumi-muted dark:text-sumi-dark-muted pt-1">
                  <strong>Phát âm:</strong> {selected.pronunciationTip}
                </p>
              )}
              {selected.confusableTip && (
                <p className="text-xs text-vermilion pt-1 font-medium">
                  <strong>Tránh nhầm:</strong> {selected.confusableTip}
                </p>
              )}
            </div>

            {/* Actions: Flashcard & Quiz primary, Writing secondary */}
            <div className="grid grid-cols-2 gap-2">
              {onOpenFlashcards && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenFlashcards(selected.script === 'katakana' ? 'katakana-all' : 'hiragana-all')
                  }
                  className="btn-vermilion inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl font-semibold text-xs"
                >
                  <SquareStack className="w-3.5 h-3.5" />
                  Học Flashcard
                </button>
              )}
              {onOpenQuiz && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenQuiz(selected.script === 'katakana' ? 'katakana' : 'hiragana')
                  }
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-indigo-jp hover:bg-indigo-jp-hover text-white font-semibold text-xs transition-colors"
                >
                  <ListChecks className="w-3.5 h-3.5" />
                  Làm Quiz {selected.script === 'katakana' ? 'Katakana' : 'Hiragana'}
                </button>
              )}
              <button
                type="button"
                onClick={() => onToggleMasteredKana(selected.char)}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-semibold transition-colors ${
                  isMastered
                    ? 'border-matcha bg-matcha/15 text-matcha dark:text-emerald-300'
                    : 'border-border-washi dark:border-sumi-dark-border hover:border-matcha text-sumi dark:text-sumi-dark-text'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {isMastered ? 'Đã thuộc' : 'Đánh dấu thuộc'}
              </button>
              <button
                type="button"
                onClick={() => handleAddToSrs(selected)}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-semibold transition-colors ${
                  inSrs
                    ? 'border-indigo-jp/40 bg-indigo-jp/10 text-indigo-jp dark:text-sky-300'
                    : 'border-border-washi dark:border-sumi-dark-border hover:border-indigo-jp text-sumi dark:text-sumi-dark-text'
                }`}
              >
                <Plus className="w-4 h-4" />
                {inSrs ? 'Đã có trong SRS' : 'Thêm vào SRS'}
              </button>
              <button
                type="button"
                onClick={() => onOpenWriting(selected.char)}
                className="col-span-2 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-dashed border-border-washi dark:border-sumi-dark-border hover:border-vermilion text-xs text-sumi-muted hover:text-vermilion transition-colors"
              >
                <PenTool className="w-3.5 h-3.5" />
                Tính năng thêm: Tập viết 「{selected.char}」 trên bảng vẽ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Dakuten, Handakuten, Yoon & Phonetics */}
      {tab === 'extras' && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-5">
            {/* Dakuten */}
            <div className="washi-card rounded-2xl p-5 space-y-3">
              <h2 className="font-serif-jp font-bold text-lg">
                Âm đục (Dakuten ゛) & Bán đục (Handakuten ゜)
              </h2>
              <p className="text-xs text-sumi-muted dark:text-sumi-dark-muted">
                Bấm vào bất kỳ chữ nào để nghe phát âm mẫu.
              </p>
              <div className="space-y-2">
                {DAKUTEN_ROWS.map((row) => (
                  <div key={row.label} className="grid grid-cols-5 gap-1.5">
                    {row.h.map(([hChar, rom], idx) => {
                      const kChar = row.k[idx][0];
                      return (
                        <button
                          key={hChar}
                          type="button"
                          onClick={() => speakJapanese(hChar, 0.9)}
                          className="rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/40 dark:bg-sumi-dark-surface hover:border-vermilion py-2 text-center transition-colors"
                        >
                          <div className="font-serif-jp text-base font-bold">
                            {hChar} <span className="text-sumi-subtle font-normal">/</span> {kChar}
                          </div>
                          <div className="text-[10px] font-mono text-sumi-muted dark:text-sumi-dark-muted">
                            {rom}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Yoon */}
            <div className="washi-card rounded-2xl p-5 space-y-3">
              <h2 className="font-serif-jp font-bold text-lg">
                Âm ghép (Yōon — Ghép với ゃ / ゅ / ょ nhỏ)
              </h2>
              <p className="text-xs text-sumi-muted dark:text-sumi-dark-muted">
                Đọc gộp thành 1 phách duy nhất (ví dụ きゃ = kya, không đọc tách ki-ya).
              </p>
              <div className="grid sm:grid-cols-2 gap-2 max-h-[340px] overflow-y-auto pr-1">
                {YOON_ROWS.map((row) => (
                  <div key={row.label} className="grid grid-cols-3 gap-1">
                    {row.h.map(([hChar, rom], idx) => (
                      <button
                        key={hChar}
                        type="button"
                        onClick={() => speakJapanese(hChar, 0.9)}
                        className="rounded-lg border border-border-washi dark:border-sumi-dark-border hover:border-vermilion py-1.5 text-center"
                      >
                        <div className="font-serif-jp text-sm font-bold">
                          {hChar}
                          <span className="text-[11px] text-sumi-subtle ml-1">{row.k[idx][0]}</span>
                        </div>
                        <div className="text-[10px] font-mono text-sumi-muted">{rom}</div>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Phonetics & Pitch Accent Guide */}
          <div className="grid md:grid-cols-3 gap-4">
            {PHONETICS_GUIDES.map((g) => (
              <div key={g.id} className="washi-card rounded-2xl p-5 space-y-3">
                <h3 className="font-serif-jp font-bold text-base text-sumi dark:text-sumi-dark-text">
                  {g.title}
                </h3>
                <div className="rounded-lg bg-vermilion/8 border border-vermilion/20 px-3 py-2 font-jp text-xs font-semibold text-vermilion">
                  {g.jpSample}
                </div>
                <p className="text-xs leading-relaxed text-sumi-muted dark:text-sumi-dark-muted">
                  {g.summary}
                </p>
                <ul className="space-y-1.5 text-xs text-sumi dark:text-sumi-dark-text list-disc pl-4">
                  {g.rules.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Confusable Pairs */}
      {tab === 'confusable' && (
        <div className="grid md:grid-cols-2 gap-4">
          {CONFUSABLE_GROUPS.map((group) => (
            <div key={group.id} className="washi-card rounded-2xl p-5 space-y-4">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 text-vermilion shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-serif-jp font-bold text-base">{group.title}</h3>
                  <p className="text-xs text-sumi-muted dark:text-sumi-dark-muted mt-1 leading-relaxed">
                    {group.rule}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {group.chars.map((ch) => {
                  const found = ALL_BASIC_KANA.find((k) => k.char === ch);
                  return (
                    <div
                      key={ch}
                      className="flex-1 min-w-[92px] rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/50 dark:bg-sumi-dark-surface p-3 text-center space-y-2"
                    >
                      <div className="font-serif-jp text-4xl font-bold">{ch}</div>
                      <div className="font-mono text-xs font-semibold text-indigo-jp dark:text-amber-400">
                        {found?.romaji}
                      </div>
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => speakJapanese(ch, 0.85)}
                          className="p-1.5 rounded-lg border border-border-washi dark:border-sumi-dark-border hover:border-vermilion"
                          title="Nghe"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenWriting(ch)}
                          className="p-1.5 rounded-lg border border-border-washi dark:border-sumi-dark-border hover:border-vermilion text-vermilion"
                          title="Tập viết chữ này"
                        >
                          <PenTool className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 5: Multi-font Kana Recognition Quiz (Real Kana style) */}
      {tab === 'quiz' && quizState && (
        <div className="max-w-2xl mx-auto washi-card rounded-2xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border-washi dark:border-sumi-dark-border">
            <div className="flex flex-wrap gap-2">
              <select
                value={quizScope}
                onChange={(e) => {
                  const val = e.target.value as 'hiragana' | 'katakana' | 'both' | 'confusable';
                  setQuizScope(val);
                  generateQuestion(val, quizFontMode);
                }}
                className="rounded-lg border border-border-washi dark:border-sumi-dark-border bg-washi-surface/60 dark:bg-sumi-dark-surface px-3 py-1.5 text-xs font-medium"
              >
                <option value="hiragana">Chỉ Hiragana (46)</option>
                <option value="katakana">Chỉ Katakana (46)</option>
                <option value="both">Cả Hiragana & Katakana</option>
                <option value="confusable">Chuyên trị chữ dễ nhầm</option>
              </select>

              <select
                value={quizFontMode}
                onChange={(e) => {
                  const fm = e.target.value as QuizFontMode;
                  setQuizFontMode(fm);
                  generateQuestion(quizScope, fm);
                }}
                className="rounded-lg border border-border-washi dark:border-sumi-dark-border bg-washi-surface/60 dark:bg-sumi-dark-surface px-3 py-1.5 text-xs font-medium"
              >
                <option value="random">Font ngẫu nhiên (Gothic / Mincho / Viết tay)</option>
                <option value="gothic">Gothic (Noto Sans JP)</option>
                <option value="mincho">Mincho (Noto Serif JP)</option>
                <option value="kyokasho">Viết tay SGK (Klee One)</option>
                <option value="brush">Thư pháp (Yuji Syuku)</option>
              </select>
            </div>

            <div className="font-mono text-xs font-semibold text-sumi-muted dark:text-sumi-dark-muted">
              Đúng: <span className="text-matcha">{quizScore.correct}</span>/{quizScore.total} • Chuỗi:{' '}
              <span className="text-vermilion">{quizScore.streak}</span>
            </div>
          </div>

          <div className="text-center space-y-2 py-4">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-washi-surface dark:bg-sumi-dark-surface text-[11px] font-mono text-sumi-muted">
              <Sparkles className="w-3 h-3 text-vermilion" />
              Kiểu chữ đang hiển thị: {FONT_STYLES[quizState.fontKey].label}
            </div>
            <div
              className={`${FONT_STYLES[quizState.fontKey].cls} text-8xl sm:text-9xl py-4 text-sumi dark:text-sumi-dark-text select-none`}
            >
              {quizState.target.char}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {quizState.options.map((opt) => {
              const isPicked = quizState.picked === opt.char;
              const isCorrect = opt.char === quizState.target.char;
              let cls =
                'border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-surface hover:border-vermilion';
              if (quizState.picked) {
                if (isCorrect) cls = 'border-matcha bg-matcha/15 text-matcha dark:text-emerald-300';
                else if (isPicked) cls = 'border-vermilion bg-vermilion/15 text-vermilion';
                else cls = 'border-border-washi dark:border-sumi-dark-border opacity-50';
              }
              return (
                <button
                  key={opt.char}
                  type="button"
                  onClick={() => handlePickAnswer(opt)}
                  className={`py-4 rounded-xl border-2 font-mono text-xl font-bold transition-all ${cls}`}
                >
                  {opt.romaji}
                </button>
              );
            })}
          </div>

          {quizState.picked && (
            <div className="rounded-xl bg-washi-surface/70 dark:bg-sumi-dark-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-sm">
                <div className="font-semibold">
                  {quizState.picked === quizState.target.char
                    ? `Chính xác! ${quizState.target.char} đọc là "${quizState.target.romaji}".`
                    : `Chưa đúng — ${quizState.target.char} đọc là "${quizState.target.romaji}".`}
                </div>
                <p className="text-xs text-sumi-muted dark:text-sumi-dark-muted mt-0.5">
                  Mẹo: {quizState.target.mnemonic}
                </p>
              </div>
              <button
                type="button"
                onClick={() => generateQuestion()}
                className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-vermilion hover:bg-vermilion-hover text-white text-xs font-semibold"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Câu tiếp theo
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
