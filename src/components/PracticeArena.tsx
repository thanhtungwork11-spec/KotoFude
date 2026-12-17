import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  Headphones,
  HelpCircle,
  Keyboard,
  Layers,
  ListChecks,
  Plus,
  Puzzle,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { SrsCard } from '../types';
import {
  CLOZE_QUESTIONS,
  SENTENCE_ORDER_QUESTIONS,
  type ClozeQuestion,
  type SentenceOrderQuestion,
} from '../data/quizzes';
import {
  ALL_BASIC_KANA,
  CONFUSABLE_GROUPS,
  HIRAGANA_BASIC,
  KATAKANA_BASIC,
} from '../data/kana';
import { KANJI_N5 } from '../data/kanji';
import { N5_LESSONS } from '../data/lessons';
import { HANVIET_RULES } from '../data/hanviet-rules';
import { HankoStamp } from './JapaneseMotifs';
import { speakJapanese } from '../utils/audio';
import { createCard } from '../utils/srs';

export type ArenaMode = 'quiz' | 'cloze' | 'order';
export type QuizTopic =
  | 'hiragana'
  | 'katakana'
  | 'confusable'
  | 'kanji-vi'
  | 'kanji-pick'
  | 'hanviet'
  | 'vocab'
  | 'mixed';

type ClozeInputMode = 'chips' | 'type';
type QuizFontMode = 'random' | 'mincho' | 'gothic' | 'kyokasho' | 'brush';

interface PracticeArenaProps {
  initialMode?: ArenaMode;
  initialTopic?: QuizTopic;
  onAddSrsCard: (card: SrsCard) => void;
  onBulkAddSrsCards: (cards: SrsCard[]) => void;
  onOpenFlashcards?: () => void;
  onLogActivity: (points?: number) => void;
}

interface DynamicQuizItem {
  id: string;
  tag: string;
  prompt: string;
  promptSub?: string;
  isCharPrompt?: boolean;
  fontClass?: string;
  fontLabel?: string;
  options: string[];
  isCharOptions?: boolean;
  answerIndex: number;
  explanation: string;
  audioText?: string;
  srsCard: SrsCard;
}

const FONT_MAP: Record<Exclude<QuizFontMode, 'random'>, { label: string; cls: string }> = {
  mincho: { label: 'Mincho', cls: 'font-serif-jp' },
  gothic: { label: 'Gothic', cls: 'font-jp' },
  kyokasho: { label: 'Viết tay SGK', cls: 'font-kyokasho' },
  brush: { label: 'Thư pháp', cls: 'font-brush' },
};

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickFont(mode: QuizFontMode): { label: string; cls: string } {
  const keys: Exclude<QuizFontMode, 'random'>[] = ['mincho', 'gothic', 'kyokasho', 'brush'];
  const key = mode === 'random' ? keys[Math.floor(Math.random() * keys.length)] : mode;
  return FONT_MAP[key];
}

