import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Keyboard,
  Layers,
  ListChecks,
  PenTool,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { SrsCard, UserProgress } from '../types';
import {
  ALL_BASIC_KANA,
  CONFUSABLE_GROUPS,
  HIRAGANA_BASIC,
  KATAKANA_BASIC,
} from '../data/kana';
import { KANJI_N5 } from '../data/kanji';
import { N5_LESSONS } from '../data/lessons';
import { StrokePreviewSvg, hasStrokeData } from './StrokePreviewSvg';
import { HankoStamp } from './JapaneseMotifs';
import { speakJapanese } from '../utils/audio';
import { createCard } from '../utils/srs';

export type FlashcardDeckId =
  | 'hiragana-15'
  | 'hiragana-all'
  | 'katakana-all'
  | 'kana-confusable'
  | 'kanji-time-num'
  | 'kanji-people-nature'
  | 'kanji-dir-adj'
  | 'kanji-verbs'
  | 'kanji-all'
  | 'vocab-n5';

interface StudyFlashcard {
  id: string;
  kind: 'kana' | 'kanji' | 'vocab';
  charKey?: string;
  jpMain: string;
  jpSub?: string;
  badge: string;
  viMain: string;
  viSub?: string;
  hint: string;
  mnemonic: string;
  extraNote?: string;
  examples?: { word: string; reading: string; meaning: string }[];
  audioText: string;
  srsPayload: SrsCard;
}

interface DeckMeta {
  id: FlashcardDeckId;
  group: 'Kana' | 'Kanji N5' | 'Từ vựng';
  title: string;
  jpTag: string;
  countLabel: string;
  quizTopicLink: string;
}

export const FLASHCARD_DECKS: DeckMeta[] = [
  { id: 'hiragana-15', group: 'Kana', title: 'Hiragana Nhập môn (A–KA–SA)', jpTag: 'あ〜そ', countLabel: '15 chữ', quizTopicLink: 'hiragana' },
  { id: 'hiragana-all', group: 'Kana', title: 'Hiragana trọn bộ', jpTag: '平仮名', countLabel: '46 chữ', quizTopicLink: 'hiragana' },
  { id: 'katakana-all', group: 'Kana', title: 'Katakana trọn bộ', jpTag: '片仮名', countLabel: '46 chữ', quizTopicLink: 'katakana' },
  { id: 'kana-confusable', group: 'Kana', title: 'Kana dễ nhầm (シ/ツ/ソ/ン...)', jpTag: '注意', countLabel: '17 chữ', quizTopicLink: 'confusable' },
  { id: 'kanji-time-num', group: 'Kanji N5', title: 'Kanji Số đếm & Thời gian', jpTag: '数・時', countLabel: '28 chữ', quizTopicLink: 'kanji-vi' },
  { id: 'kanji-people-nature', group: 'Kanji N5', title: 'Kanji Con người & Thiên nhiên', jpTag: '人・自然', countLabel: '30 chữ', quizTopicLink: 'kanji-vi' },
  { id: 'kanji-dir-adj', group: 'Kanji N5', title: 'Kanji Phương hướng & Tính chất', jpTag: '方向・色', countLabel: '25 chữ', quizTopicLink: 'kanji-vi' },
  { id: 'kanji-verbs', group: 'Kanji N5', title: 'Kanji Động từ & Học tập', jpTag: '行動', countLabel: '22 chữ', quizTopicLink: 'kanji-vi' },
  { id: 'kanji-all', group: 'Kanji N5', title: 'Trọn bộ 105 Kanji N5', jpTag: '全漢字', countLabel: '105 chữ', quizTopicLink: 'kanji-vi' },
  { id: 'vocab-n5', group: 'Từ vựng', title: 'Từ vựng i+1 (8 bài N5)', jpTag: '語彙', countLabel: '25 từ', quizTopicLink: 'vocab' },
];

type FontStyleKey = 'mincho' | 'gothic' | 'kyokasho' | 'brush';

const FONT_OPTIONS: Record<FontStyleKey, { label: string; cls: string }> = {
  mincho: { label: 'Mincho', cls: 'font-serif-jp' },
  gothic: { label: 'Gothic', cls: 'font-jp' },
  kyokasho: { label: 'Viết tay SGK', cls: 'font-kyokasho' },
  brush: { label: 'Thư pháp', cls: 'font-brush' },
};

