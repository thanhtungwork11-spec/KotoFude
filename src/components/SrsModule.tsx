import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  PenTool,
  Plus,
  Repeat,
  Trash2,
  Volume2,
  Sparkles,
} from 'lucide-react';
import type { SrsCard, SrsCardType, UserProgress } from '../types';
import {
  createCard,
  getDueCards,
  previewNextInterval,
  reviewSrsCard,
} from '../utils/srs';
import { speakJapanese } from '../utils/audio';
import { StrokePreviewSvg, hasStrokeData } from './StrokePreviewSvg';
import { HankoStamp } from './JapaneseMotifs';
import { HIRAGANA_BASIC, KATAKANA_BASIC } from '../data/kana';
import { KANJI_N5 } from '../data/kanji';
import { N5_LESSONS } from '../data/lessons';

interface SrsModuleProps {
  progress: UserProgress;
  onUpdateSrsCard: (card: SrsCard) => void;
  onBulkAddSrsCards: (cards: SrsCard[]) => void;
  onDeleteSrsCard: (id: string) => void;
  onOpenWriting: (char: string) => void;
}

const TYPE_LABELS: Record<SrsCardType, string> = {
  kana: 'Kana',
  kanji: 'Kanji (Đọc/Nghĩa)',
  'kanji-write': 'Kanji (Tập viết)',
  vocab: 'Từ vựng N5',
  grammar: 'Ngữ pháp N5',
};

