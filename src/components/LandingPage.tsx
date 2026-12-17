import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  ListChecks,
  Moon,
  PenTool,
  RotateCcw,
  SquareStack,
  Sun,
  Volume2,
} from 'lucide-react';
import { StrokePreviewSvg } from './StrokePreviewSvg';
import { PitchAccentBadge } from './PitchAccentBadge';
import {
  HankoStamp,
  HanVietPulseDiagram,
  RollingCounter,
  SakuraAmbientLayer,
  WordHighlightStatement,
} from './JapaneseMotifs';
import { speakJapanese } from '../utils/audio';

interface LandingPageProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onStartWorkspace: () => void;
  onStartFlashcards: () => void;
  onStartQuiz: () => void;
  onTryWriting: (char?: string) => void;
}

const HERO_SPECIMENS = [
  {
    char: '道',
    jpTag: '漢字 • ĐẠO',
    strokes: 12,
    reading: 'みち',
    title: 'ĐẠO — Con đường học đạo',
    note: 'Bộ Thủ (首) dẫn bước chân trên bộ Sước (⻌): hành trình đi từng bước vững chắc.',
  },
  {
    char: '書',
    jpTag: '漢字 • THƯ',
    strokes: 10,
    reading: 'かく',
    title: 'THƯ — Thư pháp & Sách vở',
    note: 'Bàn tay cầm bút lông (聿) đặt nét mực lên mặt giấy (曰) • 書く (viết).',
  },
  {
    char: 'あ',
    jpTag: '平仮名 • A',
    strokes: 3,
    reading: 'あ',
    title: 'Hiragana "a" — Khởi nguyên Ngũ thập âm',
    note: 'Biến thể thảo thư mềm mại từ chữ 安 (An) • 3 nét chuẩn cân đối.',
  },
  {
    char: 'シ',
    jpTag: '片仮名 • SHI',
    strokes: 3,
    reading: 'し',
    title: 'Katakana "shi" — Chấm dứt lỗi ngược nét',
    note: '2 chấm xếp dọc + nét thứ 3 hất TỪ DƯỚI LÊN (đối lập hoàn toàn với ツ).',
  },
];