interface FlashcardStudioProps {
  initialDeck?: FlashcardDeckId;
  progress: UserProgress;
  onMarkMasteredKana: (char: string, forceMastered?: boolean) => void;
  onMarkMasteredKanji: (char: string, forceMastered?: boolean) => void;
  onAddSrsCard: (card: SrsCard) => void;
  onOpenQuiz: (topic?: string) => void;
  onOpenWriting: (char: string) => void;
  onLogActivity: (points?: number) => void;
}

function buildCardsForDeck(deckId: FlashcardDeckId): StudyFlashcard[] {
  const fromKana = (list: typeof HIRAGANA_BASIC): StudyFlashcard[] =>
    list.map((k) => ({
      id: `fc-kana-${k.char}`,
      kind: 'kana',
      charKey: k.char,
      jpMain: k.char,
      jpSub: k.script === 'hiragana' ? 'Hiragana' : 'Katakana',
      badge: k.script === 'hiragana' ? '平仮名 • Hiragana' : '片仮名 • Katakana',
      viMain: k.romaji,
      viSub: k.visualCue,
      hint: `Liên tưởng: ${k.visualCue}`,
      mnemonic: k.mnemonic,
      extraNote: k.confusableTip || k.pronunciationTip,
      audioText: k.char,
      srsPayload: createCard({
        id: `kana:${k.char}`,
        type: 'kana',
        front: k.char,
        frontSub: k.script === 'hiragana' ? 'Hiragana' : 'Katakana',
        back: k.romaji,
        backDetail: `${k.visualCue}. ${k.mnemonic}`,
        audioText: k.char,
        writeChar: k.char,
      }),
    }));

  const fromKanji = (list: typeof KANJI_N5): StudyFlashcard[] =>
    list.map((k) => ({
      id: `fc-kanji-${k.char}`,
      kind: 'kanji',
      charKey: k.char,
      jpMain: k.char,
      jpSub: `${k.strokes} nét • Bộ ${k.radicals.join(' + ')}`,
      badge: `漢字 N5 • ${k.category}`,
      viMain: `${k.hanViet} — ${k.meaning}`,
      viSub: `On: ${k.onyomi.join('・') || '—'}  |  Kun: ${k.kunyomi.join('・') || '—'}`,
      hint: `Âm Hán-Việt: ${k.hanViet} (${k.strokes} nét)`,
      mnemonic: k.mnemonic,
      examples: k.examples,
      audioText: k.examples[0]?.reading || k.char,
      srsPayload: createCard({
        id: `kanji:${k.char}`,
        type: 'kanji',
        front: k.char,
        frontSub: `Kanji N5 • ${k.strokes} nét`,
        back: `${k.hanViet} — ${k.meaning}`,
        backDetail: `On: ${k.onyomi.join('・') || '—'} | Kun: ${k.kunyomi.join('・') || '—'} • ${k.mnemonic}`,
        audioText: k.examples[0]?.reading || k.char,
        writeChar: k.char,
      }),
    }));

  if (deckId === 'hiragana-15') return fromKana(HIRAGANA_BASIC.slice(0, 15));
  if (deckId === 'hiragana-all') return fromKana(HIRAGANA_BASIC);
  if (deckId === 'katakana-all') return fromKana(KATAKANA_BASIC);
  if (deckId === 'kana-confusable') {
    const confChars = new Set(CONFUSABLE_GROUPS.flatMap((g) => g.chars));
    return fromKana(ALL_BASIC_KANA.filter((k) => confChars.has(k.char)));
  }
  if (deckId === 'kanji-time-num') {
    return fromKanji(
      KANJI_N5.filter(
        (k) => k.category === 'Số đếm & Đơn vị' || k.category === 'Thời gian & Lịch'
      )
    );
  }
  if (deckId === 'kanji-people-nature') {
    return fromKanji(
      KANJI_N5.filter(
        (k) => k.category === 'Con người & Cơ thể' || k.category === 'Thiên nhiên & Địa điểm'
      )
    );
  }
  if (deckId === 'kanji-dir-adj') {
    return fromKanji(
      KANJI_N5.filter(
        (k) => k.category === 'Phương hướng & Vị trí' || k.category === 'Tính chất & Màu sắc'
      )
    );
  }
  if (deckId === 'kanji-verbs') {
    return fromKanji(KANJI_N5.filter((k) => k.category === 'Hành động & Học tập'));
  }
  if (deckId === 'kanji-all') return fromKanji(KANJI_N5);

  // vocab-n5
  return N5_LESSONS.flatMap((l) =>
    l.vocab.map((v) => ({
      id: `fc-vocab-${v.id}`,
      kind: 'vocab' as const,
      jpMain: v.word,
      jpSub: v.reading,
      badge: `語彙 • Bài ${l.number} • ${v.pitchLabel}`,
      viMain: v.meaning,
      viSub: v.hanViet ? `Hán-Việt: ${v.hanViet} • Đọc: ${v.reading}` : `Đọc: ${v.reading}`,
      hint: v.hanViet ? `Hán-Việt: ${v.hanViet}` : `Cách đọc: ${v.reading}`,
      mnemonic: `${v.sentenceJp} — ${v.sentenceVi}`,
      extraNote: `Đọc câu: ${v.sentenceReading}`,
      audioText: v.reading,
      srsPayload: createCard({
        id: `vocab:${v.id}`,
        type: 'vocab',
        front: v.word,
        frontSub: v.hanViet ? `${v.hanViet} • Bài ${l.number}` : `Bài ${l.number}`,
        back: `${v.reading} — ${v.meaning}`,
        backDetail: `${v.sentenceJp} (${v.sentenceVi})`,
        audioText: v.reading,
      }),
    }))
  );
}