function buildDynamicQuiz(
  topic: QuizTopic,
  fontMode: QuizFontMode,
  count: number = 10
): DynamicQuizItem[] {
  const allVocab = N5_LESSONS.flatMap((l) =>
    l.vocab.map((v) => ({ ...v, lessonNum: l.number }))
  );
  const allRuleExamples = HANVIET_RULES.flatMap((r) =>
    r.examples.map((ex) => ({ ...ex, ruleId: r.id, ruleName: `${r.vietnamese} → ${r.japaneseOn}` }))
  );
  const confChars = new Set(CONFUSABLE_GROUPS.flatMap((g) => g.chars));
  const confusablePool = ALL_BASIC_KANA.filter((k) => confChars.has(k.char));

  const makeKanaQ = (pool: typeof HIRAGANA_BASIC, label: string): DynamicQuizItem => {
    const target = pool[Math.floor(Math.random() * pool.length)];
    const distractors = shuffle(pool.filter((k) => k.romaji !== target.romaji)).slice(0, 3);
    const choices = shuffle([target, ...distractors]);
    const f = pickFont(fontMode);
    return {
      id: `dq-kana-${target.char}-${Math.random().toString(36).slice(2, 6)}`,
      tag: label,
      prompt: target.char,
      promptSub: target.script === 'hiragana' ? 'Hiragana • Chọn âm đọc đúng' : 'Katakana • Chọn âm đọc đúng',
      isCharPrompt: true,
      fontClass: f.cls,
      fontLabel: f.label,
      options: choices.map((c) => c.romaji),
      answerIndex: choices.findIndex((c) => c.char === target.char),
      explanation: `${target.char} đọc là "${target.romaji}". Mẹo nhớ: ${target.visualCue} — ${target.mnemonic}${target.confusableTip ? ` (${target.confusableTip})` : ''}`,
      audioText: target.char,
      srsCard: createCard({
        id: `kana:${target.char}`,
        type: 'kana',
        front: target.char,
        frontSub: target.script === 'hiragana' ? 'Hiragana' : 'Katakana',
        back: target.romaji,
        backDetail: `${target.visualCue}. ${target.mnemonic}`,
        audioText: target.char,
        writeChar: target.char,
      }),
    };
  };

  const makeKanjiToViQ = (): DynamicQuizItem => {
    const target = KANJI_N5[Math.floor(Math.random() * KANJI_N5.length)];
    const distractors = shuffle(KANJI_N5.filter((k) => k.char !== target.char)).slice(0, 3);
    const choices = shuffle([target, ...distractors]);
    const f = pickFont(fontMode);
    return {
      id: `dq-kv-${target.char}-${Math.random().toString(36).slice(2, 6)}`,
      tag: `Kanji N5 • ${target.strokes} nét`,
      prompt: target.char,
      promptSub: `On: ${target.onyomi.join('・') || '—'} | Kun: ${target.kunyomi.join('・') || '—'}`,
      isCharPrompt: true,
      fontClass: f.cls,
      fontLabel: f.label,
      options: choices.map((k) => `${k.hanViet} — ${k.meaning}`),
      answerIndex: choices.findIndex((x) => x.char === target.char),
      explanation: `${target.char} (${target.hanViet} — ${target.meaning}). Mẹo nhớ: ${target.mnemonic}`,
      audioText: target.examples[0]?.reading || target.char,
      srsCard: createCard({
        id: `kanji:${target.char}`,
        type: 'kanji',
        front: target.char,
        frontSub: `Kanji N5 • ${target.strokes} nét`,
        back: `${target.hanViet} — ${target.meaning}`,
        backDetail: target.mnemonic,
        audioText: target.examples[0]?.reading || target.char,
        writeChar: target.char,
      }),
    };
  };

  const makeViToKanjiQ = (): DynamicQuizItem => {
    const target = KANJI_N5[Math.floor(Math.random() * KANJI_N5.length)];
    const distractors = shuffle(KANJI_N5.filter((k) => k.char !== target.char)).slice(0, 3);
    const choices = shuffle([target, ...distractors]);
    return {
      id: `dq-vk-${target.char}-${Math.random().toString(36).slice(2, 6)}`,
      tag: `Chọn chữ Kanji • ${target.category}`,
      prompt: `${target.hanViet} — ${target.meaning}`,
      promptSub: `Âm đọc: ${target.onyomi[0] || target.kunyomi[0] || '—'} • ${target.strokes} nét`,
      options: choices.map((k) => k.char),
      isCharOptions: true,
      answerIndex: choices.findIndex((x) => x.char === target.char),
      explanation: `Chữ đúng là ${target.char} (${target.hanViet} — ${target.meaning}). ${target.mnemonic}`,
      audioText: target.examples[0]?.reading || target.char,
      srsCard: createCard({
        id: `kanji:${target.char}`,
        type: 'kanji',
        front: target.char,
        frontSub: `Kanji N5 • ${target.strokes} nét`,
        back: `${target.hanViet} — ${target.meaning}`,
        backDetail: target.mnemonic,
        audioText: target.examples[0]?.reading || target.char,
        writeChar: target.char,
      }),
    };
  };

  const makeVocabQ = (): DynamicQuizItem => {
    const target = allVocab[Math.floor(Math.random() * allVocab.length)];
    const distractors = shuffle(allVocab.filter((v) => v.id !== target.id)).slice(0, 3);
    const choices = shuffle([target, ...distractors]);
    return {
      id: `dq-v-${target.id}-${Math.random().toString(36).slice(2, 6)}`,
      tag: `Từ vựng Bài ${target.lessonNum}`,
      prompt: target.word,
      promptSub: target.reading,
      options: choices.map((v) => v.meaning),
      answerIndex: choices.findIndex((x) => x.id === target.id),
      explanation: `${target.word} (${target.reading}) = ${target.meaning}. VD: ${target.sentenceJp} (${target.sentenceVi})`,
      audioText: target.reading,
      srsCard: createCard({
        id: `vocab:${target.id}`,
        type: 'vocab',
        front: target.word,
        frontSub: `Bài ${target.lessonNum}`,
        back: `${target.reading} — ${target.meaning}`,
        backDetail: `${target.sentenceJp} (${target.sentenceVi})`,
        audioText: target.reading,
      }),
    };
  };

  const makeHanVietQ = (): DynamicQuizItem => {
    const target = allRuleExamples[Math.floor(Math.random() * allRuleExamples.length)];
    const distractors = shuffle(allRuleExamples.filter((e) => e.on !== target.on)).slice(0, 3);
    const choices = shuffle([target, ...distractors]);
    return {
      id: `dq-hv-${target.kanji}-${Math.random().toString(36).slice(2, 6)}`,
      tag: `Quy tắc Hán-Việt #${target.ruleId}`,
      prompt: `${target.kanji} (${target.hanViet})`,
      promptSub: `Đoán âm On (Hán-Nhật) của chữ "${target.meaning}"`,
      options: choices.map((e) => e.on),
      answerIndex: choices.findIndex((x) => x.kanji === target.kanji && x.on === target.on),
      explanation: `Áp dụng Quy tắc #${target.ruleId} (${target.ruleName}): ${target.kanji} (${target.hanViet}) → ${target.on}.`,
      audioText: target.on,
      srsCard: createCard({
        id: `kanji:${target.kanji}`,
        type: 'kanji',
        front: target.kanji,
        frontSub: `Hán-Việt: ${target.hanViet}`,
        back: `Âm On: ${target.on} — ${target.meaning}`,
        backDetail: `Quy tắc #${target.ruleId}: ${target.ruleName}`,
        audioText: target.on,
        writeChar: target.kanji,
      }),
    };
  };

  const out: DynamicQuizItem[] = [];
  for (let i = 0; i < count; i++) {
    if (topic === 'hiragana') out.push(makeKanaQ(HIRAGANA_BASIC, 'Hiragana (46)'));
    else if (topic === 'katakana') out.push(makeKanaQ(KATAKANA_BASIC, 'Katakana (46)'));
    else if (topic === 'confusable') out.push(makeKanaQ(confusablePool, 'Chữ dễ nhầm'));
    else if (topic === 'kanji-vi') out.push(makeKanjiToViQ());
    else if (topic === 'kanji-pick') out.push(makeViToKanjiQ());
    else if (topic === 'hanviet') out.push(makeHanVietQ());
    else if (topic === 'vocab') out.push(makeVocabQ());
    else {
      const r = i % 5;
      if (r === 0) out.push(makeKanaQ(ALL_BASIC_KANA, 'Kana tổng hợp'));
      else if (r === 1) out.push(makeKanjiToViQ());
      else if (r === 2) out.push(makeViToKanjiQ());
      else if (r === 3) out.push(makeVocabQ());
      else out.push(makeHanVietQ());
    }
  }
  return out;
}

const CLOZE_CATEGORIES = [
  'Tất cả',
  'Điền chữ Kanji',
  'Trợ từ cốt lõi',
  'Động từ & Thì',
  'Tính từ い / な',
  'Chỉ định & Vị trí',
  'Sở thích & Giao tiếp',
] as const;

const QUIZ_TOPICS: { id: QuizTopic; label: string }[] = [
  { id: 'hiragana', label: 'Hiragana (46)' },
  { id: 'katakana', label: 'Katakana (46)' },
  { id: 'confusable', label: 'Kana dễ nhầm' },
  { id: 'kanji-vi', label: 'Kanji → Hán-Việt' },
  { id: 'kanji-pick', label: 'Nghĩa → Chọn Kanji' },
  { id: 'hanviet', label: 'Hán-Việt → Âm On' },
  { id: 'vocab', label: 'Từ vựng N5' },
  { id: 'mixed', label: 'Trộn tất cả' },
];

