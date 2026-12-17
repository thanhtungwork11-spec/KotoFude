import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Layers,
  ListChecks,
  PenTool,
  Play,
  Plus,
  Search,
  Sparkles,
  SquareStack,
  Volume2,
} from 'lucide-react';
import type { KanjiCategory, KanjiItem, SrsCard, UserProgress } from '../types';
import type { FlashcardDeckId } from './FlashcardStudio';
import type { QuizTopic } from './PracticeArena';
import { KANJI_CATEGORIES, KANJI_N5 } from '../data/kanji';
import { CORE_RADICALS } from '../data/radicals';
import { HANVIET_RULES } from '../data/hanviet-rules';
import { StrokePreviewSvg } from './StrokePreviewSvg';
import { HankoStamp, HanVietPulseDiagram } from './JapaneseMotifs';
import { speakJapanese } from '../utils/audio';
import { createCard } from '../utils/srs';

interface KanjiModuleProps {
  progress: UserProgress;
  onToggleMasteredKanji: (char: string) => void;
  onAddSrsCard: (card: SrsCard) => void;
  onOpenFlashcards?: (deck: FlashcardDeckId) => void;
  onOpenQuiz?: (topic: QuizTopic) => void;
  onOpenWriting: (char: string) => void;
}

type KanjiTab = 'kanji' | 'radicals' | 'hanviet';