export const FlashcardStudio: React.FC<FlashcardStudioProps> = ({
  initialDeck = 'hiragana-15',
  progress,
  onMarkMasteredKana,
  onMarkMasteredKanji,
  onAddSrsCard,
  onOpenQuiz,
  onOpenWriting,
  onLogActivity,
}) => {
  const [deckId, setDeckId] = useState<FlashcardDeckId>(initialDeck);
  const [onlyUnmastered, setOnlyUnmastered] = useState(false);
  const [reverseMode, setReverseMode] = useState(false);
  const [autoAudio, setAutoAudio] = useState(true);
  const [fontKey, setFontKey] = useState<FontStyleKey>('mincho');

  const [queue, setQueue] = useState<StudyFlashcard[]>(() => buildCardsForDeck(initialDeck));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [sessionKnown, setSessionKnown] = useState(0);
  const [sessionRepeat, setSessionRepeat] = useState(0);
  const [sessionComplete, setSessionComplete] = useState(false);

  const deckMeta = useMemo(
    () => FLASHCARD_DECKS.find((d) => d.id === deckId) ?? FLASHCARD_DECKS[0],
    [deckId]
  );

  const loadDeck = useCallback(
    (targetDeck: FlashcardDeckId, shouldShuffle = false, filterUnmastered = onlyUnmastered) => {
      let list = buildCardsForDeck(targetDeck);
      if (filterUnmastered) {
        const filtered = list.filter((c) => {
          if (c.kind === 'kana' && c.charKey) return !progress.masteredKana.includes(c.charKey);
          if (c.kind === 'kanji' && c.charKey) return !progress.masteredKanji.includes(c.charKey);
          return true;
        });
        if (filtered.length > 0) list = filtered;
      }
      if (shouldShuffle) {
        list = [...list].sort(() => Math.random() - 0.5);
      }
      setDeckId(targetDeck);
      setQueue(list);
      setCurrentIndex(0);
      setIsFlipped(false);
      setShowHint(false);
      setSessionKnown(0);
      setSessionRepeat(0);
      setSessionComplete(false);
    },
    [onlyUnmastered, progress.masteredKana, progress.masteredKanji]
  );

  useEffect(() => {
    loadDeck(initialDeck, false, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialDeck]);

  const currentCard = queue[currentIndex] ?? null;

  const isCardMastered = useMemo(() => {
    if (!currentCard || !currentCard.charKey) return false;
    if (currentCard.kind === 'kana') return progress.masteredKana.includes(currentCard.charKey);
    if (currentCard.kind === 'kanji') return progress.masteredKanji.includes(currentCard.charKey);
    return false;
  }, [currentCard, progress.masteredKana, progress.masteredKanji]);

  const handleFlip = useCallback(() => {
    if (!currentCard) return;
    setIsFlipped((prev) => {
      const next = !prev;
      if (next && autoAudio) {
        speakJapanese(currentCard.audioText, 0.88);
      }
      return next;
    });
  }, [autoAudio, currentCard]);

  const advanceCard = useCallback(
    (requeueCurrent: boolean) => {
      setIsFlipped(false);
      setShowHint(false);

      if (requeueCurrent && currentCard) {
        setQueue((prev) => [...prev, currentCard]);
      }

      if (currentIndex + 1 >= queue.length + (requeueCurrent ? 1 : 0)) {
        setSessionComplete(true);
        onLogActivity(2);
      } else {
        setCurrentIndex((i) => i + 1);
      }
    },
    [currentCard, currentIndex, onLogActivity, queue.length]
  );

  const handleMarkAgain = useCallback(() => {
    if (!currentCard) return;
    setSessionRepeat((n) => n + 1);
    onAddSrsCard(currentCard.srsPayload);
    advanceCard(true);
  }, [advanceCard, currentCard, onAddSrsCard]);

  const handleMarkSrs = useCallback(() => {
    if (!currentCard) return;
    onAddSrsCard(currentCard.srsPayload);
    onLogActivity(1);
    advanceCard(false);
  }, [advanceCard, currentCard, onAddSrsCard, onLogActivity]);

  const handleMarkMastered = useCallback(() => {
    if (!currentCard) return;
    setSessionKnown((n) => n + 1);
    if (currentCard.kind === 'kana' && currentCard.charKey) {
      onMarkMasteredKana(currentCard.charKey, true);
    } else if (currentCard.kind === 'kanji' && currentCard.charKey) {
      onMarkMasteredKanji(currentCard.charKey, true);
    } else {
      onLogActivity(1);
    }
    advanceCard(false);
  }, [advanceCard, currentCard, onLogActivity, onMarkMasteredKana, onMarkMasteredKanji]);

  // Keyboard shortcuts: Space flip, 1/2/3 grade, ArrowLeft/ArrowRight browse, A audio
  useEffect(() => {
    if (sessionComplete || !currentCard) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        handleFlip();
      } else if (e.key.toLowerCase() === 'a') {
        e.preventDefault();
        speakJapanese(currentCard.audioText, 0.88);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (currentIndex + 1 < queue.length) {
          setIsFlipped(false);
          setShowHint(false);
          setCurrentIndex((i) => i + 1);
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (currentIndex > 0) {
          setIsFlipped(false);
          setShowHint(false);
          setCurrentIndex((i) => i - 1);
        }
      } else if (isFlipped) {
        if (e.key === '1') handleMarkAgain();
        else if (e.key === '2') handleMarkSrs();
        else if (e.key === '3') handleMarkMastered();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    currentCard,
    currentIndex,
    handleFlip,
    handleMarkAgain,
    handleMarkMastered,
    handleMarkSrs,
    isFlipped,
    queue.length,
    sessionComplete,
  ]);

  const progressPct = queue.length > 0 ? Math.round(((currentIndex + (sessionComplete ? 1 : 0)) / queue.length) * 100) : 0;

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-vermilion font-semibold flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            暗記カード • Trọng tâm Học thuộc Chữ Kana & 105 Kanji N5
          </div>
          <h1 className="font-serif-jp text-2xl sm:text-3xl font-bold text-sumi dark:text-sumi-dark-text mt-0.5">
            Flashcard 3D học Chữ, Kanji & Từ vựng
          </h1>
        </div>

        <button
          type="button"
          onClick={() => onOpenQuiz(deckMeta.quizTopicLink)}
          className="btn-vermilion m-arrow-host self-start inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold"
        >
          <ListChecks className="w-4 h-4" />
          Làm Quiz kiểm tra bộ này
          <ArrowRight className="w-4 h-4 m-arrow" />
        </button>
      </div>

      {/* Main 12-Col Layout: Deck Library (Left) + 3D Interactive Flashcard Stage (Right) */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left: Curated Kana & Kanji Decks */}
        <div className="lg:col-span-4 washi-card rounded-2xl p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-jp font-bold text-sm text-sumi dark:text-sumi-dark-text">
              Chọn bộ thẻ để học ngay
            </h2>
            <button
              type="button"
              onClick={() => {
                const next = !onlyUnmastered;
                setOnlyUnmastered(next);
                loadDeck(deckId, false, next);
              }}
              className={`px-2 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
                onlyUnmastered
                  ? 'border-vermilion bg-vermilion/10 text-vermilion font-semibold'
                  : 'border-border-washi dark:border-sumi-dark-border text-sumi-muted'
              }`}
            >
              Chỉ thẻ chưa thuộc
            </button>
          </div>

          {(['Kana', 'Kanji N5', 'Từ vựng'] as const).map((group) => (
            <div key={group} className="space-y-1.5">
              <div className="text-[10px] font-mono uppercase tracking-widest text-sumi-subtle px-1">
                {group}
              </div>
              {FLASHCARD_DECKS.filter((d) => d.group === group).map((d) => {
                const active = d.id === deckId;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => loadDeck(d.id, false, onlyUnmastered)}
                    className={`w-full text-left rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 transition-all ${
                      active
                        ? 'border-vermilion bg-vermilion text-white shadow-xs'
                        : 'border-border-washi/80 dark:border-sumi-dark-border bg-washi-surface/35 dark:bg-sumi-dark-surface/60 hover:border-vermilion/50 text-sumi dark:text-sumi-dark-text'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-semibold truncate">{d.title}</div>
                      <div
                        className={`text-[10px] font-mono ${
                          active ? 'text-white/80' : 'text-sumi-muted dark:text-sumi-dark-muted'
                        }`}
                      >
                        {d.countLabel}
                      </div>
                    </div>
                    <span
                      className={`font-serif-jp text-xs shrink-0 px-1.5 py-0.5 rounded ${
                        active
                          ? 'bg-white/15 text-white'
                          : 'bg-washi-card dark:bg-sumi-dark-card text-vermilion'
                      }`}
                    >
                      {d.jpTag}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Right: 3D Flashcard Stage */}
        <div className="lg:col-span-8 space-y-4">
          {/* Study Options Toolbar */}
          <div className="washi-card rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => loadDeck(deckId, true, onlyUnmastered)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion text-xs font-medium"
                title="Xáo trộn ngẫu nhiên bộ thẻ"
              >
                <Shuffle className="w-3.5 h-3.5 text-vermilion" />
                Trộn thẻ
              </button>

              <button
                type="button"
                onClick={() => {
                  setReverseMode((r) => !r);
                  setIsFlipped(false);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                  reverseMode
                    ? 'border-indigo-jp bg-indigo-jp/10 text-indigo-jp dark:text-kintsugi font-semibold'
                    : 'border-border-washi dark:border-sumi-dark-border text-sumi-muted'
                }`}
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                {reverseMode ? 'Nghĩa Việt → Chữ Nhật' : 'Chữ Nhật → Nghĩa'}
              </button>

              <button
                type="button"
                onClick={() => setAutoAudio((a) => !a)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                  autoAudio
                    ? 'border-vermilion/40 bg-vermilion/8 text-vermilion'
                    : 'border-border-washi dark:border-sumi-dark-border text-sumi-muted'
                }`}
              >
                <Volume2 className="w-3.5 h-3.5" />
                Tự đọc: {autoAudio ? 'BẬT' : 'TẮT'}
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-mono text-sumi-subtle">Font:</span>
              <select
                value={fontKey}
                onChange={(e) => setFontKey(e.target.value as FontStyleKey)}
                className="rounded-lg border border-border-washi dark:border-sumi-dark-border bg-washi-surface/60 dark:bg-sumi-dark-surface px-2.5 py-1 text-xs font-medium"
              >
                {(Object.keys(FONT_OPTIONS) as FontStyleKey[]).map((fk) => (
                  <option key={fk} value={fk}>
                    {FONT_OPTIONS[fk].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Progress Strip */}
          <div className="space-y-1.5 px-1">
            <div className="flex items-center justify-between text-xs font-mono text-sumi-muted dark:text-sumi-dark-muted">
              <span>
                {deckMeta.title} • Thẻ {Math.min(currentIndex + 1, queue.length)}/{queue.length}
              </span>
              <span>
                Đã thuộc phiên này: <strong className="text-matcha">{sessionKnown}</strong> • Lặp lại:{' '}
                <strong className="text-vermilion">{sessionRepeat}</strong>
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-washi-surface dark:bg-sumi-dark-surface overflow-hidden">
              <div
                className="h-full bg-vermilion transition-all duration-300"
                style={{ width: `${Math.max(3, progressPct)}%` }}
              />
            </div>
          </div>

          {!sessionComplete && currentCard ? (
            <div className="space-y-4">
              {/* 3D Flippable Washi Flashcard */}
              <div className="perspective-1000">
                <div
                  key={`${currentCard.id}-${currentIndex}`}
                  onClick={handleFlip}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleFlip();
                  }}
                  aria-label="Bấm để lật thẻ Flashcard"
                  className={`flashcard-inner cursor-pointer h-[390px] sm:h-[410px] ${
                    isFlipped ? 'is-flipped' : ''
                  }`}
                >
                  {/* FRONT FACE */}
                  <div className="flashcard-face washi-card absolute inset-0 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
                    {/* Corner marks */}
                    <span className="pointer-events-none absolute top-3 left-3 w-3 h-3 border-t-2 border-l-2 border-vermilion/35" />
                    <span className="pointer-events-none absolute top-3 right-3 w-3 h-3 border-t-2 border-r-2 border-vermilion/35" />
                    <span className="pointer-events-none absolute bottom-3 left-3 w-3 h-3 border-b-2 border-l-2 border-vermilion/35" />
                    <span className="pointer-events-none absolute bottom-3 right-3 w-3 h-3 border-b-2 border-r-2 border-vermilion/35" />

                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-md bg-vermilion/10 text-vermilion text-xs font-mono font-semibold">
                        {currentCard.badge}
                      </span>
                      <div className="flex items-center gap-2">
                        {isCardMastered && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-matcha/15 text-matcha dark:text-emerald-300 text-[11px] font-semibold">
                            <CheckCircle2 className="w-3 h-3" />
                            Đã thuộc
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            speakJapanese(currentCard.audioText, 0.85);
                          }}
                          className="p-2 rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion text-vermilion"
                          title="Nghe phát âm (Phím A)"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="text-center space-y-3 my-auto py-4">
                      {!reverseMode ? (
                        <>
                          <div
                            className={`${FONT_OPTIONS[fontKey].cls} leading-none font-bold text-sumi dark:text-sumi-dark-text select-none ${
                              currentCard.jpMain.length <= 1
                                ? 'text-8xl sm:text-9xl'
                                : currentCard.jpMain.length <= 3
                                  ? 'text-6xl sm:text-7xl'
                                  : 'text-4xl sm:text-5xl'
                            }`}
                          >
                            {currentCard.jpMain}
                          </div>
                          {currentCard.jpSub && currentCard.kind !== 'vocab' && (
                            <div className="text-xs font-mono text-sumi-muted dark:text-sumi-dark-muted">
                              {currentCard.jpSub}
                            </div>
                          )}
                        </>
                      ) : (
                        <>
                          <div className="text-xs font-mono uppercase text-sumi-subtle">
                            Đoán chữ tiếng Nhật tương ứng
                          </div>
                          <div className="font-serif-jp text-3xl sm:text-4xl font-bold text-sumi dark:text-sumi-dark-text">
                            {currentCard.viMain}
                          </div>
                          {currentCard.viSub && (
                            <div className="text-sm text-sumi-muted dark:text-sumi-dark-muted">
                              {currentCard.viSub}
                            </div>
                          )}
                        </>
                      )}

                      {showHint && (
                        <div className="inline-block rounded-xl bg-indigo-jp/10 border border-indigo-jp/25 px-3.5 py-1.5 text-xs font-medium text-indigo-jp dark:text-kintsugi">
                          {currentCard.hint}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-xs text-sumi-subtle">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowHint((h) => !h);
                        }}
                        className="inline-flex items-center gap-1 hover:text-vermilion transition-colors"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        {showHint ? 'Ẩn gợi ý' : 'Gợi ý nhanh'}
                      </button>
                      <span className="font-mono">
                        Chạm vào thẻ hoặc bấm <kbd className="px-1.5 py-0.5 rounded bg-washi-surface dark:bg-sumi-dark-surface border border-border-washi dark:border-sumi-dark-border">Space</kbd> để lật
                      </span>
                    </div>
                  </div>

                  {/* BACK FACE */}
                  <div className="flashcard-face flashcard-back washi-card absolute inset-0 rounded-2xl p-6 sm:p-7 flex flex-col justify-between overflow-y-auto">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-mono uppercase text-vermilion font-semibold">
                          ĐÁP ÁN & MẸO NHỚ NHANH
                        </span>
                        <div className="flex items-baseline gap-3 mt-1 flex-wrap">
                          <span className="font-serif-jp text-3xl sm:text-4xl font-bold text-vermilion">
                            {reverseMode ? currentCard.jpMain : currentCard.viMain}
                          </span>
                          {!reverseMode && currentCard.kind === 'kana' && (
                            <span className="font-serif-jp text-2xl font-bold text-sumi dark:text-sumi-dark-text">
                              ({currentCard.jpMain})
                            </span>
                          )}
                        </div>
                        {currentCard.viSub && (
                          <div className="text-xs sm:text-sm font-mono text-indigo-jp dark:text-kintsugi mt-1 font-medium">
                            {currentCard.viSub}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            speakJapanese(currentCard.audioText, 0.85);
                          }}
                          className="p-2 rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion text-vermilion"
                          title="Nghe lại"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                        {isCardMastered && <HankoStamp text="済" size="sm" />}
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-12 gap-4 items-center my-auto py-3">
                      <div className={currentCard.charKey && hasStrokeData(currentCard.charKey) ? 'sm:col-span-8 space-y-2.5' : 'sm:col-span-12 space-y-2.5'}>
                        <div className="rounded-xl bg-washi-surface/75 dark:bg-sumi-dark-surface p-3.5 text-sm leading-relaxed text-sumi dark:text-sumi-dark-text">
                          <div className="text-[10px] font-mono uppercase text-sumi-subtle mb-1">
                            Mẹo nhớ / Ngữ cảnh
                          </div>
                          {currentCard.mnemonic}
                        </div>

                        {currentCard.extraNote && (
                          <p className="text-xs text-vermilion bg-vermilion/[0.07] rounded-lg px-3 py-2 font-medium">
                            {currentCard.extraNote}
                          </p>
                        )}

                        {currentCard.examples && currentCard.examples.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {currentCard.examples.map((ex) => (
                              <button
                                key={ex.word}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  speakJapanese(ex.reading, 0.88);
                                }}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-card hover:border-vermilion text-xs"
                              >
                                <span className="font-jp font-bold">{ex.word}</span>
                                <span className="text-sumi-muted">({ex.reading}: {ex.meaning})</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {currentCard.charKey && hasStrokeData(currentCard.charKey) && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="sm:col-span-4 flex flex-col items-center gap-1.5"
                        >
                          <StrokePreviewSvg
                            char={currentCard.charKey}
                            size={128}
                            autoPlay={isFlipped}
                            showNumbers
                            showGrid
                          />
                          <button
                            type="button"
                            onClick={() => onOpenWriting(currentCard.charKey!)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-sumi-muted hover:text-vermilion transition-colors"
                          >
                            <PenTool className="w-3 h-3" />
                            Thử viết trên bảng vẽ
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-mono text-sumi-subtle pt-1 border-t border-border-washi/60 dark:border-sumi-dark-border">
                      <span>Bấm thẻ để lật lại mặt trước</span>
                      <span>Phím tắt: 1 (Chưa nhớ) • 2 (Lưu SRS) • 3 (Đã thuộc)</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Controls Bar below Card */}
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={handleMarkAgain}
                  className="rounded-xl border border-vermilion/45 bg-vermilion/[0.06] hover:bg-vermilion/14 py-3 px-3 text-center transition-colors"
                >
                  <div className="font-bold text-sm text-vermilion">
                    Chưa nhớ <kbd className="text-[10px] font-mono opacity-65">(1)</kbd>
                  </div>
                  <div className="text-[11px] text-sumi-muted dark:text-sumi-dark-muted mt-0.5">
                    Lặp lại cuối vòng + SRS
                  </div>
                </button>

                <button
                  type="button"
                  onClick={handleMarkSrs}
                  className="rounded-xl border border-indigo-jp/45 bg-indigo-jp/[0.06] hover:bg-indigo-jp/14 py-3 px-3 text-center transition-colors"
                >
                  <div className="font-bold text-sm text-indigo-jp dark:text-kintsugi">
                    Cần ôn lại <kbd className="text-[10px] font-mono opacity-65">(2)</kbd>
                  </div>
                  <div className="text-[11px] text-sumi-muted dark:text-sumi-dark-muted mt-0.5">
                    Đưa vào lịch SRS
                  </div>
                </button>

                <button
                  type="button"
                  onClick={handleMarkMastered}
                  className="rounded-xl border border-matcha/50 bg-matcha/12 hover:bg-matcha/20 py-3 px-3 text-center transition-colors"
                >
                  <div className="font-bold text-sm text-matcha dark:text-emerald-300">
                    Đã thuộc! <kbd className="text-[10px] font-mono opacity-65">(3)</kbd>
                  </div>
                  <div className="text-[11px] text-sumi-muted dark:text-sumi-dark-muted mt-0.5">
                    Đánh dấu hoàn thành
                  </div>
                </button>
              </div>

              {/* Browse Prev / Next */}
              <div className="flex items-center justify-between text-xs text-sumi-muted px-1">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => {
                    setIsFlipped(false);
                    setShowHint(false);
                    setCurrentIndex((i) => Math.max(0, i - 1));
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border-washi dark:border-sumi-dark-border disabled:opacity-35 hover:border-vermilion"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Thẻ trước (←)
                </button>
                <span className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[11px]">
                  <Keyboard className="w-3.5 h-3.5" />
                  Space: Lật thẻ • A: Nghe âm • 1/2/3: Đánh giá
                </span>
                <button
                  type="button"
                  disabled={currentIndex + 1 >= queue.length}
                  onClick={() => {
                    setIsFlipped(false);
                    setShowHint(false);
                    setCurrentIndex((i) => Math.min(queue.length - 1, i + 1));
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border-washi dark:border-sumi-dark-border disabled:opacity-35 hover:border-vermilion"
                >
                  Thẻ tiếp (→)
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            /* Session Complete Celebration + Seamless Jump to Quiz */
            <div className="animate-fade-up washi-card rounded-2xl p-8 text-center space-y-5">
              <div className="flex justify-center">
                <HankoStamp text="極" sub="XONG VÒNG" size="lg" animated />
              </div>
              <div className="space-y-1.5">
                <h2 className="font-serif-jp text-2xl font-bold">
                  Bạn đã lật hết bộ thẻ 「{deckMeta.title}」!
                </h2>
                <p className="text-sm text-sumi-muted dark:text-sumi-dark-muted">
                  Đánh dấu đã thuộc: <strong className="text-matcha">{sessionKnown}</strong> thẻ • Cần ôn thêm:{' '}
                  <strong className="text-vermilion">{sessionRepeat}</strong> thẻ (đã tự động lưu vào Sổ SRS).
                </p>
              </div>

              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onOpenQuiz(deckMeta.quizTopicLink)}
                  className="btn-vermilion m-arrow-host inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold"
                >
                  <Sparkles className="w-4 h-4" />
                  Làm Quiz kiểm tra ngay bộ vừa học
                  <ArrowRight className="w-4 h-4 m-arrow" />
                </button>
                <button
                  type="button"
                  onClick={() => loadDeck(deckId, true, onlyUnmastered)}
                  className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion text-sm font-medium"
                >
                  <RefreshCw className="w-4 h-4" />
                  Trộn lại & Lật vòng mới
                </button>
                <button
                  type="button"
                  onClick={() => loadDeck(deckId, false, false)}
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-border-washi dark:border-sumi-dark-border text-xs text-sumi-muted"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Học lại từ đầu
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