export const SrsModule: React.FC<SrsModuleProps> = ({
  progress,
  onUpdateSrsCard,
  onBulkAddSrsCards,
  onDeleteSrsCard,
  onOpenWriting,
}) => {
  const [viewTab, setViewTab] = useState<'review' | 'deck'>('review');
  const [filterType, setFilterType] = useState<'all' | SrsCardType>('all');
  const [revealed, setRevealed] = useState(false);
  const [reviewedInSession, setReviewedInSession] = useState(0);

  const dueCards = useMemo(() => {
    const allDue = getDueCards(progress.srsCards);
    if (filterType === 'all') return allDue;
    return allDue.filter((c) => c.type === filterType);
  }, [progress.srsCards, filterType]);

  const currentCard = dueCards[0] ?? null;

  const handleRate = useCallback(
    (rating: 0 | 1 | 2 | 3) => {
      if (!currentCard) return;
      const updated = reviewSrsCard(currentCard, rating);
      onUpdateSrsCard(updated);
      setRevealed(false);
      setReviewedInSession((n) => n + 1);
    },
    [currentCard, onUpdateSrsCard]
  );

  // Keyboard shortcuts for Anki-fast reviewing
  useEffect(() => {
    if (viewTab !== 'review' || !currentCard) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key === ' ' && !revealed) {
        e.preventDefault();
        setRevealed(true);
        if (currentCard.audioText) speakJapanese(currentCard.audioText, 0.9);
      } else if (revealed) {
        if (e.key === '1') handleRate(0);
        else if (e.key === '2') handleRate(1);
        else if (e.key === '3') handleRate(2);
        else if (e.key === '4') handleRate(3);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentCard, handleRate, revealed, viewTab]);

  const handleAddPack = (pack: 'hiragana-10' | 'katakana-confusable' | 'kanji-time' | 'lesson-1') => {
    let cards: SrsCard[] = [];
    if (pack === 'hiragana-10') {
      cards = HIRAGANA_BASIC.slice(0, 10).map((k) =>
        createCard({
          id: `kana:${k.char}`,
          type: 'kana',
          front: k.char,
          frontSub: 'Hiragana',
          back: k.romaji,
          backDetail: `${k.visualCue}. ${k.mnemonic}`,
          audioText: k.char,
          writeChar: k.char,
        })
      );
    } else if (pack === 'katakana-confusable') {
      const targets = ['シ', 'ツ', 'ソ', 'ン', 'ク', 'ケ', 'タ', 'ワ', 'ウ'];
      cards = KATAKANA_BASIC.filter((k) => targets.includes(k.char)).map((k) =>
        createCard({
          id: `kana:${k.char}`,
          type: 'kana',
          front: k.char,
          frontSub: 'Katakana dễ nhầm',
          back: k.romaji,
          backDetail: k.confusableTip || k.mnemonic,
          audioText: k.char,
          writeChar: k.char,
        })
      );
    } else if (pack === 'kanji-time') {
      cards = KANJI_N5.filter((k) => k.category === 'Thời gian & Lịch').map((k) =>
        createCard({
          id: `kanji:${k.char}`,
          type: 'kanji',
          front: k.char,
          frontSub: `Kanji Thời gian • ${k.strokes} nét`,
          back: `${k.hanViet} — ${k.meaning}`,
          backDetail: `On: ${k.onyomi.join('・') || '—'} | Kun: ${k.kunyomi.join('・') || '—'}`,
          audioText: k.examples[0]?.reading || k.char,
          writeChar: k.char,
        })
      );
    } else if (pack === 'lesson-1') {
      const l1 = N5_LESSONS[0];
      cards = l1.vocab.map((v) =>
        createCard({
          id: `vocab:${v.id}`,
          type: 'vocab',
          front: v.word,
          frontSub: v.hanViet ? `${v.hanViet} • Bài 1` : 'Bài 1',
          back: `${v.reading} — ${v.meaning}`,
          backDetail: `${v.sentenceJp} (${v.sentenceVi})`,
          audioText: v.reading,
        })
      );
    }
    onBulkAddSrsCards(cards);
  };

  const allCards = Object.values(progress.srsCards);

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-vermilion font-semibold flex items-center gap-1.5">
            <Repeat className="w-3.5 h-3.5" />
            記憶帳 • Ôn tập ngắt quãng thông minh (SM-2)
          </div>
          <h1 className="font-serif-jp text-2xl sm:text-3xl font-bold text-sumi dark:text-sumi-dark-text mt-0.5">
            Sổ thẻ SRS hôm nay ({dueCards.length} thẻ đến hạn)
          </h1>
        </div>

        <div className="inline-flex p-1 rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/70 dark:bg-sumi-dark-surface self-start">
          <button
            type="button"
            onClick={() => setViewTab('review')}
            className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium ${
              viewTab === 'review'
                ? 'bg-washi-card dark:bg-sumi-dark-card text-vermilion font-semibold shadow-xs'
                : 'text-sumi-muted dark:text-sumi-dark-muted hover:text-sumi dark:hover:text-sumi-dark-text'
            }`}
          >
            Phiên ôn tập ({dueCards.length})
          </button>
          <button
            type="button"
            onClick={() => setViewTab('deck')}
            className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium ${
              viewTab === 'deck'
                ? 'bg-washi-card dark:bg-sumi-dark-card text-vermilion font-semibold shadow-xs'
                : 'text-sumi-muted dark:text-sumi-dark-muted hover:text-sumi dark:hover:text-sumi-dark-text'
            }`}
          >
            Kho thẻ ({allCards.length})
          </button>
        </div>
      </div>

      {/* Review Mode */}
      {viewTab === 'review' && (
        <div className="space-y-4">
          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'kana', 'kanji', 'kanji-write', 'vocab', 'grammar'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setFilterType(t);
                  setRevealed(false);
                }}
                className={`px-3 py-1 rounded-lg border text-xs font-medium transition-colors ${
                  filterType === t
                    ? 'border-vermilion bg-vermilion text-white'
                    : 'border-border-washi dark:border-sumi-dark-border text-sumi-muted'
                }`}
              >
                {t === 'all' ? 'Tất cả loại thẻ' : TYPE_LABELS[t]}
              </button>
            ))}
          </div>

          {currentCard ? (
            <div
              key={currentCard.id}
              className="animate-fade-up relative max-w-2xl mx-auto washi-card rounded-2xl p-6 sm:p-8 space-y-6 overflow-hidden"
            >
              {/* Traditional Corner Calligraphy Marks */}
              <span className="pointer-events-none absolute top-3 left-3 w-3 h-3 border-t-2 border-l-2 border-vermilion/35" />
              <span className="pointer-events-none absolute top-3 right-3 w-3 h-3 border-t-2 border-r-2 border-vermilion/35" />
              <span className="pointer-events-none absolute bottom-3 left-3 w-3 h-3 border-b-2 border-l-2 border-vermilion/35" />
              <span className="pointer-events-none absolute bottom-3 right-3 w-3 h-3 border-b-2 border-r-2 border-vermilion/35" />
              <div className="flex items-center justify-between text-xs font-mono text-sumi-muted">
                <span className="px-2.5 py-1 rounded-md bg-vermilion/10 text-vermilion font-semibold">
                  {TYPE_LABELS[currentCard.type]}
                </span>
                <span>
                  Còn lại: {dueCards.length} • Đã ôn phiên này: {reviewedInSession}
                </span>
              </div>

              {/* Card Front */}
              <div className="text-center py-6 space-y-2">
                {currentCard.frontSub && (
                  <div className="text-xs font-mono text-sumi-muted dark:text-sumi-dark-muted">
                    {currentCard.frontSub}
                  </div>
                )}
                <div
                  className={`font-serif-jp font-bold text-sumi dark:text-sumi-dark-text ${
                    currentCard.front.length <= 2
                      ? 'text-7xl sm:text-8xl'
                      : currentCard.front.length <= 8
                        ? 'text-4xl sm:text-5xl'
                        : 'text-2xl sm:text-3xl'
                  }`}
                >
                  {currentCard.front}
                </div>

                {currentCard.type === 'kanji-write' && currentCard.writeChar && !revealed && (
                  <div className="pt-3">
                    <button
                      type="button"
                      onClick={() => onOpenWriting(currentCard.writeChar!)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-vermilion/40 bg-vermilion/8 text-vermilion text-xs font-semibold hover:bg-vermilion/15"
                    >
                      <PenTool className="w-3.5 h-3.5" />
                      Mở bảng vẽ để viết thử từ trí nhớ
                    </button>
                  </div>
                )}
              </div>

              {/* Reveal / Answer Panel */}
              {!revealed ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRevealed(true);
                      if (currentCard.audioText) speakJapanese(currentCard.audioText, 0.9);
                    }}
                    className="btn-vermilion w-full py-3.5 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2"
                  >
                    <Eye className="w-4 h-4" />
                    Lật thẻ xem đáp án <kbd className="text-[11px] font-mono opacity-80">(Space)</kbd>
                  </button>
                </div>
              ) : (
                <div className="animate-fade-up space-y-5 pt-4 border-t border-border-washi dark:border-sumi-dark-border">
                  <div className="relative flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl bg-washi-surface/65 dark:bg-sumi-dark-surface p-4">
                    <div className="hidden sm:block absolute top-3 right-3">
                      <HankoStamp text="覚" size="sm" animated />
                    </div>
                    <div className="space-y-1.5 text-center sm:text-left">
                      <div className="font-serif-jp text-2xl sm:text-3xl font-bold text-vermilion">
                        {currentCard.back}
                      </div>
                      {currentCard.backDetail && (
                        <p className="text-sm text-sumi dark:text-sumi-dark-text leading-relaxed">
                          {currentCard.backDetail}
                        </p>
                      )}
                      <div className="flex flex-wrap justify-center sm:justify-start gap-2 pt-1">
                        {currentCard.audioText && (
                          <button
                            type="button"
                            onClick={() => speakJapanese(currentCard.audioText!, 0.88)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-card text-xs font-medium"
                          >
                            <Volume2 className="w-3.5 h-3.5 text-vermilion" />
                            Nghe phát âm
                          </button>
                        )}
                        {currentCard.writeChar && hasStrokeData(currentCard.writeChar) && (
                          <button
                            type="button"
                            onClick={() => onOpenWriting(currentCard.writeChar!)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-card text-xs font-medium text-vermilion"
                          >
                            <PenTool className="w-3.5 h-3.5" />
                            Tập viết chữ này
                          </button>
                        )}
                      </div>
                    </div>

                    {currentCard.writeChar && hasStrokeData(currentCard.writeChar) && (
                      <StrokePreviewSvg
                        char={currentCard.writeChar}
                        size={112}
                        autoPlay
                        showNumbers
                        showGrid
                        className="shrink-0"
                      />
                    )}
                  </div>

                  {/* SM-2 Rating Buttons */}
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { r: 0 as const, label: 'Lại', key: '1', cls: 'border-vermilion/50 text-vermilion hover:bg-vermilion/10' },
                      { r: 1 as const, label: 'Khó', key: '2', cls: 'border-ochre/50 text-ochre hover:bg-ochre/10' },
                      { r: 2 as const, label: 'Tốt', key: '3', cls: 'border-indigo-jp/50 text-indigo-jp dark:text-sky-300 hover:bg-indigo-jp/10' },
                      { r: 3 as const, label: 'Dễ', key: '4', cls: 'border-matcha/50 text-matcha dark:text-emerald-300 hover:bg-matcha/10' },
                    ].map((btn) => (
                      <button
                        key={btn.r}
                        type="button"
                        onClick={() => handleRate(btn.r)}
                        className={`rounded-xl border py-2.5 px-2 text-center transition-colors ${btn.cls}`}
                      >
                        <div className="font-bold text-sm">
                          {btn.label} <kbd className="text-[10px] font-mono opacity-60">({btn.key})</kbd>
                        </div>
                        <div className="text-[10px] font-mono opacity-80 mt-0.5">
                          {previewNextInterval(currentCard, btn.r)}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="max-w-xl mx-auto washi-card rounded-2xl p-8 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-matcha mx-auto" />
              <h2 className="font-serif-jp text-xl font-bold">
                Hoàn thành toàn bộ thẻ đến hạn hôm nay!
              </h2>
              <p className="text-sm text-sumi-muted dark:text-sumi-dark-muted">
                Bạn có thể thêm bộ thẻ mới bên dưới hoặc đánh dấu "Thêm vào SRS" trực tiếp từ các mục Kana, Kanji và Bài học N5.
              </p>
              <button
                type="button"
                onClick={() => setViewTab('deck')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-vermilion text-white text-sm font-semibold"
              >
                <Sparkles className="w-4 h-4" />
                Nạp thêm bộ thẻ nhanh
              </button>
            </div>
          )}
        </div>
      )}

      {/* Deck Manager & Quick Starter Packs */}
      {viewTab === 'deck' && (
        <div className="space-y-5">
          <div className="washi-card rounded-2xl p-5 space-y-3">
            <h2 className="font-serif-jp font-bold text-base">Nạp nhanh bộ thẻ theo chủ đề</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {[
                { id: 'hiragana-10' as const, title: '10 chữ Hiragana đầu tiên', sub: 'Hàng A & Hàng KA' },
                { id: 'katakana-confusable' as const, title: '9 chữ Katakana dễ nhầm', sub: 'シ ツ ソ ン ク ケ タ ワ ウ' },
                { id: 'kanji-time' as const, title: '15 Kanji Thời gian & Lịch', sub: '日 月 火 水 木 金 土 年...' },
                { id: 'lesson-1' as const, title: 'Từ vựng Bài 1 N5', sub: '私, 学生, 先生, 会社員, 日本語' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleAddPack(p.id)}
                  className="text-left rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion p-3.5 transition-colors space-y-1"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-vermilion">
                    <span>{p.title}</span>
                    <Plus className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-[11px] text-sumi-muted dark:text-sumi-dark-muted">{p.sub}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="washi-card rounded-2xl p-5 space-y-3">
            <h2 className="font-serif-jp font-bold text-base">
              Danh sách thẻ đang theo dõi ({allCards.length})
            </h2>
            <div className="divide-y divide-border-washi dark:divide-sumi-dark-border max-h-[420px] overflow-y-auto">
              {allCards.map((c) => (
                <div key={c.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-serif-jp font-bold text-base">{c.front}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-washi-surface dark:bg-sumi-dark-surface text-sumi-muted">
                        {TYPE_LABELS[c.type]}
                      </span>
                    </div>
                    <div className="text-xs text-sumi-muted dark:text-sumi-dark-muted truncate">
                      {c.back}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right font-mono text-[11px] text-sumi-muted">
                      <div>Hạn: {c.dueDate}</div>
                      <div>Chu kỳ: {c.interval}d</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteSrsCard(c.id)}
                      className="p-1.5 rounded-lg text-sumi-subtle hover:text-vermilion"
                      title="Xóa thẻ khỏi SRS"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