export const KanjiModule: React.FC<KanjiModuleProps> = ({
  progress,
  onToggleMasteredKanji,
  onAddSrsCard,
  onOpenFlashcards,
  onOpenQuiz,
  onOpenWriting,
}) => {
  const [tab, setTab] = useState<KanjiTab>('kanji');
  const [selectedCategory, setSelectedCategory] = useState<'all' | KanjiCategory>('all');
  const [search, setSearch] = useState('');
  const [selectedKanji, setSelectedKanji] = useState<KanjiItem>(KANJI_N5[13]); // 日
  const [playTick, setPlayTick] = useState(0);
  const [ruleGroupFilter, setRuleGroupFilter] = useState<string>('all');

  const filteredKanji = useMemo(() => {
    const q = search.trim().toLowerCase();
    return KANJI_N5.filter((k) => {
      if (selectedCategory !== 'all' && k.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        k.char.includes(q) ||
        k.hanViet.toLowerCase().includes(q) ||
        k.meaning.toLowerCase().includes(q) ||
        k.onyomi.some((o) => o.toLowerCase().includes(q)) ||
        k.kunyomi.some((ku) => ku.toLowerCase().includes(q))
      );
    });
  }, [search, selectedCategory]);

  const filteredRules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return HANVIET_RULES.filter((r) => {
      if (ruleGroupFilter !== 'all' && r.group !== ruleGroupFilter) return false;
      if (!q) return true;
      return (
        r.vietnamese.toLowerCase().includes(q) ||
        r.japaneseOn.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        r.examples.some(
          (e) =>
            e.kanji.includes(q) ||
            e.hanViet.toLowerCase().includes(q) ||
            e.on.toLowerCase().includes(q)
        )
      );
    });
  }, [search, ruleGroupFilter]);

  const handleSelectKanji = (k: KanjiItem) => {
    setSelectedKanji(k);
    setPlayTick((t) => t + 1);
  };

  const handleAddBothSrs = (k: KanjiItem) => {
    onAddSrsCard(
      createCard({
        id: `kanji:${k.char}`,
        type: 'kanji',
        front: k.char,
        frontSub: `Kanji N5 • ${k.strokes} nét`,
        back: `${k.hanViet} — ${k.meaning}`,
        backDetail: `On: ${k.onyomi.join('・') || '—'} | Kun: ${k.kunyomi.join('・') || '—'} | VD: ${k.examples
          .map((e) => `${e.word} (${e.reading})`)
          .join(', ')}`,
        audioText: k.examples[0]?.reading || k.char,
        writeChar: k.char,
      })
    );
    onAddSrsCard(
      createCard({
        id: `kanji-write:${k.char}`,
        type: 'kanji-write',
        front: `${k.hanViet} — ${k.meaning}`,
        frontSub: `Thử viết Kanji từ trí nhớ (${k.strokes} nét)`,
        back: k.char,
        backDetail: k.mnemonic,
        audioText: k.examples[0]?.reading || k.char,
        writeChar: k.char,
      })
    );
  };

  const isMastered = progress.masteredKanji.includes(selectedKanji.char);
  const inSrs = Boolean(progress.srsCards[`kanji:${selectedKanji.char}`]);
  const linkedRule = selectedKanji.hanVietRuleId
    ? HANVIET_RULES.find((r) => r.id === selectedKanji.hanVietRuleId)
    : undefined;

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-vermilion font-semibold flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            漢字道 • Kanji Nhập môn & Lợi thế Hán-Việt
          </div>
          <h1 className="font-serif-jp text-2xl sm:text-3xl font-bold text-sumi dark:text-sumi-dark-text mt-0.5">
            105 Kanji N5, 50 Bộ thủ & 24 Quy tắc Hán-Việt
          </h1>
        </div>

        <div className="inline-flex p-1 rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/70 dark:bg-sumi-dark-surface self-start">
          {[
            { id: 'kanji' as KanjiTab, label: `105 Kanji N5 (${progress.masteredKanji.length}/105)` },
            { id: 'radicals' as KanjiTab, label: '50 Bộ thủ cốt lõi' },
            { id: 'hanviet' as KanjiTab, label: '24 Quy tắc Hán-Việt' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                tab === t.id
                  ? 'bg-washi-card dark:bg-sumi-dark-card text-vermilion font-semibold shadow-xs'
                  : 'text-sumi-muted dark:text-sumi-dark-muted hover:text-sumi'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab 1: 105 N5 Kanji Explorer */}
      {tab === 'kanji' && (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-4">
            {/* Search & Category Filter */}
            <div className="washi-card rounded-2xl p-4 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-sumi-subtle" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm theo chữ Hán, âm Hán-Việt (nhật, sơn, điện...), nghĩa Việt..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/50 dark:bg-sumi-dark-surface text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                    selectedCategory === 'all'
                      ? 'border-vermilion bg-vermilion text-white'
                      : 'border-border-washi dark:border-sumi-dark-border text-sumi-muted'
                  }`}
                >
                  Tất cả ({KANJI_N5.length})
                </button>
                {KANJI_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                      selectedCategory === cat
                        ? 'border-vermilion bg-vermilion text-white'
                        : 'border-border-washi dark:border-sumi-dark-border text-sumi-muted hover:text-sumi'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Kanji Grid */}
            <div className="washi-card rounded-2xl p-4">
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {filteredKanji.map((k) => {
                  const active = selectedKanji.char === k.char;
                  const mastered = progress.masteredKanji.includes(k.char);
                  return (
                    <button
                      key={k.char}
                      type="button"
                      onClick={() => handleSelectKanji(k)}
                      className={`relative rounded-xl border p-2.5 text-center transition-all duration-150 ${
                        active
                          ? 'border-vermilion bg-vermilion text-white shadow-sm -translate-y-0.5'
                          : mastered
                            ? 'border-matcha/45 bg-matcha/10 hover:border-vermilion hover:-translate-y-0.5'
                            : 'border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-surface hover:border-vermilion/60 hover:-translate-y-0.5'
                      }`}
                    >
                      <div className="font-serif-jp text-2xl font-bold leading-none">{k.char}</div>
                      <div
                        className={`text-[10px] font-mono font-semibold mt-1.5 truncate ${
                          active ? 'text-white/90' : 'text-vermilion'
                        }`}
                      >
                        {k.hanViet}
                      </div>
                      <div
                        className={`text-[10px] truncate ${
                          active ? 'text-white/80' : 'text-sumi-muted dark:text-sumi-dark-muted'
                        }`}
                      >
                        {k.meaning}
                      </div>
                      {mastered && !active && (
                        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-matcha" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Detailed Kanji Card */}
          <div className="lg:col-span-5 washi-card rounded-2xl p-6 space-y-5 lg:sticky lg:top-20">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-vermilion/10 text-vermilion">
                    {selectedKanji.hanViet}
                  </span>
                  <span className="text-xs font-mono text-sumi-muted">
                    {selectedKanji.strokes} nét • {selectedKanji.category}
                  </span>
                </div>
                <h2 className="font-serif-jp text-2xl font-bold mt-1.5 text-sumi dark:text-sumi-dark-text">
                  {selectedKanji.char} — {selectedKanji.meaning}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPlayTick((t) => t + 1)}
                title="Chạy lại thứ tự nét"
                className="p-2.5 rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion text-vermilion"
              >
                <Play className="w-4 h-4" />
              </button>
            </div>

            <div className="relative flex justify-center">
              <StrokePreviewSvg
                char={selectedKanji.char}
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

            {/* Readings + Radicals */}
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-washi-surface/60 dark:bg-sumi-dark-surface p-3">
                <div className="font-mono text-sumi-subtle mb-1">Âm On (Hán-Nhật)</div>
                <div className="font-jp font-bold text-sm text-vermilion">
                  {selectedKanji.onyomi.join('・') || '—'}
                </div>
              </div>
              <div className="rounded-xl bg-washi-surface/60 dark:bg-sumi-dark-surface p-3">
                <div className="font-mono text-sumi-subtle mb-1">Âm Kun (Thuần Nhật)</div>
                <div className="font-jp font-bold text-sm text-indigo-jp dark:text-sky-300">
                  {selectedKanji.kunyomi.join('・') || '—'}
                </div>
              </div>
            </div>

            {/* Mnemonic & Linked Han-Viet Rule */}
            <div className="rounded-xl border border-border-washi dark:border-sumi-dark-border p-3.5 space-y-2 text-sm">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-semibold text-indigo-jp dark:text-amber-400">
                  CẤU TẠO & CÂU CHUYỆN NHỚ
                </span>
                <span className="font-jp text-sumi-muted">
                  Bộ thủ: {selectedKanji.radicals.join(' + ')}
                </span>
              </div>
              <p className="text-sumi dark:text-sumi-dark-text leading-relaxed">
                {selectedKanji.mnemonic}
              </p>
              {linkedRule && (
                <div className="text-xs rounded-lg bg-indigo-jp/8 border border-indigo-jp/20 px-3 py-2 text-indigo-jp dark:text-sky-300">
                  <strong>Quy tắc Hán-Việt #{linkedRule.id}:</strong> {linkedRule.vietnamese} →{' '}
                  {linkedRule.japaneseOn}
                </div>
              )}
            </div>

            {/* Jukugo Examples */}
            <div className="space-y-2">
              <div className="text-xs font-mono text-sumi-muted">TỪ GHÉP THÔNG DỤNG (JUKUGO)</div>
              <div className="space-y-1.5">
                {selectedKanji.examples.map((ex) => (
                  <div
                    key={ex.word}
                    className="flex items-center justify-between rounded-xl border border-border-washi dark:border-sumi-dark-border px-3.5 py-2"
                  >
                    <div>
                      <span className="font-jp font-bold text-base mr-2">{ex.word}</span>
                      <span className="font-jp text-xs text-sumi-muted">({ex.reading})</span>
                      <span className="text-xs text-sumi-muted dark:text-sumi-dark-muted ml-2">
                        — {ex.meaning}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakJapanese(ex.reading, 0.88)}
                      className="p-1.5 rounded-lg hover:bg-washi-surface dark:hover:bg-sumi-dark-surface text-vermilion"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions: Flashcard & Quiz primary, Writing secondary */}
            <div className="grid grid-cols-2 gap-2">
              {onOpenFlashcards && (
                <button
                  type="button"
                  onClick={() => onOpenFlashcards('kanji-all')}
                  className="btn-vermilion inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl font-semibold text-xs"
                >
                  <SquareStack className="w-3.5 h-3.5" />
                  Học Flashcard Kanji
                </button>
              )}
              {onOpenQuiz && (
                <button
                  type="button"
                  onClick={() => onOpenQuiz('kanji-vi')}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-indigo-jp hover:bg-indigo-jp-hover text-white font-semibold text-xs transition-colors"
                >
                  <ListChecks className="w-3.5 h-3.5" />
                  Làm Quiz Kanji
                </button>
              )}
              <button
                type="button"
                onClick={() => onToggleMasteredKanji(selectedKanji.char)}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-semibold ${
                  isMastered
                    ? 'border-matcha bg-matcha/15 text-matcha dark:text-emerald-300'
                    : 'border-border-washi dark:border-sumi-dark-border hover:border-matcha'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {isMastered ? 'Đã thuộc' : 'Đánh dấu thuộc'}
              </button>
              <button
                type="button"
                onClick={() => handleAddBothSrs(selectedKanji)}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-semibold ${
                  inSrs
                    ? 'border-indigo-jp/40 bg-indigo-jp/10 text-indigo-jp dark:text-sky-300'
                    : 'border-border-washi dark:border-sumi-dark-border hover:border-indigo-jp'
                }`}
              >
                <Plus className="w-4 h-4" />
                {inSrs ? 'Đã thêm SRS' : 'Lưu vào SRS'}
              </button>
              <button
                type="button"
                onClick={() => onOpenWriting(selectedKanji.char)}
                className="col-span-2 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-dashed border-border-washi dark:border-sumi-dark-border hover:border-vermilion text-xs text-sumi-muted hover:text-vermilion transition-colors"
              >
                <PenTool className="w-3.5 h-3.5" />
                Tính năng thêm: Tập viết 「{selectedKanji.char}」 trên bảng vẽ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: 50 Core Radicals */}
      {tab === 'radicals' && (
        <div className="space-y-4">
          <div className="washi-card rounded-2xl p-4 text-sm text-sumi-muted dark:text-sumi-dark-muted">
            Học <strong>50 bộ thủ cốt lõi</strong> trước giúp bạn nhìn chữ Kanji như các mảnh ghép Lego có nghĩa (hội ý & hình thanh) thay vì các nét vẽ ngẫu nhiên. Bấm vào chữ Kanji ví dụ để mở ngay phần tập viết.
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {CORE_RADICALS.map((rad) => (
              <div key={rad.char} className="washi-card rounded-2xl p-4 space-y-2.5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl border border-vermilion/30 bg-vermilion/8 flex items-center justify-center font-serif-jp text-2xl font-bold text-vermilion">
                      {rad.char}
                    </div>
                    <div>
                      <div className="font-bold text-sm text-sumi dark:text-sumi-dark-text">
                        Bộ {rad.hanViet}
                        {rad.variant && (
                          <span className="ml-1.5 font-serif-jp text-vermilion">({rad.variant})</span>
                        )}
                      </div>
                      <div className="text-xs text-indigo-jp dark:text-amber-400 font-medium">
                        {rad.meaning}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-sumi-subtle">{rad.strokes} nét</span>
                </div>
                <p className="text-xs text-sumi-muted dark:text-sumi-dark-muted leading-relaxed">
                  {rad.note}
                </p>
                <div className="flex items-center justify-between pt-1 border-t border-border-washi dark:border-sumi-dark-border">
                  <span className="text-[11px] text-sumi-subtle">Vị trí: {rad.position}</span>
                  <div className="flex items-center gap-1">
                    {rad.samples.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          const found = KANJI_N5.find((k) => k.char === s);
                          if (found) {
                            setSelectedKanji(found);
                            setTab('kanji');
                          } else {
                            onOpenWriting(s);
                          }
                        }}
                        className="w-7 h-7 rounded-md border border-border-washi dark:border-sumi-dark-border hover:border-vermilion font-serif-jp text-sm font-semibold"
                        title={`Xem chữ ${s}`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: 24 Han-Viet -> On'yomi Rules */}
      {tab === 'hanviet' && (
        <div className="space-y-4 animate-fade-up">
          <HanVietPulseDiagram />
          <div className="washi-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {['all', 'Âm cuối (-ng, -n, -t, -p, -c)', 'Phụ âm đầu', 'Nguyên âm & Vần'].map(
                (grp) => (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => setRuleGroupFilter(grp)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                      ruleGroupFilter === grp
                        ? 'border-vermilion bg-vermilion text-white'
                        : 'border-border-washi dark:border-sumi-dark-border text-sumi-muted'
                    }`}
                  >
                    {grp === 'all' ? 'Tất cả 24 quy tắc' : grp}
                  </button>
                )
              )}
            </div>
            <div className="relative sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-sumi-subtle" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tra nhanh: -ng, niên, điện..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-border-washi dark:border-sumi-dark-border bg-washi-surface/50 dark:bg-sumi-dark-surface text-xs"
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {filteredRules.map((rule) => (
              <div key={rule.id} className="washi-card rounded-2xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono font-bold text-vermilion">
                      QUY TẮC #{rule.id} • {rule.group}
                    </span>
                    <h3 className="font-bold text-sm sm:text-base mt-1 text-sumi dark:text-sumi-dark-text">
                      {rule.vietnamese}{' '}
                      <span className="text-vermilion font-mono">→ {rule.japaneseOn}</span>
                    </h3>
                  </div>
                  <Sparkles className="w-4 h-4 text-vermilion shrink-0 mt-1" />
                </div>
                <p className="text-xs text-sumi-muted dark:text-sumi-dark-muted leading-relaxed">
                  {rule.summary}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  {rule.examples.map((ex) => (
                    <button
                      key={`${rule.id}-${ex.kanji}`}
                      type="button"
                      onClick={() => speakJapanese(ex.on, 0.9)}
                      className="rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/50 dark:bg-sumi-dark-surface hover:border-vermilion p-2 text-center transition-colors"
                    >
                      <div className="font-serif-jp text-xl font-bold">{ex.kanji}</div>
                      <div className="text-[11px] font-semibold text-vermilion">
                        {ex.hanViet} → {ex.on}
                      </div>
                      <div className="text-[10px] text-sumi-muted truncate">{ex.meaning}</div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
