import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  BookText,
  Calendar,
  Flame,
  Layers,
  ListChecks,
  PenTool,
  RefreshCw,
  Repeat,
  Sparkles,
  SquareStack,
  Volume2,
} from 'lucide-react';
import type { AppView, UserProgress } from '../types';
import type { FlashcardDeckId } from './FlashcardStudio';
import type { ArenaMode, QuizTopic } from './PracticeArena';
import { getDueCards, getTodayIso } from '../utils/srs';
import { ALL_BASIC_KANA } from '../data/kana';
import { KANJI_N5 } from '../data/kanji';
import { N5_LESSONS } from '../data/lessons';
import { TADOKU_STORIES } from '../data/stories';
import { StrokePreviewSvg } from './StrokePreviewSvg';
import { HankoStamp, RollingCounter } from './JapaneseMotifs';
import { speakJapanese } from '../utils/audio';

interface DashboardProps {
  progress: UserProgress;
  onNavigate: (view: AppView) => void;
  onOpenFlashcards: (deck?: FlashcardDeckId) => void;
  onOpenPractice: (mode?: ArenaMode, topic?: QuizTopic) => void;
  onOpenWriting: (char: string) => void;
}

function buildHeatmapDays(activityLog: Record<string, number>, weeks: number = 36) {
  const totalDays = weeks * 7;
  const today = new Date();
  const days: { date: string; count: number; label: string }[] = [];

  for (let i = totalDays - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const iso = `${y}-${m}-${dd}`;
    days.push({
      date: iso,
      count: activityLog[iso] || 0,
      label: `${dd}/${m}/${y}`,
    });
  }
  return days;
}

function computeStreak(activityLog: Record<string, number>): number {
  const today = new Date();
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    const count = activityLog[iso] || 0;
    if (count > 0) streak++;
    else if (i === 0) continue;
    else break;
  }
  return streak;
}

function getJapaneseGreeting(): { jp: string; vi: string } {
  const h = new Date().getHours();
  if (h < 11) return { jp: 'おはようございます', vi: 'Chào buổi sáng trong lành' };
  if (h < 18) return { jp: 'こんにちは', vi: 'Chào buổi chiều tĩnh tại' };
  return { jp: 'こんばんは', vi: 'Chào buổi tối thư thái' };
}