const CHAPTERS = [
  {
    kanjiNum: '壱',
    step: '01',
    jpTitle: '暗記カード 3D',
    title: 'Flashcard 3D học thuộc nhanh Kana & 105 Kanji N5',
    desc: '10 bộ thẻ chia sẵn theo hàng Hiragana, Katakana, 17 chữ dễ nhầm và 4 nhóm chủ đề Kanji. Lật thẻ 3D mượt mà, đảo chiều Việt → Nhật, tự phát âm và tự lưu thẻ chưa nhớ vào lịch SRS.',
  },
  {
    kanjiNum: '弐',
    step: '02',
    jpTitle: '演習・穴埋めクイズ',
    title: 'Quiz đa kiểu chữ, Nghe đoán & Điền vào chỗ trống',
    desc: 'Phản xạ nhận diện 4 kiểu font thật (Mincho, Gothic, Viết tay, Thư pháp), chế độ Nghe đoán chữ, 30 câu Điền khuyết (chọn mảnh hoặc tự gõ Romaji/Kana) và bài ghép trật tự câu SOV.',
  },
  {
    kanjiNum: '参',
    step: '03',
    jpTitle: '漢越音二十四則',
    title: '50 Bộ thủ & 24 Quy tắc chuyển âm Hán-Việt → Âm On',
    desc: 'Khai thác lợi thế lớn nhất của người Việt: phân tích chữ Hán theo bộ thủ hội ý kết hợp 24 quy luật vần Hán-Việt giúp đoán và nhớ âm On của 105 chữ Kanji N5 nhanh gấp đôi.',
  },
  {
    kanjiNum: '肆',
    step: '04',
    jpTitle: '文法・多読・書道場',
    title: 'Giáo trình N5, Tadoku & Tính năng thêm Tập viết Bảng vẽ',
    desc: '8 bài ngữ pháp bản chất kèm đường trọng âm OJAD, truyện ngắn bật/tắt Furigana + thu âm Shadowing, kèm thêm một tab Phòng tập viết chuẩn KanjiVG dành riêng cho ai có bảng vẽ cảm ứng lực.',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  theme,
  onToggleTheme,
  onStartWorkspace,
  onStartFlashcards,
  onStartQuiz,
  onTryWriting,
}) => {
  const [specimenIdx, setSpecimenIdx] = useState(0);
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [activeChapter, setActiveChapter] = useState(0);
  const [demoFurigana, setDemoFurigana] = useState(true);
  const pinnedSectionRef = useRef<HTMLElement | null>(null);

  const currentSpecimen = HERO_SPECIMENS[specimenIdx];

  // Scrubbed sticky pinned-chapters (taste-skill dealt moment: pinned-chapters)
  useEffect(() => {
    const onScroll = () => {
      const el = pinnedSectionRef.current;
      if (!el || window.innerWidth < 1024) return;
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight);
      const progressed = -rect.top;
      if (progressed < 0 || progressed > scrollable + 120) return;
      const ratio = Math.max(0, Math.min(0.999, progressed / scrollable));
      const idx = Math.floor(ratio * CHAPTERS.length);
      setActiveChapter(idx);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="min-h-screen flex flex-col washi-grain relative">
      <SakuraAmbientLayer enabled />

      {/* Top Architectural Navigation (Equal edges: max-w-7xl px-6 lg:px-12) */}
      <header className="sticky top-0 z-40 border-b border-border-washi/80 dark:border-sumi-dark-border bg-washi/90 dark:bg-sumi-dark-bg/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <HankoStamp text="言筆" size="sm" />
            <div className="leading-tight">
              <div className="flex items-baseline gap-2">
                <span className="font-serif-jp font-bold text-lg tracking-tight text-sumi dark:text-sumi-dark-text">
                  KotoFude
                </span>
                <span className="text-xs font-mono text-vermilion font-semibold">言筆</span>
              </div>
              <span className="hidden sm:block text-[11px] font-mono text-sumi-muted dark:text-sumi-dark-muted">
                Thư phòng Tiếng Nhật • Pre-N5 → JLPT N5
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-sumi-muted dark:text-sumi-dark-muted">
            <a href="#manifesto" className="m-link hover:text-sumi dark:hover:text-sumi-dark-text">
              Triết lý học
            </a>
            <a href="#chapters" className="m-link hover:text-sumi dark:hover:text-sumi-dark-text">
              Tứ trụ lộ trình
            </a>
            <a href="#hanviet-system" className="m-link hover:text-sumi dark:hover:text-sumi-dark-text">
              Mạch âm Hán-Việt
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Đổi giao diện Giấy Washi Sáng / Mực Sumi Tối"
              className="p-2.5 rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-card/80 dark:bg-sumi-dark-card text-sumi-muted hover:text-vermilion transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-kintsugi" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onStartWorkspace}
              className="btn-vermilion m-arrow-host inline-flex items-center gap-2 px-4.5 py-2.5 rounded-xl text-sm font-semibold"
            >
              Vào Thư phòng
              <ArrowRight className="w-4 h-4 m-arrow" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 relative z-10">
        {/* =====================================================================
            SCREEN 1: FULL-SCREEN KYOTO EDITORIAL HERO (100svh, Word-Mask Entrance)
           ===================================================================== */}
        <section className="relative min-h-[calc(100svh-4rem)] flex flex-col justify-between overflow-hidden border-b border-border-washi dark:border-sumi-dark-border">
          {/* Dealt quiet painterly ink-mesh background (taste-skill: gradient-mesh) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <div className="animate-ink-mesh absolute -top-24 -right-24 w-[520px] h-[520px] rounded-full bg-vermilion/[0.065] dark:bg-vermilion/[0.09] blur-3xl" />
            <div className="animate-ink-mesh absolute top-1/3 -left-28 w-[440px] h-[440px] rounded-full bg-indigo-jp/[0.055] dark:bg-kintsugi/[0.06] blur-3xl" />
            <div className="absolute inset-x-0 bottom-0 h-28 pattern-seigaiha opacity-75" />
          </div>

          {/* Vertical Tategaki Japanese Edge Callout (Desktop right margin) */}
          <div
            aria-hidden="true"
            className="hidden xl:flex flex-col items-center gap-3 absolute right-5 top-12 select-none opacity-55"
          >
            <span className="tategaki text-xs text-sumi-muted dark:text-sumi-dark-muted">
              言と筆で学ぶ日本語・基礎から五級まで
            </span>
            <span className="w-px h-14 bg-vermilion/50" />
          </div>

          <div className="max-w-7xl w-full mx-auto px-6 lg:px-12 pt-10 pb-8 lg:pt-14 lg:pb-10 my-auto">
            <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left Column: Word-Mask Editorial Headline + Plain Copy + Dual CTAs */}
              <div className="lg:col-span-7 space-y-6">
                <div className="animate-fade-up inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-border-washi dark:border-sumi-dark-border bg-washi-card/90 dark:bg-sumi-dark-card/90 text-xs font-medium text-sumi-muted dark:text-sumi-dark-muted">
                  <span className="w-2 h-2 rounded-full bg-vermilion" />
                  <span className="font-mono uppercase tracking-wider text-vermilion font-semibold">
                    Flashcard 3D • Quiz • SRS
                  </span>
                  <span>• Học Local-first • Có thêm tab Tập viết Bảng vẽ</span>
                </div>

                {/* Line-by-line Masked Hero H1 (taste-skill motion.md rule 1) */}
                <h1 className="font-serif-jp text-4xl sm:text-5xl lg:text-[3.6rem] font-bold tracking-tight leading-[1.13] text-sumi dark:text-sumi-dark-text">
                  <span className="mask-line">
                    <span style={{ animationDelay: '40ms' }}>Thuộc Kana & Kanji</span>
                  </span>
                  <span className="mask-line">
                    <span style={{ animationDelay: '130ms' }}>
                      bằng <em className="not-italic text-vermilion">Flashcard & Quiz</em>
                    </span>
                  </span>
                  <span className="mask-line">
                    <span style={{ animationDelay: '220ms' }}>nhẹ nhàng mỗi ngày.</span>
                  </span>
                </h1>

                <p className="animate-fade-up stagger-2 text-base sm:text-lg leading-relaxed text-sumi-muted dark:text-sumi-dark-muted max-w-xl">
                  Không gian tự học Pre-N5 đến JLPT N5 cho người Việt: <strong>Flashcard 3D</strong> học 92 chữ Kana
                  và 105 Kanji Hán-Việt, <strong>Quiz đa font & Điền vào chỗ trống</strong> gõ thẳng Romaji,
                  lịch ôn tập SM-2 tự động và kèm sẵn một tab tập viết cho bảng vẽ khi bạn cần luyện tay.
                </p>

                <div className="animate-fade-up stagger-3 flex flex-wrap items-center gap-3.5 pt-1">
                  <button
                    type="button"
                    onClick={onStartFlashcards}
                    className="btn-vermilion m-arrow-host inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl font-semibold text-base"
                  >
                    <SquareStack className="w-4 h-4" />
                    Học Flashcard ngay
                    <ArrowRight className="w-4 h-4 m-arrow" />
                  </button>
                  <button
                    type="button"
                    onClick={onStartQuiz}
                    className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-card hover:border-vermilion/60 text-sumi dark:text-sumi-dark-text font-medium text-base transition-all hover:-translate-y-0.5"
                  >
                    <ListChecks className="w-4 h-4 text-vermilion" />
                    Thử Quiz & Điền khuyết
                  </button>
                </div>
              </div>

              {/* Right Column: Live Interactive 3D Flippable Hero Flashcard */}
              <div className="lg:col-span-5 animate-fade-up stagger-2 space-y-3">
                <div className="perspective-1000">
                  <div
                    onClick={() => {
                      setHeroFlipped((f) => {
                        if (!f) speakJapanese(currentSpecimen.reading, 0.88);
                        return !f;
                      });
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === ' ' || e.key === 'Enter') {
                        e.preventDefault();
                        setHeroFlipped((f) => !f);
                      }
                    }}
                    className={`flashcard-inner cursor-pointer min-h-[340px] ${
                      heroFlipped ? 'is-flipped' : ''
                    }`}
                  >
                    {/* Front: Crisp Washi Flashcard */}
                    <div className="flashcard-face absolute inset-0 rounded-2xl border border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-card p-6 shadow-[0_20px_50px_-18px_rgba(24,23,21,0.16)] flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-mono uppercase tracking-widest text-vermilion font-semibold">
                          暗記カード • {currentSpecimen.jpTag}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            speakJapanese(currentSpecimen.reading, 0.85);
                          }}
                          className="p-2 rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion text-sumi-muted hover:text-vermilion"
                          title="Nghe phát âm mẫu"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="text-center my-auto py-3 space-y-2">
                        <div className="font-serif-jp text-8xl sm:text-9xl font-bold text-sumi dark:text-sumi-dark-text leading-none">
                          {currentSpecimen.char}
                        </div>
                        <div className="text-xs font-mono text-sumi-muted dark:text-sumi-dark-muted">
                          {currentSpecimen.strokes} nét chuẩn KanjiVG
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs font-mono text-sumi-subtle pt-2 border-t border-border-washi/60 dark:border-sumi-dark-border">
                        <span>Bấm thẻ để lật xem Hán-Việt & Mẹo nhớ</span>
                        <RotateCcw className="w-3.5 h-3.5 text-vermilion" />
                      </div>
                    </div>

                    {/* Back: Meaning + Mnemonic + Live Wet-Ink Stroke Preview */}
                    <div className="flashcard-face flashcard-back absolute inset-0 rounded-2xl border border-vermilion/40 bg-washi-card dark:bg-sumi-dark-card p-6 shadow-[0_20px_50px_-18px_rgba(24,23,21,0.16)] flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-mono text-vermilion font-bold">
                            MẶT SAU THẺ FLASHCARD
                          </div>
                          <div className="font-serif-jp font-bold text-lg text-sumi dark:text-sumi-dark-text mt-0.5">
                            {currentSpecimen.title}
                          </div>
                        </div>
                        <HankoStamp text="覚" size="sm" />
                      </div>

                      <div className="flex items-center gap-4 my-auto py-2">
                        <StrokePreviewSvg
                          char={currentSpecimen.char}
                          size={122}
                          autoPlay={heroFlipped}
                          showNumbers
                          showGrid
                          className="shrink-0"
                        />
                        <p className="text-xs sm:text-sm leading-relaxed text-sumi-muted dark:text-sumi-dark-muted">
                          {currentSpecimen.note}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-xs font-mono text-sumi-subtle pt-2 border-t border-border-washi/60 dark:border-sumi-dark-border">
                        <span>Cách đọc: {currentSpecimen.reading}</span>
                        <span className="text-vermilion font-semibold">Bấm để lật lại ↻</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4-Card Specimen Selector */}
                <div className="grid grid-cols-4 gap-2">
                  {HERO_SPECIMENS.map((item, idx) => {
                    const active = idx === specimenIdx;
                    return (
                      <button
                        key={item.char}
                        type="button"
                        onClick={() => {
                          setSpecimenIdx(idx);
                          setHeroFlipped(false);
                        }}
                        className={`py-2 rounded-xl border transition-all flex flex-col items-center ${
                          active
                            ? 'border-vermilion bg-vermilion text-white shadow-xs'
                            : 'border-border-washi dark:border-sumi-dark-border bg-washi-card/85 dark:bg-sumi-dark-card hover:border-vermilion/50 text-sumi dark:text-sumi-dark-text'
                        }`}
                      >
                        <span className="font-serif-jp text-xl font-bold leading-none">
                          {item.char}
                        </span>
                        <span
                          className={`text-[9px] font-mono mt-1 ${
                            active ? 'text-white/85' : 'text-sumi-subtle'
                          }`}
                        >
                          {item.jpTag.split('•')[1]?.trim() || `${item.strokes} nét`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Docked Hero Proof Strip with Rolling Odometer Counters (taste-skill: counter-rolls) */}
          <div className="border-t border-border-washi/80 dark:border-sumi-dark-border bg-washi-surface/55 dark:bg-sumi-dark-surface/60">
            <div className="max-w-7xl mx-auto px-6 lg:px-12 py-4 grid grid-cols-2 sm:grid-cols-4 gap-6">
              {[
                { val: 197, suffix: ' chữ', label: 'Tọa độ nét chuẩn KanjiVG (Offline)' },
                { val: 105, suffix: ' chữ', label: 'Kanji JLPT N5 kèm câu chuyện hội ý' },
                { val: 24, suffix: ' quy tắc', label: 'Chuyển âm Hán-Việt sang âm On' },
                { val: 100, suffix: '%', label: 'Lưu cục bộ • Quyền riêng tư tuyệt đối' },
              ].map((stat) => (
                <div key={stat.label} className="flex items-baseline gap-2.5">
                  <RollingCounter
                    value={stat.val}
                    suffix={stat.suffix}
                    className="font-serif-jp text-2xl sm:text-3xl font-bold text-sumi dark:text-sumi-dark-text"
                  />
                  <span className="text-xs text-sumi-muted dark:text-sumi-dark-muted leading-snug">
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =====================================================================
            SCREEN 2: SCROLL-SCRUBBED EDITORIAL MANIFESTO (word-highlight moment)
           ===================================================================== */}
        <section
          id="manifesto"
          className="py-24 lg:py-32 border-b border-border-washi dark:border-sumi-dark-border bg-washi-surface/45 dark:bg-sumi-dark-surface/40"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-6">
            <div className="flex items-center gap-3 text-xs font-mono uppercase tracking-widest text-vermilion font-semibold">
              <span>精神 • TRIẾT LÝ SƯ PHẠM</span>
              <span className="h-px w-12 bg-vermilion/40" />
            </div>

            <WordHighlightStatement
              jpVertical="言と筆・一画ずつ美しく"
              segments={[
                { text: 'Người mới học tiếng Nhật không sợ khó — họ chỉ dễ nản khi phải học vẹt.' },
                { text: 'Khi bàn tay trực tiếp cảm nhận từng nét bút lông,', accent: true },
                { text: 'tai nghe rõ độ rơi của trọng âm, và trí óc kết nối' },
                { text: 'vốn từ Hán-Việt sẵn có của người Việt,', accent: true },
                { text: 'chữ Nhật trở nên gần gũi và sáng rõ ngay từ ngày đầu tiên.' },
              ]}
            />
          </div>
        </section>

        {/* =====================================================================
            SCREEN 3: STICKY PINNED CHAPTERS (taste-skill moment: pinned-chapters)
           ===================================================================== */}
        <section
          id="chapters"
          ref={pinnedSectionRef}
          className="relative lg:min-h-[195vh] border-b border-border-washi dark:border-sumi-dark-border"
        >
          <div className="lg:sticky lg:top-16 max-w-7xl mx-auto px-6 lg:px-12 py-16 lg:py-20">
            <div className="grid lg:grid-cols-12 gap-10 items-center">
              {/* Left: 4 Japanese Numbered Chapters (壱・弐・参・肆) */}
              <div className="lg:col-span-5 space-y-6">
                <div>
                  <div className="text-xs font-mono uppercase tracking-widest text-indigo-jp dark:text-kintsugi font-semibold">
                    四柱 • TỨ TRỤ LỘ TRÌNH PRE-N5 → N5
                  </div>
                  <h2 className="font-serif-jp text-3xl sm:text-4xl font-bold text-sumi dark:text-sumi-dark-text mt-2">
                    Bốn chặng kết nối liền mạch trong một thư phòng
                  </h2>
                </div>

                <div className="space-y-2.5">
                  {CHAPTERS.map((ch, idx) => {
                    const isActive = idx === activeChapter;
                    return (
                      <button
                        key={ch.step}
                        type="button"
                        onClick={() => setActiveChapter(idx)}
                        className={`w-full text-left rounded-2xl border p-4 transition-all ${
                          isActive
                            ? 'border-vermilion bg-washi-card dark:bg-sumi-dark-card shadow-md'
                            : 'border-border-washi/70 dark:border-sumi-dark-border bg-transparent opacity-70 hover:opacity-100'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`w-7 h-7 rounded-lg flex items-center justify-center font-serif-jp text-sm font-bold ${
                                isActive
                                  ? 'bg-vermilion text-white'
                                  : 'bg-washi-surface dark:bg-sumi-dark-surface text-sumi-muted'
                              }`}
                            >
                              {ch.kanjiNum}
                            </span>
                            <span className="font-mono text-xs text-vermilion font-semibold">
                              {ch.jpTitle}
                            </span>
                          </div>
                          <span className="font-mono text-xs text-sumi-subtle">0{idx + 1}/04</span>
                        </div>
                        <h3 className="font-serif-jp font-bold text-base text-sumi dark:text-sumi-dark-text mt-2">
                          {ch.title}
                        </h3>
                        {isActive && (
                          <p className="text-xs sm:text-sm leading-relaxed text-sumi-muted dark:text-sumi-dark-muted mt-1.5 animate-fade-up">
                            {ch.desc}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: Live Changing Specimen Stage per Active Chapter */}
              <div className="lg:col-span-7">
                {activeChapter === 0 && (
                  <div className="washi-card rounded-2xl p-6 sm:p-8 space-y-6 animate-fade-up">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-mono text-vermilion font-semibold">
                          CHẶNG 壱 • ĐA KIỂU CHỮ & TRỊ CHỮ DỄ NHẦM
                        </span>
                        <h3 className="font-serif-jp text-xl font-bold mt-1">
                          Một chữ Kana — Bốn diện mạo ngoài đời thực
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakJapanese('あ', 0.9)}
                        className="p-2.5 rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion text-vermilion"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[
                        { name: 'Gothic (Biển báo)', cls: 'font-jp', ch: 'あ' },
                        { name: 'Mincho (Báo chí)', cls: 'font-serif-jp', ch: 'あ' },
                        { name: 'Klee One (Viết tay)', cls: 'font-kyokasho', ch: 'あ' },
                        { name: 'Yuji Syuku (Bút lông)', cls: 'font-brush', ch: 'あ' },
                      ].map((f) => (
                        <div
                          key={f.name}
                          className="rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/55 dark:bg-sumi-dark-surface p-4 text-center space-y-2"
                        >
                          <div className={`${f.cls} text-5xl text-sumi dark:text-sumi-dark-text`}>
                            {f.ch}
                          </div>
                          <div className="text-[11px] font-mono text-sumi-muted dark:text-sumi-dark-muted">
                            {f.name}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-xl border border-vermilion/25 bg-vermilion/[0.06] p-4 grid sm:grid-cols-2 gap-4">
                      <div>
                        <div className="font-mono text-xs font-bold text-vermilion">
                          シ (SHI) — Hất từ dưới lên ↗
                        </div>
                        <p className="text-xs text-sumi-muted dark:text-sumi-dark-muted mt-1">
                          2 chấm xếp dọc bên trái, nét dài đưa từ dưới hất lên trên giống chữ し.
                        </p>
                      </div>
                      <div>
                        <div className="font-mono text-xs font-bold text-indigo-jp dark:text-kintsugi">
                          ツ (TSU) — Kéo từ trên xuống ↙
                        </div>
                        <p className="text-xs text-sumi-muted dark:text-sumi-dark-muted mt-1">
                          2 chấm xếp ngang trên đỉnh, nét dài kéo từ trên xuống giống chữ つ.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {activeChapter === 1 && (
                  <div className="washi-card rounded-2xl p-6 sm:p-8 space-y-5 animate-fade-up">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-mono text-vermilion font-semibold">
                          CHẶNG 弐 • PHÒNG THƯ PHÁP BẢNG VẼ (POINTER EVENTS)
                        </span>
                        <h3 className="font-serif-jp text-xl font-bold mt-1">
                          Bút lông thanh đậm theo lực tay & Chấm nét tức thì
                        </h3>
                      </div>
                      <HankoStamp text="合格" size="sm" />
                    </div>

                    <div className="grid sm:grid-cols-2 gap-5 items-center">
                      <div className="flex justify-center">
                        <StrokePreviewSvg char="山" size={200} autoPlay loop showNumbers showGrid />
                      </div>
                      <ul className="space-y-3 text-sm text-sumi dark:text-sumi-dark-text">
                        {[
                          'Đọc lực nhấn bút (0–100%) & lấy mẫu mượt getCoalescedEvents().',
                          'Chế độ chống tỳ tay (chỉ nhận ngòi bút) & đảo bố cục tay trái/phải.',
                          '3 chế độ: Đồ nét chấm tự động • Viết từ trí nhớ • Vở 6 ô vuông.',
                          'Đóng dấu triện son 極 / 優 lên góc giấy ngay khi hoàn thành chữ.',
                        ].map((item) => (
                          <li key={item} className="flex items-start gap-2.5">
                            <CheckCircle2 className="w-4 h-4 text-matcha shrink-0 mt-0.5" />
                            <span className="text-xs sm:text-sm leading-relaxed">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => onTryWriting('山')}
                      className="btn-vermilion m-arrow-host w-full py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2"
                    >
                      <PenTool className="w-4 h-4" />
                      Mở ngay chữ 「山」 trên bảng vẽ
                      <ArrowRight className="w-4 h-4 m-arrow" />
                    </button>
                  </div>
                )}

                {activeChapter === 2 && (
                  <div className="animate-fade-up">
                    <HanVietPulseDiagram />
                  </div>
                )}

                {activeChapter === 3 && (
                  <div className="washi-card rounded-2xl p-6 sm:p-8 space-y-5 animate-fade-up">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div>
                        <span className="text-xs font-mono text-vermilion font-semibold">
                          CHẶNG 肆 • TRỌNG ÂM OJAD & ĐỌC TADOKU BẬT/TẮT FURIGANA
                        </span>
                        <h3 className="font-serif-jp text-xl font-bold mt-1">
                          Nhìn thấy giai điệu câu & Đọc truyện thật ngay từ N5
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDemoFurigana((f) => !f)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-vermilion/40 bg-vermilion/10 text-vermilion text-xs font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Furigana: {demoFurigana ? 'ĐANG BẬT' : 'ĐANG TẮT'}
                      </button>
                    </div>

                    <div className="rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/60 dark:bg-sumi-dark-surface p-4 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-6">
                        <PitchAccentBadge
                          morae={['せ', 'ん', 'せ', 'い']}
                          pitch={[0, 1, 1, 0]}
                          label="先生 — Nakadaka (Giữa cao)"
                        />
                        <PitchAccentBadge
                          morae={['に', 'ほ', 'ん', 'ご']}
                          pitch={[0, 1, 1, 1]}
                          label="日本語 — Heiban (Phẳng)"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => speakJapanese('せんせいはにほんごがじょうずです', 0.9)}
                        className="px-3 py-2 rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-card hover:border-vermilion text-xs font-medium inline-flex items-center gap-1.5"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-vermilion" />
                        Nghe mẫu
                      </button>
                    </div>

                    <div className="rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-surface p-5 space-y-2">
                      <p className="font-serif-jp text-2xl leading-[2.1]">
                        {demoFurigana ? (
                          <>
                            <ruby>駅前<rt>えきまえ</rt></ruby>に <ruby>大<rt>おお</rt></ruby>きい{' '}
                            <ruby>木<rt>き</rt></ruby>が あります。<ruby>白<rt>しろ</rt></ruby>い ねこが います。
                          </>
                        ) : (
                          <>駅前に 大きい 木が あります。白い ねこが います。</>
                        )}
                      </p>
                      <p className="text-xs text-sumi-muted dark:text-sumi-dark-muted">
                        Trước nhà ga có một cái cây lớn. Có một chú mèo trắng ở đó.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            SCREEN 4: STANDALONE PULSING HAN-VIET SYSTEM SHOWCASE
           ===================================================================== */}
        <section id="hanviet-system" className="py-20 max-w-7xl mx-auto px-6 lg:px-12">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="text-xs font-mono uppercase tracking-widest text-vermilion font-semibold">
                漢越の力 • LỢI THẾ ĐẶC QUYỀN CỦA NGƯỜI VIỆT
              </div>
              <h2 className="font-serif-jp text-3xl font-bold text-sumi dark:text-sumi-dark-text leading-tight">
                Đừng học Kanji như người phương Tây — bạn đã có sẵn 60% gốc từ Hán-Việt.
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-sumi-muted dark:text-sumi-dark-muted">
                Trong KotoFude, mỗi chữ Kanji đều gắn chặt với <strong>âm Hán-Việt</strong>,{' '}
                <strong>bộ thủ cấu tạo</strong> và <strong>24 quy tắc chuyển vần sang âm On</strong>.
                Bấm vào bất kỳ nút nào trên sơ đồ bên cạnh để nghe âm tương ứng ngay lập tức.
              </p>
            </div>
            <div className="lg:col-span-7">
              <HanVietPulseDiagram />
            </div>
          </div>
        </section>
      </main>

      {/* =====================================================================
          SCREEN 5: DARK SUMI-E INK CLOSING BAND + UNIFIED FOOTER (backgrounds.md)
         ===================================================================== */}
      <footer className="relative overflow-hidden bg-[#151412] text-[#F3EEE4] border-t border-[#2E2A24]">
        {/* Corner warm vermilion & kintsugi radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -right-20 w-[460px] h-[460px] rounded-full bg-vermilion/14 blur-3xl"
        />
        {/* Oversized calligraphic background kanji watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute right-8 top-6 font-brush text-[11rem] leading-none text-white/[0.035]"
        >
          言筆
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-12 py-20 space-y-14">
          <div className="max-w-2xl space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#E69A8D]">
              <span>一歩ずつ • MỖI NGÀY MỘT NÉT BÚT</span>
            </div>
            <h2 className="font-serif-jp text-3xl sm:text-4xl font-bold leading-tight text-[#FAF6EE]">
              Bước vào thư phòng học tập của riêng bạn.
            </h2>
            <p className="text-sm sm:text-base text-[#ABA396] leading-relaxed">
              Từ lần mở tiếp theo, KotoFude tự động mở thẳng Bàn học (Dashboard, Heatmap & SRS hôm nay) để bạn cầm bút luyện ngay không mất một giây chờ đợi.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onStartFlashcards}
                className="btn-vermilion m-arrow-host inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl font-semibold text-base"
              >
                Bắt đầu học Flashcard & Quiz
                <ArrowRight className="w-4 h-4 m-arrow" />
              </button>
              <button
                type="button"
                onClick={() => onTryWriting('道')}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-[#38332C] bg-[#1E1C19] hover:border-vermilion/60 text-[#F3EEE4] text-sm font-medium transition-colors"
              >
                <PenTool className="w-4 h-4 text-vermilion" />
                Tính năng thêm: Tập viết Bảng vẽ
              </button>
            </div>
          </div>

          <div className="pt-8 border-t border-[#2A2621] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#8E8679]">
            <div className="flex items-center gap-3">
              <span className="px-2 py-0.5 rounded border border-vermilion/60 text-vermilion font-serif-jp font-bold">
                言筆
              </span>
              <span>KotoFude — Không gian học tiếng Nhật Pre-N5 → JLPT N5</span>
            </div>
            <div>
              Dữ liệu nét chữ: KanjiVG (CC BY-SA 3.0) • Lưu trữ Local-first an toàn trên trình duyệt.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