export const PracticeArena: React.FC<PracticeArenaProps> = ({
  initialMode = 'quiz',
  initialTopic = 'kanji-vi',
  onAddSrsCard,
  onBulkAddSrsCards,
  onOpenFlashcards,
  onLogActivity,
}) => {
  const [mode, setMode] = useState<ArenaMode>(initialMode);

  // === Mode 1 (Focal): Kana & Kanji Quiz State ===
  const [quizTopic, setQuizTopic] = useState<QuizTopic>(initialTopic);
  const [quizFontMode, setQuizFontMode] = useState<QuizFontMode>('random');
  const [listeningOnly, setListeningOnly] = useState(false);
  const [quizDeck, setQuizDeck] = useState<DynamicQuizItem[]>(() =>
    buildDynamicQuiz(initialTopic, 'random', 10)
  );
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizPicked, setQuizPicked] = useState<number | null>(null);
  const [quizStats, setQuizStats] = useState({ correct: 0, streak: 0, bestStreak: 0 });
  const [missedQuiz, setMissedQuiz] = useState<DynamicQuizItem[]>([]);
  const [quizDone, setQuizDone] = useState(false);

  // === Mode 2: Cloze Fill-in-the-Blank State ===
  const [clozeCat, setClozeCat] = useState<(typeof CLOZE_CATEGORIES)[number]>('Tất cả');
  const [inputMode, setInputMode] = useState<ClozeInputMode>('chips');
  const [clozeDeck, setClozeDeck] = useState<ClozeQuestion[]>(() =>
    shuffle(CLOZE_QUESTIONS).slice(0, 10)
  );
  const [clozeIdx, setClozeIdx] = useState(0);
  const [typedValue, setTypedValue] = useState('');
  const [clozeResult, setClozeResult] = useState<{
    submitted: string;
    correct: boolean;
  } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [clozeStats, setClozeStats] = useState({ correct: 0, streak: 0, bestStreak: 0 });
  const [missedCloze, setMissedCloze] = useState<ClozeQuestion[]>([]);
  const [clozeDone, setClozeDone] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // === Mode 3: Sentence Order State ===
  const [orderDeck, setOrderDeck] = useState<SentenceOrderQuestion[]>(() =>
    shuffle(SENTENCE_ORDER_QUESTIONS)
  );
  const [orderIdx, setOrderIdx] = useState(0);
  const [scrambledTokens, setScrambledTokens] = useState<string[]>([]);
  const [selectedTokens, setSelectedTokens] = useState<number[]>([]);
  const [orderChecked, setOrderChecked] = useState<boolean | null>(null);
  const [orderScore, setOrderScore] = useState(0);
  const [orderDone, setOrderDone] = useState(false);

  const startQuizRound = useCallback(
    (topic: QuizTopic = quizTopic, fm: QuizFontMode = quizFontMode) => {
      setQuizTopic(topic);
      setQuizFontMode(fm);
      setQuizDeck(buildDynamicQuiz(topic, fm, 10));
      setQuizIdx(0);
      setQuizPicked(null);
      setQuizStats({ correct: 0, streak: 0, bestStreak: 0 });
      setMissedQuiz([]);
      setQuizDone(false);
    },
    [quizFontMode, quizTopic]
  );

  // Sync deep-link props when jumping from FlashcardStudio / Dashboard / Kana / Kanji
  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    startQuizRound(initialTopic, quizFontMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTopic]);

  const currentQuiz = quizDeck[quizIdx];

  // Auto-play audio in Listening Quiz mode
  useEffect(() => {
    if (mode === 'quiz' && listeningOnly && currentQuiz?.audioText && quizPicked === null && !quizDone) {
      speakJapanese(currentQuiz.audioText, 0.85);
    }
  }, [currentQuiz, listeningOnly, mode, quizDone, quizPicked]);

  const handlePickQuiz = useCallback(
    (idx: number) => {
      if (!currentQuiz || quizPicked !== null) return;
      setQuizPicked(idx);
      const ok = idx === currentQuiz.answerIndex;
      if (ok) {
        setQuizStats((s) => {
          const nextStreak = s.streak + 1;
          return {
            correct: s.correct + 1,
            streak: nextStreak,
            bestStreak: Math.max(s.bestStreak, nextStreak),
          };
        });
        onLogActivity(1);
      } else {
        setQuizStats((s) => ({ ...s, streak: 0 }));
        setMissedQuiz((prev) => [...prev, currentQuiz]);
      }
      if (currentQuiz.audioText) speakJapanese(currentQuiz.audioText, 0.9);
    },
    [currentQuiz, onLogActivity, quizPicked]
  );

  const handleNextQuiz = useCallback(() => {
    if (quizIdx + 1 >= quizDeck.length) {
      setQuizDone(true);
      onLogActivity(2);
    } else {
      setQuizIdx((i) => i + 1);
      setQuizPicked(null);
    }
  }, [onLogActivity, quizDeck.length, quizIdx]);

  // === Cloze Logic ===
  const currentCloze = clozeDeck[clozeIdx];
  const shuffledClozeChoices = useMemo(
    () => (currentCloze ? shuffle(currentCloze.choices) : []),
    [currentCloze]
  );

  const startClozeRound = useCallback(
    (category: (typeof CLOZE_CATEGORIES)[number] = clozeCat) => {
      const pool =
        category === 'Tất cả'
          ? CLOZE_QUESTIONS
          : CLOZE_QUESTIONS.filter((q) => q.category === category);
      setClozeDeck(shuffle(pool).slice(0, Math.min(10, pool.length)));
      setClozeIdx(0);
      setTypedValue('');
      setClozeResult(null);
      setShowHint(false);
      setClozeStats({ correct: 0, streak: 0, bestStreak: 0 });
      setMissedCloze([]);
      setClozeDone(false);
    },
    [clozeCat]
  );

  const submitClozeAnswer = useCallback(
    (rawVal: string) => {
      if (!currentCloze || clozeResult) return;
      const cleaned = rawVal.trim().toLowerCase();
      if (!cleaned) return;

      const isCorrect =
        cleaned === currentCloze.answerJp.toLowerCase() ||
        currentCloze.acceptedInputs.some((acc) => acc.toLowerCase() === cleaned);

      setClozeResult({
        submitted: isCorrect ? currentCloze.answerJp : rawVal.trim(),
        correct: isCorrect,
      });

      if (isCorrect) {
        setClozeStats((s) => {
          const nextStreak = s.streak + 1;
          return {
            correct: s.correct + 1,
            streak: nextStreak,
            bestStreak: Math.max(s.bestStreak, nextStreak),
          };
        });
        onLogActivity(1);
      } else {
        setClozeStats((s) => ({ ...s, streak: 0 }));
        setMissedCloze((prev) => [...prev, currentCloze]);
      }

      speakJapanese(currentCloze.fullReading, 0.9);
    },
    [clozeResult, currentCloze, onLogActivity]
  );

  const nextCloze = useCallback(() => {
    if (clozeIdx + 1 >= clozeDeck.length) {
      setClozeDone(true);
      onLogActivity(2);
    } else {
      setClozeIdx((i) => i + 1);
      setTypedValue('');
      setClozeResult(null);
      setShowHint(false);
    }
  }, [clozeDeck.length, clozeIdx, onLogActivity]);

  // === Sentence Order Logic ===
  const currentOrder = orderDeck[orderIdx];
  useEffect(() => {
    if (!currentOrder) return;
    let mixed = shuffle(currentOrder.correctTokens);
    if (mixed.join('') === currentOrder.correctTokens.join('') && mixed.length > 1) {
      mixed = [...mixed.slice(1), mixed[0]];
    }
    setScrambledTokens(mixed);
    setSelectedTokens([]);
    setOrderChecked(null);
  }, [currentOrder]);

  useEffect(() => {
    if (mode === 'cloze' && inputMode === 'type' && !clozeResult && !clozeDone) {
      inputRef.current?.focus();
    }
  }, [mode, inputMode, clozeIdx, clozeResult, clozeDone]);

  // Unified Keyboard Shortcuts across Quiz & Cloze
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.tagName === 'SELECT';

      if (mode === 'quiz' && !quizDone && currentQuiz && !inInput) {
        if (quizPicked !== null && e.key === 'Enter') {
          e.preventDefault();
          handleNextQuiz();
          return;
        }
        if (e.key.toLowerCase() === 'a' && currentQuiz.audioText) {
          e.preventDefault();
          speakJapanese(currentQuiz.audioText, 0.88);
          return;
        }
        if (quizPicked === null) {
          const idx = ['1', '2', '3', '4'].indexOf(e.key);
          if (idx !== -1 && idx < currentQuiz.options.length) {
            e.preventDefault();
            handlePickQuiz(idx);
          }
        }
      }

      if (mode === 'cloze' && !clozeDone && currentCloze) {
        if (clozeResult && e.key === 'Enter') {
          e.preventDefault();
          nextCloze();
          return;
        }
        if (!clozeResult && inputMode === 'chips' && !inInput) {
          const idx = ['1', '2', '3', '4'].indexOf(e.key);
          if (idx !== -1 && shuffledClozeChoices[idx]) {
            e.preventDefault();
            submitClozeAnswer(shuffledClozeChoices[idx]);
          }
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    clozeDone,
    clozeResult,
    currentCloze,
    currentQuiz,
    handleNextQuiz,
    handlePickQuiz,
    inputMode,
    mode,
    nextCloze,
    quizDone,
    quizPicked,
    shuffledClozeChoices,
    submitClozeAnswer,
  ]);

  const clozeToSrsCard = (q: ClozeQuestion): SrsCard =>
    createCard({
      id: `cloze:${q.id}`,
      type: 'grammar',
      front: `${q.before} [ ___ ] ${q.after}`,
      frontSub: `Điền khuyết • ${q.category}`,
      back: `${q.answerJp} — ${q.viMeaning}`,
      backDetail: q.explanation,
      audioText: q.fullReading,
    });

  const handleToggleOrderToken = (idx: number) => {
    if (orderChecked !== null) return;
    if (selectedTokens.includes(idx)) {
      setSelectedTokens((prev) => prev.filter((i) => i !== idx));
    } else {
      setSelectedTokens((prev) => [...prev, idx]);
    }
  };

  const handleCheckOrder = () => {
    if (!currentOrder || selectedTokens.length !== scrambledTokens.length) return;
    const assembled = selectedTokens.map((i) => scrambledTokens[i]).join('');
    const target = currentOrder.correctTokens.join('');
    const ok = assembled === target;
    setOrderChecked(ok);
    if (ok) {
      setOrderScore((s) => s + 1);
      onLogActivity(2);
    }
    speakJapanese(currentOrder.fullReading, 0.9);
  };

  const handleNextOrder = () => {
    if (orderIdx + 1 >= orderDeck.length) setOrderDone(true);
    else setOrderIdx((i) => i + 1);
  };

  const restartOrder = () => {
    setOrderDeck(shuffle(SENTENCE_ORDER_QUESTIONS));
    setOrderIdx(0);
    setOrderScore(0);
    setOrderDone(false);
  };

  const gradeStamp = (pct: number) => (pct >= 90 ? '極' : pct >= 75 ? '優' : '良');

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header & 3 Mode Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-vermilion font-semibold flex items-center gap-1.5">
            <ListChecks className="w-3.5 h-3.5" />
            演習場 • Trọng tâm Kiểm tra Chữ Kana, Kanji & Ngữ pháp N5
          </div>
          <h1 className="font-serif-jp text-2xl sm:text-3xl font-bold text-sumi dark:text-sumi-dark-text mt-0.5">
            Quiz Chữ & Kanji, Điền chỗ trống & Ghép câu
          </h1>
        </div>

        <div className="inline-flex p-1 rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/70 dark:bg-sumi-dark-surface self-start shrink-0">
          {[
            { id: 'quiz' as ArenaMode, label: '1. Quiz Chữ & Kanji', icon: ListChecks },
            { id: 'cloze' as ArenaMode, label: '2. Điền chỗ trống', icon: Sparkles },
            { id: 'order' as ArenaMode, label: '3. Ghép câu SOV', icon: Puzzle },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`whitespace-nowrap inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                  mode === m.id
                    ? 'bg-washi-card dark:bg-sumi-dark-card text-vermilion font-semibold shadow-xs'
                    : 'text-sumi-muted dark:text-sumi-dark-muted hover:text-sumi dark:hover:text-sumi-dark-text'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          MODE 1 (FOCAL): KANA & KANJI QUIZ (MULTI-FONT + AUDIO LISTENING MODE)
         ===================================================================== */}
      {mode === 'quiz' && (
        <div className="space-y-4">
          <div className="washi-card rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {QUIZ_TOPICS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => startQuizRound(t.id, quizFontMode)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    quizTopic === t.id
                      ? 'border-vermilion bg-vermilion text-white font-semibold'
                      : 'border-border-washi dark:border-sumi-dark-border text-sumi-muted dark:text-sumi-dark-muted hover:text-sumi'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-washi/70 dark:border-sumi-dark-border">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={quizFontMode}
                  onChange={(e) => startQuizRound(quizTopic, e.target.value as QuizFontMode)}
                  className="rounded-lg border border-border-washi dark:border-sumi-dark-border bg-washi-surface/60 dark:bg-sumi-dark-surface px-2.5 py-1.5 text-xs font-medium"
                >
                  <option value="random">Font ngẫu nhiên (4 kiểu chữ)</option>
                  <option value="mincho">Mincho (Noto Serif JP)</option>
                  <option value="gothic">Gothic (Noto Sans JP)</option>
                  <option value="kyokasho">Viết tay SGK (Klee One)</option>
                  <option value="brush">Thư pháp (Yuji Syuku)</option>
                </select>

                <button
                  type="button"
                  onClick={() => setListeningOnly((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    listeningOnly
                      ? 'border-indigo-jp bg-indigo-jp/10 text-indigo-jp dark:text-kintsugi font-semibold'
                      : 'border-border-washi dark:border-sumi-dark-border text-sumi-muted'
                  }`}
                  title="Ẩn mặt chữ ở đề bài — chỉ nghe âm thanh rồi đoán đáp án"
                >
                  <Headphones className="w-3.5 h-3.5" />
                  Chế độ Nghe đoán: {listeningOnly ? 'BẬT' : 'TẮT'}
                </button>
              </div>

              <div className="flex items-center gap-2">
                {onOpenFlashcards && (
                  <button
                    type="button"
                    onClick={onOpenFlashcards}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-jp dark:text-kintsugi hover:underline"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Ôn lại bằng Flashcard
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => startQuizRound(quizTopic, quizFontMode)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border-washi dark:border-sumi-dark-border text-xs font-mono text-sumi-muted hover:text-vermilion"
                >
                  <RefreshCw className="w-3 h-3" />
                  Đề mới
                </button>
              </div>
            </div>
          </div>

          {!quizDone && currentQuiz ? (
            <div
              key={currentQuiz.id}
              className="animate-fade-up max-w-2xl mx-auto washi-card rounded-2xl p-6 sm:p-8 space-y-6"
            >
              {/* Top Progress & Streak */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="px-2.5 py-0.5 rounded-md bg-vermilion/10 text-vermilion font-semibold">
                    {currentQuiz.tag} • Câu {quizIdx + 1}/{quizDeck.length}
                  </span>
                  <div className="flex items-center gap-3 text-sumi-muted">
                    <span className="inline-flex items-center gap-1 font-semibold text-vermilion">
                      <Flame className="w-3.5 h-3.5" />
                      x{quizStats.streak}
                    </span>
                    <span>
                      Đúng: <strong className="text-matcha">{quizStats.correct}</strong>
                    </span>
                  </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-washi-surface dark:bg-sumi-dark-surface overflow-hidden">
                  <div
                    className="h-full bg-vermilion transition-all duration-300"
                    style={{
                      width: `${((quizIdx + (quizPicked !== null ? 1 : 0)) / quizDeck.length) * 100}%`,
                    }}
                  />
                </div>
              </div>

              {/* Prompt Card */}
              <div className="text-center py-4 space-y-3">
                {currentQuiz.fontLabel && !listeningOnly && (
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-washi-surface dark:bg-sumi-dark-surface text-[11px] font-mono text-sumi-muted">
                    Kiểu chữ: {currentQuiz.fontLabel}
                  </span>
                )}

                {listeningOnly && quizPicked === null ? (
                  <div className="py-5 space-y-3">
                    <button
                      type="button"
                      onClick={() => currentQuiz.audioText && speakJapanese(currentQuiz.audioText, 0.85)}
                      className="btn-vermilion mx-auto w-20 h-20 rounded-full flex items-center justify-center shadow-md"
                      title="Nghe lại âm thanh (Phím A)"
                    >
                      <Volume2 className="w-8 h-8" />
                    </button>
                    <div className="text-xs font-mono text-sumi-muted">
                      Nghe âm thanh và chọn đáp án đúng (Bấm A để nghe lại)
                    </div>
                  </div>
                ) : (
                  <>
                    <div
                      className={`${currentQuiz.fontClass || 'font-serif-jp'} font-bold text-sumi dark:text-sumi-dark-text leading-tight ${
                        currentQuiz.isCharPrompt
                          ? 'text-8xl sm:text-9xl py-2'
                          : currentQuiz.prompt.length <= 6
                            ? 'text-4xl sm:text-5xl'
                            : 'text-2xl sm:text-3xl'
                      }`}
                    >
                      {currentQuiz.prompt}
                    </div>
                    {currentQuiz.promptSub && (
                      <div className="text-xs sm:text-sm font-mono text-sumi-muted dark:text-sumi-dark-muted">
                        {currentQuiz.promptSub}
                      </div>
                    )}
                    {currentQuiz.audioText && (
                      <button
                        type="button"
                        onClick={() => speakJapanese(currentQuiz.audioText!, 0.88)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-border-washi dark:border-sumi-dark-border hover:border-vermilion text-xs text-sumi-muted hover:text-vermilion"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Nghe phát âm (A)
                      </button>
                    )}
                  </>
                )}
              </div>

              {/* 4 Answer Choices */}
              <div className="grid grid-cols-2 gap-3">
                {currentQuiz.options.map((opt, idx) => {
                  const isCorrect = idx === currentQuiz.answerIndex;
                  const isPicked = idx === quizPicked;
                  let cls =
                    'border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-surface hover:border-vermilion hover:-translate-y-0.5';
                  if (quizPicked !== null) {
                    if (isCorrect) {
                      cls = 'border-matcha bg-matcha/15 text-matcha dark:text-emerald-300 font-bold';
                    } else if (isPicked) {
                      cls = 'border-vermilion bg-vermilion/15 text-vermilion';
                    } else {
                      cls = 'border-border-washi dark:border-sumi-dark-border opacity-50';
                    }
                  }
                  return (
                    <button
                      key={`${opt}-${idx}`}
                      type="button"
                      onClick={() => handlePickQuiz(idx)}
                      className={`px-4 py-4 rounded-xl border-2 transition-all ${
                        currentQuiz.isCharOptions
                          ? 'text-center font-serif-jp text-4xl font-bold'
                          : 'text-left text-sm sm:text-base font-semibold'
                      } ${cls}`}
                    >
                      <span className="font-mono text-[11px] opacity-55 mr-2">{idx + 1}.</span>
                      {opt}
                    </button>
                  );
                })}
              </div>

              {/* Feedback & Next */}
              {quizPicked !== null && (
                <div className="animate-fade-up rounded-2xl bg-washi-surface/75 dark:bg-sumi-dark-surface p-4 space-y-3 border border-border-washi/80 dark:border-sumi-dark-border">
                  <div className="flex items-start gap-2">
                    {quizPicked === currentQuiz.answerIndex ? (
                      <CheckCircle2 className="w-5 h-5 text-matcha shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 text-vermilion shrink-0 mt-0.5" />
                    )}
                    <p className="text-xs sm:text-sm leading-relaxed text-sumi dark:text-sumi-dark-text">
                      {currentQuiz.explanation}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onAddSrsCard(currentQuiz.srsCard)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-card hover:border-indigo-jp text-xs font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5 text-indigo-jp dark:text-kintsugi" />
                      Lưu vào SRS
                    </button>
                    <button
                      type="button"
                      onClick={handleNextQuiz}
                      className="btn-vermilion m-arrow-host inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-sm font-semibold"
                    >
                      {quizIdx + 1 >= quizDeck.length ? 'Xem tổng kết' : 'Câu tiếp (Enter)'}
                      <ArrowRight className="w-4 h-4 m-arrow" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="animate-fade-up max-w-xl mx-auto washi-card rounded-2xl p-8 text-center space-y-5">
              <div className="flex justify-center">
                <HankoStamp
                  text={gradeStamp(Math.round((quizStats.correct / Math.max(1, quizDeck.length)) * 100))}
                  sub={`${quizStats.correct}/${quizDeck.length}`}
                  size="lg"
                  animated
                />
              </div>
              <h2 className="font-serif-jp text-2xl font-bold">Hoàn thành vòng Quiz Chữ & Kanji!</h2>
              <p className="text-sm text-sumi-muted dark:text-sumi-dark-muted">
                Điểm số: <strong>{quizStats.correct}/{quizDeck.length}</strong> • Chuỗi đúng dài nhất:{' '}
                <strong>{quizStats.bestStreak}</strong>.
              </p>
              <div className="flex flex-wrap justify-center gap-2.5">
                {missedQuiz.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onBulkAddSrsCards(missedQuiz.map((q) => q.srsCard))}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-indigo-jp/40 bg-indigo-jp/10 text-indigo-jp dark:text-kintsugi text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Lưu {missedQuiz.length} câu sai vào SRS
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => startQuizRound(quizTopic, quizFontMode)}
                  className="btn-vermilion inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold"
                >
                  <RefreshCw className="w-4 h-4" />
                  Tạo đề mới 10 câu
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          MODE 2: FILL-IN-THE-BLANK (CLOZE — KANJI + TRỢ TỪ + NGỮ PHÁP)
         ===================================================================== */}
      {mode === 'cloze' && (
        <div className="space-y-4">
          <div className="washi-card rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {CLOZE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setClozeCat(cat);
                    startClozeRound(cat);
                  }}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    clozeCat === cat
                      ? 'border-vermilion bg-vermilion text-white font-semibold'
                      : 'border-border-washi dark:border-sumi-dark-border text-sumi-muted dark:text-sumi-dark-muted hover:text-sumi'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/65 dark:bg-sumi-dark-surface shrink-0 self-start md:self-auto">
              <button
                type="button"
                onClick={() => setInputMode('chips')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  inputMode === 'chips'
                    ? 'bg-washi-card dark:bg-sumi-dark-card text-vermilion shadow-xs'
                    : 'text-sumi-muted'
                }`}
              >
                Chọn mảnh ghép
              </button>
              <button
                type="button"
                onClick={() => setInputMode('type')}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  inputMode === 'type'
                    ? 'bg-washi-card dark:bg-sumi-dark-card text-vermilion shadow-xs'
                    : 'text-sumi-muted'
                }`}
              >
                <Keyboard className="w-3.5 h-3.5" />
                Tự gõ (Romaji / Kana)
              </button>
            </div>
          </div>

          {!clozeDone && currentCloze ? (
            <div
              key={currentCloze.id}
              className="animate-fade-up max-w-3xl mx-auto washi-card rounded-2xl p-6 sm:p-8 space-y-6"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="px-2.5 py-0.5 rounded-md bg-vermilion/10 text-vermilion font-semibold">
                    {currentCloze.category} • Câu {clozeIdx + 1}/{clozeDeck.length}
                  </span>
                  <div className="flex items-center gap-3 text-sumi-muted dark:text-sumi-dark-muted">
                    <span className="inline-flex items-center gap-1 font-semibold text-vermilion">
                      <Flame className="w-3.5 h-3.5" />
                      Chuỗi x{clozeStats.streak}
                    </span>
                    <span>Đúng: {clozeStats.correct}</span>
                  </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-washi-surface dark:bg-sumi-dark-surface overflow-hidden">
                  <div
                    className="h-full bg-vermilion transition-all duration-300"
                    style={{
                      width: `${((clozeIdx + (clozeResult ? 1 : 0)) / clozeDeck.length) * 100}%`,
                    }}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/45 dark:bg-sumi-dark-surface/75 p-6 sm:p-8 text-center space-y-4">
                <div className="font-serif-jp text-2xl sm:text-3xl leading-[1.9] text-sumi dark:text-sumi-dark-text flex flex-wrap items-center justify-center gap-x-1.5 gap-y-2">
                  {currentCloze.before && <span>{currentCloze.before}</span>}

                  {inputMode === 'type' && !clozeResult ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        submitClozeAnswer(typedValue);
                      }}
                      className="inline-flex items-center"
                    >
                      <input
                        ref={inputRef}
                        type="text"
                        value={typedValue}
                        onChange={(e) => setTypedValue(e.target.value)}
                        placeholder="gõ đáp án..."
                        className="w-36 sm:w-44 text-center font-jp text-xl sm:text-2xl font-bold px-3 py-1 rounded-xl border-2 border-vermilion bg-washi-card dark:bg-sumi-dark-card text-vermilion focus:outline-none"
                      />
                    </form>
                  ) : (
                    <span
                      className={`inline-flex items-center justify-center min-w-[72px] px-4 py-1 rounded-xl border-2 font-jp font-bold transition-all ${
                        !clozeResult
                          ? 'border-dashed border-vermilion/60 bg-vermilion/[0.06] text-vermilion'
                          : clozeResult.correct
                            ? 'border-matcha bg-matcha/15 text-matcha dark:text-emerald-300'
                            : 'border-vermilion bg-vermilion/15 text-vermilion'
                      }`}
                    >
                      {clozeResult ? clozeResult.submitted : '___'}
                    </span>
                  )}

                  {currentCloze.after && <span>{currentCloze.after}</span>}
                </div>

                <p className="text-sm sm:text-base font-medium text-indigo-jp dark:text-kintsugi">
                  “{currentCloze.viMeaning}”
                </p>

                <div className="flex items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-card text-xs text-sumi-muted hover:text-vermilion"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    {showHint ? currentCloze.hint : 'Xem gợi ý'}
                  </button>
                  {clozeResult && (
                    <button
                      type="button"
                      onClick={() => speakJapanese(currentCloze.fullReading, 0.88)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-vermilion/40 bg-vermilion/10 text-vermilion text-xs font-semibold"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Nghe câu hoàn chỉnh
                    </button>
                  )}
                </div>
              </div>

              {!clozeResult ? (
                inputMode === 'chips' ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {shuffledClozeChoices.map((ch, idx) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => submitClozeAnswer(ch)}
                        className="washi-card washi-card-interactive py-4 px-3 rounded-xl font-jp text-lg sm:text-xl font-bold text-sumi dark:text-sumi-dark-text text-center"
                      >
                        <span className="block text-[10px] font-mono text-sumi-subtle mb-1">
                          Phím {idx + 1}
                        </span>
                        {ch}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                    <span className="text-xs text-sumi-muted dark:text-sumi-dark-muted">
                      Mẹo: Gõ <strong>Romaji</strong> (vd: <code>wa</code>, <code>nihon</code>,{' '}
                      <code>densha</code>) hoặc <strong>Hiragana / Kanji</strong> rồi bấm Enter!
                    </span>
                    <button
                      type="button"
                      onClick={() => submitClozeAnswer(typedValue)}
                      disabled={!typedValue.trim()}
                      className="btn-vermilion px-6 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-40 shrink-0"
                    >
                      Kiểm tra (Enter)
                    </button>
                  </div>
                )
              ) : (
                <div
                  className={`animate-fade-up rounded-2xl border p-5 space-y-3 ${
                    clozeResult.correct
                      ? 'border-matcha/40 bg-matcha/10'
                      : 'border-vermilion/40 bg-vermilion/10'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {clozeResult.correct ? (
                      <CheckCircle2 className="w-5 h-5 text-matcha shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 text-vermilion shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1">
                      <div className="font-bold text-sm text-sumi dark:text-sumi-dark-text">
                        {clozeResult.correct
                          ? `Chính xác! Đáp án là 「${currentCloze.answerJp}」.`
                          : `Chưa đúng — đáp án đúng là 「${currentCloze.answerJp}」.`}
                      </div>
                      <p className="text-xs sm:text-sm text-sumi dark:text-sumi-dark-text/90 leading-relaxed">
                        {currentCloze.explanation}
                      </p>
                      <div className="text-xs font-jp text-sumi-muted dark:text-sumi-dark-muted pt-0.5">
                        Cách đọc: {currentCloze.fullReading}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => onAddSrsCard(clozeToSrsCard(currentCloze))}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-card hover:border-indigo-jp text-xs font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5 text-indigo-jp dark:text-kintsugi" />
                      Lưu câu này vào SRS
                    </button>
                    <button
                      type="button"
                      onClick={nextCloze}
                      className="btn-vermilion m-arrow-host inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold"
                    >
                      {clozeIdx + 1 >= clozeDeck.length ? 'Xem tổng kết' : 'Câu tiếp theo (Enter)'}
                      <ArrowRight className="w-4 h-4 m-arrow" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="animate-fade-up max-w-2xl mx-auto washi-card rounded-2xl p-8 text-center space-y-6">
              <div className="flex justify-center">
                <HankoStamp
                  text={gradeStamp(Math.round((clozeStats.correct / Math.max(1, clozeDeck.length)) * 100))}
                  sub={`${Math.round((clozeStats.correct / Math.max(1, clozeDeck.length)) * 100)}%`}
                  size="lg"
                  animated
                />
              </div>
              <div className="space-y-1">
                <h2 className="font-serif-jp text-2xl font-bold">
                  Hoàn thành vòng Điền vào chỗ trống!
                </h2>
                <p className="text-sm text-sumi-muted dark:text-sumi-dark-muted">
                  Bạn trả lời đúng <strong>{clozeStats.correct}/{clozeDeck.length}</strong> câu • Chuỗi dài nhất:{' '}
                  <strong>{clozeStats.bestStreak}</strong>.
                </p>
              </div>

              {missedCloze.length > 0 && (
                <div className="text-left rounded-2xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/50 dark:bg-sumi-dark-surface p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-vermilion">
                      CÁC CÂU CẦN ÔN LẠI ({missedCloze.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => onBulkAddSrsCards(missedCloze.map(clozeToSrsCard))}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-indigo-jp text-white text-xs font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Lưu hết vào SRS
                    </button>
                  </div>
                  {missedCloze.map((q) => (
                    <div key={q.id} className="text-xs border-t border-border-washi/60 dark:border-sumi-dark-border pt-2">
                      <div className="font-jp font-bold text-sm">
                        {q.before}
                        <span className="text-vermilion underline mx-0.5">{q.answerJp}</span>
                        {q.after}
                      </div>
                      <div className="text-sumi-muted dark:text-sumi-dark-muted">{q.viMeaning}</div>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => startClozeRound()}
                className="btn-vermilion inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold"
              >
                <RefreshCw className="w-4 h-4" />
                Luyện vòng mới
              </button>
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          MODE 3: SENTENCE ORDER BUILDER (GHÉP TRẬT TỰ CÂU SOV)
         ===================================================================== */}
      {mode === 'order' && (
        <div className="max-w-3xl mx-auto">
          {!orderDone && currentOrder ? (
            <div
              key={currentOrder.id}
              className="animate-fade-up washi-card rounded-2xl p-6 sm:p-8 space-y-6"
            >
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="px-2.5 py-0.5 rounded-md bg-indigo-jp/10 text-indigo-jp dark:text-kintsugi font-semibold">
                  Ghép câu SOV • Câu {orderIdx + 1}/{orderDeck.length}
                </span>
                <span className="text-sumi-muted">Đúng: {orderScore}</span>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-mono text-sumi-subtle uppercase">
                  Dịch sang tiếng Nhật bằng cách sắp xếp các mảnh ghép:
                </div>
                <h2 className="font-serif-jp text-xl sm:text-2xl font-bold text-sumi dark:text-sumi-dark-text">
                  “{currentOrder.viPrompt}”
                </h2>
                <p className="text-xs text-sumi-muted dark:text-sumi-dark-muted">
                  Gợi ý cấu trúc: {currentOrder.grammarHint}
                </p>
              </div>

              <div
                className={`min-h-[84px] rounded-2xl border-2 p-4 flex flex-wrap items-center gap-2 transition-colors ${
                  orderChecked === true
                    ? 'border-matcha bg-matcha/10'
                    : orderChecked === false
                      ? 'border-vermilion bg-vermilion/10'
                      : 'border-dashed border-border-washi dark:border-sumi-dark-border bg-washi-surface/45 dark:bg-sumi-dark-surface/70'
                }`}
              >
                {selectedTokens.length === 0 ? (
                  <span className="text-xs font-mono text-sumi-subtle mx-auto">
                    Bấm lần lượt các mảnh tiếng Nhật bên dưới để ghép thành câu hoàn chỉnh...
                  </span>
                ) : (
                  selectedTokens.map((tokIdx, pos) => (
                    <button
                      key={`placed-${tokIdx}-${pos}`}
                      type="button"
                      onClick={() => handleToggleOrderToken(tokIdx)}
                      className="px-4 py-2 rounded-xl border border-vermilion/50 bg-washi-card dark:bg-sumi-dark-card font-jp text-base sm:text-lg font-bold text-sumi dark:text-sumi-dark-text shadow-xs hover:border-vermilion"
                    >
                      {scrambledTokens[tokIdx]}
                    </button>
                  ))
                )}
              </div>

              <div className="flex flex-wrap justify-center gap-2.5">
                {scrambledTokens.map((tok, idx) => {
                  const used = selectedTokens.includes(idx);
                  return (
                    <button
                      key={`bank-${idx}`}
                      type="button"
                      disabled={used || orderChecked !== null}
                      onClick={() => handleToggleOrderToken(idx)}
                      className={`px-4 py-2.5 rounded-xl border font-jp text-base sm:text-lg font-semibold transition-all ${
                        used
                          ? 'opacity-25 border-dashed border-border-washi cursor-default'
                          : 'washi-card washi-card-interactive text-sumi dark:text-sumi-dark-text'
                      }`}
                    >
                      {tok}
                    </button>
                  );
                })}
              </div>

              {orderChecked === null ? (
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTokens([])}
                    disabled={selectedTokens.length === 0}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-washi dark:border-sumi-dark-border text-xs font-medium disabled:opacity-40"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Xếp lại
                  </button>
                  <button
                    type="button"
                    onClick={handleCheckOrder}
                    disabled={selectedTokens.length !== scrambledTokens.length}
                    className="btn-vermilion px-6 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-40"
                  >
                    Kiểm tra câu
                  </button>
                </div>
              ) : (
                <div
                  className={`animate-fade-up rounded-2xl border p-4 space-y-2.5 ${
                    orderChecked ? 'border-matcha/40 bg-matcha/10' : 'border-vermilion/40 bg-vermilion/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-bold text-sm flex items-center gap-2">
                      {orderChecked ? (
                        <CheckCircle2 className="w-4 h-4 text-matcha" />
                      ) : (
                        <XCircle className="w-4 h-4 text-vermilion" />
                      )}
                      {orderChecked
                        ? 'Chuẩn trật tự tiếng Nhật!'
                        : `Câu đúng: ${currentOrder.correctTokens.join(' ')}`}
                    </div>
                    <button
                      type="button"
                      onClick={() => speakJapanese(currentOrder.fullReading, 0.88)}
                      className="p-1.5 rounded-lg border border-border-washi bg-washi-card dark:bg-sumi-dark-card text-vermilion"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm text-sumi-muted dark:text-sumi-dark-muted">
                    {currentOrder.explanation}
                  </p>
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={handleNextOrder}
                      className="btn-vermilion m-arrow-host inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-sm font-semibold"
                    >
                      {orderIdx + 1 >= orderDeck.length ? 'Xem kết quả' : 'Câu tiếp theo'}
                      <ArrowRight className="w-4 h-4 m-arrow" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="animate-fade-up washi-card rounded-2xl p-8 text-center space-y-5">
              <HankoStamp
                text={gradeStamp(Math.round((orderScore / Math.max(1, orderDeck.length)) * 100))}
                sub={`${orderScore}/${orderDeck.length}`}
                size="lg"
                animated
              />
              <h2 className="font-serif-jp text-2xl font-bold">
                Hoàn thành bài luyện Ghép trật tự câu!
              </h2>
              <p className="text-sm text-sumi-muted dark:text-sumi-dark-muted">
                Bạn ghép đúng <strong>{orderScore}/{orderDeck.length}</strong> câu tiếng Nhật chuẩn SOV.
              </p>
              <button
                type="button"
                onClick={restartOrder}
                className="btn-vermilion inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold"
              >
                <RefreshCw className="w-4 h-4" />
                Luyện vòng mới
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