export const Dashboard: React.FC<DashboardProps> = ({
  progress,
  onNavigate,
  onOpenFlashcards,
  onOpenPractice,
  onOpenWriting,
}) => {
  const dueCards = useMemo(() => getDueCards(progress.srsCards), [progress.srsCards]);
  const heatmapDays = useMemo(() => buildHeatmapDays(progress.activityLog, 28), [progress.activityLog]);
  const streak = useMemo(() => computeStreak(progress.activityLog), [progress.activityLog]);
  const todayCount = progress.activityLog[getTodayIso()] || 0;
  const totalPracticedChars = Object.keys(progress.writingRecords).length;
  const totalStudyDays = Object.values(progress.activityLog).filter((c) => c > 0).length;

  const [kotdOffset, setKotdOffset] = useState(0);
  const kanjiOfDay = useMemo(() => {
    const daySeed = new Date().getDate() + new Date().getMonth() * 31 + kotdOffset;
    return KANJI_N5[daySeed % KANJI_N5.length];
  }, [kotdOffset]);

  const greeting = useMemo(() => getJapaneseGreeting(), []);

  const kanaPct = Math.round((progress.masteredKana.length / ALL_BASIC_KANA.length) * 100);
  const kanjiPct = Math.round((progress.masteredKanji.length / KANJI_N5.length) * 100);
  const lessonsPct = Math.round((progress.completedLessons.length / N5_LESSONS.length) * 100);
  const storiesPct = Math.round((progress.readStories.length / TADOKU_STORIES.length) * 100);

  const getHeatColor = (count: number) => {
    if (count === 0)
      return 'bg-washi-surface dark:bg-sumi-dark-surface border-border-washi/65 dark:border-sumi-dark-border';
    if (count <= 2) return 'bg-vermilion/25 border-vermilion/30';
    if (count <= 5) return 'bg-vermilion/55 border-vermilion/50';
    if (count <= 9) return 'bg-vermilion/80 border-vermilion/80';
    return 'bg-vermilion border-vermilion';
  };

  return (
    <div className="space-y-6">
      {/* =========================================================================
          1. TOKONOMA ZEN HERO BANNER + LIVE "KANJI OF THE DAY" (今日の一字)
         ========================================================================= */}
      <div className="animate-fade-up washi-card rounded-2xl overflow-hidden relative">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 pattern-seigaiha opacity-80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-vermilion/[0.06] blur-3xl"
        />

        <div className="relative z-10 p-6 sm:p-7 grid lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-vermilion/10 text-vermilion text-xs font-mono font-semibold">
                書斎 • BÀN HỌC KYOTO
              </span>
              <button
                type="button"
                onClick={() => speakJapanese(greeting.jp, 0.9)}
                className="inline-flex items-center gap-1 text-xs font-jp text-sumi-muted dark:text-sumi-dark-muted hover:text-vermilion transition-colors"
              >
                <span>{greeting.jp}</span>
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <div>
              <h1 className="font-serif-jp text-2xl sm:text-3xl font-bold text-sumi dark:text-sumi-dark-text leading-snug">
                {greeting.vi}. Lật Flashcard & làm 1 vòng Quiz hôm nay nhé!
              </h1>
              <p className="text-xs sm:text-sm text-sumi-muted dark:text-sumi-dark-muted mt-1.5">
                <span className="font-serif-jp font-semibold text-sumi dark:text-sumi-dark-text">
                  「継続は力なり」
                </span>{' '}
                — Kiên trì lặp lại mỗi ngày bằng thẻ học & trắc nghiệm là con đường ngắn nhất để thuộc Kana và Kanji.
              </p>
            </div>

            {/* KPI Strip centered on Mastery & Streak */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi/85 dark:bg-sumi-dark-surface/90 px-4 py-2.5 flex items-center gap-2.5">
                <Flame className={`w-4 h-4 ${streak > 0 ? 'text-vermilion' : 'text-sumi-subtle'}`} />
                <div>
                  <div className="font-mono text-sm font-bold leading-none text-sumi dark:text-sumi-dark-text">
                    <RollingCounter value={streak} suffix=" ngày" />
                  </div>
                  <div className="text-[11px] text-sumi-muted dark:text-sumi-dark-muted mt-0.5">
                    Chuỗi liên tục
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi/85 dark:bg-sumi-dark-surface/90 px-4 py-2.5 flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-vermilion" />
                <div>
                  <div className="font-mono text-sm font-bold leading-none text-sumi dark:text-sumi-dark-text">
                    <RollingCounter value={progress.masteredKana.length} suffix="/92" />
                  </div>
                  <div className="text-[11px] text-sumi-muted dark:text-sumi-dark-muted mt-0.5">
                    Kana đã thuộc
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi/85 dark:bg-sumi-dark-surface/90 px-4 py-2.5 flex items-center gap-2.5">
                <Layers className="w-4 h-4 text-indigo-jp dark:text-kintsugi" />
                <div>
                  <div className="font-mono text-sm font-bold leading-none text-sumi dark:text-sumi-dark-text">
                    <RollingCounter value={progress.masteredKanji.length} suffix="/105" />
                  </div>
                  <div className="text-[11px] text-sumi-muted dark:text-sumi-dark-muted mt-0.5">
                    Kanji N5 thuộc
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi/85 dark:bg-sumi-dark-surface/90 px-4 py-2.5 flex items-center gap-2.5">
                <Repeat className="w-4 h-4 text-matcha" />
                <div>
                  <div className="font-mono text-sm font-bold leading-none text-sumi dark:text-sumi-dark-text">
                    <RollingCounter value={todayCount} suffix=" lượt" />
                  </div>
                  <div className="text-[11px] text-sumi-muted dark:text-sumi-dark-muted mt-0.5">
                    Hôm nay
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Kanji of the Day (今日の一字) -> Primary CTA jumps to Flashcard! */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-border-washi dark:border-sumi-dark-border bg-washi/95 dark:bg-sumi-dark-surface/95 p-4 flex items-center gap-4">
              <StrokePreviewSvg
                char={kanjiOfDay.char}
                size={114}
                autoPlay
                loop
                showNumbers={false}
                showGrid
                className="shrink-0"
              />

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-vermilion font-bold">
                    今日の一字 • KANJI HÔM NAY
                  </span>
                  <button
                    type="button"
                    onClick={() => setKotdOffset((n) => n + 1)}
                    title="Đổi chữ gợi ý khác"
                    className="p-1 rounded-md text-sumi-subtle hover:text-vermilion transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="font-serif-jp font-bold text-base text-sumi dark:text-sumi-dark-text truncate">
                  {kanjiOfDay.hanViet} — {kanjiOfDay.meaning}
                </div>
                <p className="text-xs text-sumi-muted dark:text-sumi-dark-muted line-clamp-2">
                  {kanjiOfDay.mnemonic}
                </p>

                <div className="flex items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenFlashcards('kanji-all')}
                    className="btn-vermilion px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <SquareStack className="w-3.5 h-3.5" />
                    Học Flashcard Kanji
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      speakJapanese(kanjiOfDay.examples[0]?.reading || kanjiOfDay.char, 0.88)
                    }
                    className="p-1.5 rounded-lg border border-border-washi dark:border-sumi-dark-border hover:border-vermilion text-sumi-muted hover:text-vermilion"
                    title="Nghe phát âm"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenWriting(kanjiOfDay.char)}
                    className="p-1.5 rounded-lg border border-border-washi dark:border-sumi-dark-border hover:border-vermilion text-sumi-muted hover:text-vermilion"
                    title="Thử viết chữ này (tính năng thêm)"
                  >
                    <PenTool className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          2. PRIMARY CORE DUO: FLASHCARD 3D STUDIO + QUIZ & FILL-IN-THE-BLANK
         ========================================================================= */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* CORE CARD 1: Flashcard Học Chữ & Kanji */}
        <div className="animate-fade-up stagger-1 lg:col-span-6 washi-card rounded-2xl p-6 flex flex-col justify-between gap-5 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 w-36 h-36 pattern-asanoha opacity-65 rounded-bl-full"
          />

          <div className="space-y-2.5 relative z-10">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-vermilion font-bold">
                <SquareStack className="w-4 h-4" />
                暗記カード • TRỌNG TÂM 1: FLASHCARD 3D
              </span>
              <HankoStamp text="暗" size="sm" />
            </div>
            <h2 className="font-serif-jp text-xl font-bold text-sumi dark:text-sumi-dark-text">
              Lật thẻ 3D học thuộc nhanh Kana & 105 Kanji N5
            </h2>
            <p className="text-sm text-sumi-muted dark:text-sumi-dark-muted">
              Chọn bộ thẻ dưới đây để lật ngay (hỗ trợ trộn thẻ, đảo chiều Việt → Nhật, tự đọc phát âm và tự lưu thẻ khó vào SRS):
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              {[
                { id: 'hiragana-15' as FlashcardDeckId, label: 'Hiragana 15 chữ đầu' },
                { id: 'hiragana-all' as FlashcardDeckId, label: 'Hiragana 46' },
                { id: 'katakana-all' as FlashcardDeckId, label: 'Katakana 46' },
                { id: 'kana-confusable' as FlashcardDeckId, label: '17 Kana dễ nhầm' },
                { id: 'kanji-time-num' as FlashcardDeckId, label: 'Kanji Số & Thời gian' },
                { id: 'kanji-all' as FlashcardDeckId, label: '105 Kanji N5' },
              ].map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => onOpenFlashcards(chip.id)}
                  className="px-3 py-1.5 rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/65 dark:bg-sumi-dark-surface hover:border-vermilion hover:text-vermilion text-xs font-semibold transition-colors"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenFlashcards('hiragana-15')}
            className="btn-vermilion m-arrow-host relative z-10 w-full py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            Bắt đầu học Flashcard ngay
            <ArrowRight className="w-4 h-4 m-arrow" />
          </button>
        </div>

        {/* CORE CARD 2: Quiz & Điền vào chỗ trống */}
        <div className="animate-fade-up stagger-2 lg:col-span-6 washi-card rounded-2xl p-6 flex flex-col justify-between gap-5 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 right-0 w-40 h-28 pattern-seigaiha opacity-60"
          />

          <div className="space-y-2.5 relative z-10">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-indigo-jp dark:text-kintsugi font-bold">
                <ListChecks className="w-4 h-4" />
                演習場 • TRỌNG TÂM 2: QUIZ & ĐIỀN KHUYẾT
              </span>
              <HankoStamp text="試" size="sm" />
            </div>
            <h2 className="font-serif-jp text-xl font-bold text-sumi dark:text-sumi-dark-text">
              Quiz Chữ Kana, Kanji & Điền vào chỗ trống N5
            </h2>
            <p className="text-sm text-sumi-muted dark:text-sumi-dark-muted">
              Phản xạ nhanh 4 kiểu chữ Nhật, chế độ Nghe đoán âm, tự gõ Romaji/Kana điền khuyết và ghép câu chuẩn trật tự SOV:
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              {[
                { mode: 'quiz' as ArenaMode, topic: 'hiragana' as QuizTopic, label: 'Quiz Hiragana' },
                { mode: 'quiz' as ArenaMode, topic: 'katakana' as QuizTopic, label: 'Quiz Katakana' },
                { mode: 'quiz' as ArenaMode, topic: 'kanji-vi' as QuizTopic, label: 'Quiz Kanji → Hán-Việt' },
                { mode: 'quiz' as ArenaMode, topic: 'kanji-pick' as QuizTopic, label: 'Nghĩa → Chọn Kanji' },
                { mode: 'cloze' as ArenaMode, topic: 'kanji-vi' as QuizTopic, label: 'Điền chỗ trống (30 câu)' },
                { mode: 'order' as ArenaMode, topic: 'kanji-vi' as QuizTopic, label: 'Ghép câu SOV' },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onOpenPractice(item.mode, item.topic)}
                  className="px-3 py-1.5 rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/65 dark:bg-sumi-dark-surface hover:border-indigo-jp hover:text-indigo-jp dark:hover:text-kintsugi text-xs font-semibold transition-colors"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenPractice('quiz', 'kanji-vi')}
            className="m-arrow-host relative z-10 w-full py-3 rounded-xl bg-indigo-jp hover:bg-indigo-jp-hover text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            Vào phòng Quiz & Điền khuyết
            <ArrowRight className="w-4 h-4 m-arrow" />
          </button>
        </div>
      </div>

      {/* =========================================================================
          3. SRS DUE STRIP + 36-WEEK PERSISTENCE GARDEN HEATMAP (継続の庭)
         ========================================================================= */}
      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        {/* Compact SRS Queue Card */}
        <div className="animate-fade-up stagger-3 lg:col-span-4 washi-card rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-vermilion font-bold inline-flex items-center gap-1.5">
                <Repeat className="w-3.5 h-3.5" />
                記憶帳 • ÔN TẬP SRS
              </span>
              <span className="text-sumi-muted">Kho {Object.keys(progress.srsCards).length} thẻ</span>
            </div>
            <div className="flex items-baseline gap-2.5 pt-1">
              <span className="font-serif-jp text-4xl font-bold text-vermilion">
                <RollingCounter value={dueCards.length} />
              </span>
              <span className="text-xs sm:text-sm text-sumi-muted dark:text-sumi-dark-muted">
                thẻ đến hạn hôm nay
              </span>
            </div>
            <p className="text-xs text-sumi-muted dark:text-sumi-dark-muted leading-relaxed">
              Ôn lại các thẻ bạn đánh dấu "Chưa nhớ" hoặc làm sai trong Quiz theo chu kỳ SM-2.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('srs')}
            className="m-arrow-host w-full py-2.5 rounded-xl border border-vermilion/45 bg-vermilion/[0.08] hover:bg-vermilion hover:text-white text-vermilion text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            Mở Sổ ôn tập SRS
            <ArrowRight className="w-3.5 h-3.5 m-arrow" />
          </button>
        </div>

        {/* Persistence Garden Heatmap */}
        <div className="animate-fade-up stagger-3 lg:col-span-8 washi-card rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-vermilion" />
              <h2 className="font-serif-jp font-bold text-sm sm:text-base text-sumi dark:text-sumi-dark-text">
                継続の庭 • Khu vườn Kiên trì (28 tuần)
              </h2>
              <span className="hidden sm:inline text-xs font-mono text-sumi-muted">
                • {totalStudyDays} ngày học
              </span>
            </div>
            <div className="flex items-center gap-1 text-[10px] font-mono text-sumi-muted">
              <span>Ít</span>
              <span className="w-3 h-3 rounded-[3px] bg-washi-surface dark:bg-sumi-dark-surface border border-border-washi dark:border-sumi-dark-border" />
              <span className="w-3 h-3 rounded-[3px] bg-vermilion/30" />
              <span className="w-3 h-3 rounded-[3px] bg-vermilion/65" />
              <span className="w-3 h-3 rounded-[3px] bg-vermilion" />
              <span>Nhiều</span>
            </div>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="grid grid-flow-col grid-rows-7 gap-[4px] w-max min-w-full justify-between">
              {heatmapDays.map((day) => (
                <div
                  key={day.date}
                  title={`${day.label}: ${day.count} hoạt động`}
                  className={`w-3.5 h-3.5 rounded-[3px] border transition-transform hover:scale-125 ${getHeatColor(
                    day.count
                  )}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          4. FOUR PILLARS REFERENCE & LESSONS (TRA CỨU & GIÁO TRÌNH)
         ========================================================================= */}
      <div className="animate-fade-up stagger-4 space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-serif-jp text-lg font-bold text-sumi dark:text-sumi-dark-text">
            Kho Tra cứu & Giáo trình Pre-N5 → JLPT N5
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              view: 'kana' as AppView,
              kanjiNum: '壱',
              watermark: 'あ',
              icon: Sparkles,
              title: 'Bảng chữ cái Kana',
              stat: `${progress.masteredKana.length}/${ALL_BASIC_KANA.length}`,
              pct: kanaPct,
              desc: 'Bảng 46+46, mẹo nhớ hình ảnh, biến âm & nhóm chữ dễ nhầm.',
            },
            {
              view: 'kanji' as AppView,
              kanjiNum: '弐',
              watermark: '漢',
              icon: Layers,
              title: '105 Kanji & Hán-Việt',
              stat: `${progress.masteredKanji.length}/${KANJI_N5.length}`,
              pct: kanjiPct,
              desc: '50 bộ thủ cốt lõi, 24 quy tắc chuyển âm On & từ ghép N5.',
            },
            {
              view: 'lessons' as AppView,
              kanjiNum: '参',
              watermark: '文',
              icon: BookOpen,
              title: 'Giáo trình N5',
              stat: `${progress.completedLessons.length}/${N5_LESSONS.length} bài`,
              pct: lessonsPct,
              desc: 'Từ vựng Pitch Accent OJAD, ngữ pháp bản chất & box hay sai.',
            },
            {
              view: 'reading' as AppView,
              kanjiNum: '肆',
              watermark: '読',
              icon: BookText,
              title: 'Đọc Tadoku & Shadowing',
              stat: `${progress.readStories.length}/${TADOKU_STORIES.length} truyện`,
              pct: storiesPct,
              desc: 'Truyện ngắn phân cấp bật/tắt Furigana + thu âm so sánh giọng.',
            },
          ].map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.view}
                type="button"
                onClick={() => onNavigate(mod.view)}
                className="washi-card washi-card-interactive m-arrow-host text-left rounded-2xl p-5 flex flex-col justify-between gap-4 overflow-hidden relative group"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute -bottom-3 -right-2 font-brush text-7xl text-sumi/[0.045] dark:text-sumi-dark-text/[0.05] group-hover:text-vermilion/[0.09] transition-colors"
                >
                  {mod.watermark}
                </span>

                <div className="space-y-2.5 relative z-10">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-vermilion/10 text-vermilion font-serif-jp text-xs font-bold">
                      {mod.kanjiNum}
                    </span>
                    <span className="font-mono text-xs font-semibold text-sumi-muted">
                      {mod.stat}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-vermilion shrink-0" />
                    <h3 className="font-serif-jp font-bold text-base text-sumi dark:text-sumi-dark-text">
                      {mod.title}
                    </h3>
                  </div>
                  <p className="text-xs leading-relaxed text-sumi-muted dark:text-sumi-dark-muted">
                    {mod.desc}
                  </p>
                </div>

                <div className="space-y-1.5 w-full relative z-10">
                  <div className="h-1.5 w-full rounded-full bg-washi-surface dark:bg-sumi-dark-surface overflow-hidden">
                    <div
                      className="h-full rounded-full bg-vermilion transition-all duration-700"
                      style={{ width: `${Math.max(5, mod.pct)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-sumi-muted">
                    <span>Tiến độ {mod.pct}%</span>
                    <ArrowRight className="w-3.5 h-3.5 text-vermilion m-arrow" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* =========================================================================
          5. EXTRA / BONUS FEATURE STRIP: HANDWRITING TABLET TAB (TÍNH NĂNG THÊM)
         ========================================================================= */}
      <div className="rounded-2xl border border-dashed border-border-washi dark:border-sumi-dark-border bg-washi-surface/40 dark:bg-sumi-dark-surface/50 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-card flex items-center justify-center text-sumi-muted">
            <PenTool className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-sumi-subtle font-semibold">
              Tính năng thêm • 書道場 • Đã luyện {totalPracticedChars}/197 chữ
            </div>
            <div className="text-sm font-semibold text-sumi dark:text-sumi-dark-text">
              Phòng tập viết cho bảng vẽ cảm ứng lực (chấm thứ tự nét KanjiVG)
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onOpenWriting('道')}
          className="m-arrow-host shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-card hover:border-vermilion text-xs font-semibold text-sumi dark:text-sumi-dark-text transition-colors"
        >
          Mở tab Tập viết
          <ArrowRight className="w-3.5 h-3.5 text-vermilion m-arrow" />
        </button>
      </div>
    </div>
  );
};
