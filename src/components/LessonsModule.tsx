import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Lightbulb,
  Plus,
  Volume2,
} from 'lucide-react';
import type { SrsCard, UserProgress } from '../types';
import { N5_LESSONS } from '../data/lessons';
import { PitchAccentBadge } from './PitchAccentBadge';
import { speakJapanese } from '../utils/audio';
import { createCard } from '../utils/srs';

interface LessonsModuleProps {
  progress: UserProgress;
  onCompleteLesson: (lessonId: string) => void;
  onAddSrsCard: (card: SrsCard) => void;
  onLogActivity: (points?: number) => void;
  onOpenPractice?: () => void;
}

type LessonSubTab = 'vocab' | 'grammar' | 'quiz';

export const LessonsModule: React.FC<LessonsModuleProps> = ({
  progress,
  onCompleteLesson,
  onAddSrsCard,
  onLogActivity,
  onOpenPractice,
}) => {
  const [selectedId, setSelectedId] = useState<string>(N5_LESSONS[0].id);
  const [subTab, setSubTab] = useState<LessonSubTab>('vocab');
  const [slowMode, setSlowMode] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const lesson = N5_LESSONS.find((l) => l.id === selectedId) ?? N5_LESSONS[0];
  const isCompleted = progress.completedLessons.includes(lesson.id);

  const handleSelectLesson = (id: string) => {
    setSelectedId(id);
    setSubTab('vocab');
  };

  const handleAnswerQuiz = (qId: string, idx: number) => {
    if (answers[qId] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [qId]: idx }));
    onLogActivity(1);
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-vermilion font-semibold flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5" />
            文法と語彙 • Giáo trình cốt lõi JLPT N5
          </div>
          <h1 className="font-serif-jp text-2xl sm:text-3xl font-bold text-sumi dark:text-sumi-dark-text mt-0.5">
            Lộ trình Minna + Giải thích bản chất & Pitch Accent
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setSlowMode((s) => !s)}
          className={`self-start px-3 py-1.5 rounded-lg border text-xs font-mono ${
            slowMode
              ? 'border-vermilion bg-vermilion/10 text-vermilion'
              : 'border-border-washi dark:border-sumi-dark-border text-sumi-muted'
          }`}
        >
          Tốc độ đọc: {slowMode ? '0.7x (Chậm)' : '0.95x (Tự nhiên)'}
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left: Lesson List */}
        <div className="lg:col-span-4 space-y-2">
          {N5_LESSONS.map((item) => {
            const active = item.id === lesson.id;
            const done = progress.completedLessons.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectLesson(item.id)}
                className={`w-full text-left rounded-2xl border p-4 transition-all ${
                  active
                    ? 'border-vermilion bg-vermilion/8 dark:bg-vermilion/15'
                    : 'border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-card hover:border-vermilion/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-semibold text-vermilion">
                    BÀI {item.number} • {item.tag}
                  </span>
                  {done && <CheckCircle2 className="w-4 h-4 text-matcha shrink-0" />}
                </div>
                <div className="font-serif-jp font-bold text-sm mt-1 text-sumi dark:text-sumi-dark-text">
                  {item.title}
                </div>
                <div className="text-xs text-sumi-muted dark:text-sumi-dark-muted mt-0.5 line-clamp-1">
                  {item.subtitle}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Active Lesson Content */}
        <div className="lg:col-span-8 space-y-4">
          <div className="washi-card rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="text-xs font-mono text-indigo-jp dark:text-amber-400 font-semibold">
                  BÀI {lesson.number} • {lesson.tag}
                </span>
                <h2 className="font-serif-jp text-xl sm:text-2xl font-bold mt-1">
                  {lesson.title}
                </h2>
                <p className="text-sm text-sumi-muted dark:text-sumi-dark-muted mt-0.5">
                  {lesson.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onCompleteLesson(lesson.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                  isCompleted
                    ? 'border-matcha bg-matcha/15 text-matcha dark:text-emerald-300'
                    : 'border-border-washi dark:border-sumi-dark-border hover:border-matcha'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {isCompleted ? 'Đã hoàn thành bài' : 'Đánh dấu hoàn thành'}
              </button>
            </div>

            {/* Sub-tabs */}
            <div className="flex gap-1.5 border-b border-border-washi dark:border-sumi-dark-border pb-3">
              {[
                { id: 'vocab' as LessonSubTab, label: `Từ vựng i+1 (${lesson.vocab.length})` },
                { id: 'grammar' as LessonSubTab, label: `Ngữ pháp bản chất (${lesson.grammar.length})` },
                { id: 'quiz' as LessonSubTab, label: `Bài tập JLPT (${lesson.quiz.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                    subTab === t.id
                      ? 'bg-vermilion text-white font-semibold'
                      : 'bg-washi-surface/70 dark:bg-sumi-dark-surface text-sumi-muted hover:text-sumi'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Sub-tab 1: Vocab with Pitch Accent & i+1 Context */}
            {subTab === 'vocab' && (
              <div className="space-y-3">
                {lesson.vocab.map((v) => {
                  const inSrs = Boolean(progress.srsCards[`vocab:${v.id}`]);
                  return (
                    <div
                      key={v.id}
                      className="rounded-xl border border-border-washi dark:border-sumi-dark-border bg-washi-surface/35 dark:bg-sumi-dark-surface/60 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <span className="font-serif-jp text-2xl font-bold">{v.word}</span>
                            {v.hanViet && (
                              <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-vermilion/10 text-vermilion">
                                {v.hanViet}
                              </span>
                            )}
                            <span className="text-sm font-semibold text-indigo-jp dark:text-amber-400">
                              {v.meaning}
                            </span>
                          </div>
                          <PitchAccentBadge
                            morae={v.morae}
                            pitch={v.pitch}
                            particleDrop={v.particleDrop}
                            label={v.pitchLabel}
                          />
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => speakJapanese(v.reading, slowMode ? 0.7 : 0.95)}
                            className="p-2 rounded-lg border border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-card hover:border-vermilion text-vermilion"
                            title="Nghe phát âm từ"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onAddSrsCard(
                                createCard({
                                  id: `vocab:${v.id}`,
                                  type: 'vocab',
                                  front: v.word,
                                  frontSub: v.hanViet ? `${v.hanViet} • Bài ${lesson.number}` : `Bài ${lesson.number}`,
                                  back: `${v.reading} — ${v.meaning}`,
                                  backDetail: `${v.sentenceJp} (${v.sentenceVi})`,
                                  audioText: v.reading,
                                })
                              )
                            }
                            className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border text-xs font-medium ${
                              inSrs
                                ? 'border-indigo-jp/40 bg-indigo-jp/10 text-indigo-jp dark:text-sky-300'
                                : 'border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-card hover:border-indigo-jp'
                            }`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                            {inSrs ? 'Trong SRS' : 'Lưu SRS'}
                          </button>
                        </div>
                      </div>

                      {/* i+1 Context Sentence */}
                      <div className="rounded-lg bg-washi-card dark:bg-sumi-dark-card border border-border-washi dark:border-sumi-dark-border px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <div className="text-sm">
                          <div className="font-jp font-semibold">{v.sentenceJp}</div>
                          <div className="font-jp text-xs text-sumi-muted">{v.sentenceReading}</div>
                          <div className="text-xs text-sumi-muted dark:text-sumi-dark-muted mt-0.5">
                            {v.sentenceVi}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => speakJapanese(v.sentenceReading, slowMode ? 0.7 : 0.92)}
                          className="p-2 rounded-lg hover:bg-washi-surface dark:hover:bg-sumi-dark-surface text-sumi-muted hover:text-vermilion shrink-0"
                          title="Nghe câu ví dụ"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {onOpenPractice && (
                  <div className="rounded-2xl border border-vermilion/25 bg-vermilion/[0.05] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs sm:text-sm text-sumi dark:text-sumi-dark-text">
                      Muốn luyện thêm <strong>24+ câu Điền khuyết (gõ Romaji/Kana)</strong>, <strong>Ghép câu SOV</strong> và <strong>Quiz tổng hợp N5</strong>?
                    </div>
                    <button
                      type="button"
                      onClick={onOpenPractice}
                      className="btn-vermilion m-arrow-host shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold"
                    >
                      Mở Phòng Quiz & Điền khuyết
                      <ArrowRight className="w-3.5 h-3.5 m-arrow" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Sub-tab 2: Core Grammar + Common Mistake Box */}
            {subTab === 'grammar' && (
              <div className="space-y-5">
                {lesson.grammar.map((g) => {
                  const inSrs = Boolean(progress.srsCards[`grammar:${g.id}`]);
                  return (
                    <div
                      key={g.id}
                      className="rounded-2xl border border-border-washi dark:border-sumi-dark-border p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="inline-block font-jp text-lg font-bold text-vermilion bg-vermilion/8 px-3 py-1 rounded-lg">
                            {g.pattern}
                          </div>
                          <h3 className="font-serif-jp font-bold text-lg mt-2">{g.title}</h3>
                          <p className="text-sm text-sumi-muted dark:text-sumi-dark-muted">
                            {g.summary}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onAddSrsCard(
                              createCard({
                                id: `grammar:${g.id}`,
                                type: 'grammar',
                                front: g.pattern,
                                frontSub: `Ngữ pháp Bài ${lesson.number}`,
                                back: g.title,
                                backDetail: `${g.structure} — ${g.summary}`,
                                audioText: g.examples[0]?.reading,
                              })
                            )
                          }
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-medium ${
                            inSrs
                              ? 'border-indigo-jp/40 bg-indigo-jp/10 text-indigo-jp dark:text-sky-300'
                              : 'border-border-washi dark:border-sumi-dark-border hover:border-indigo-jp'
                          }`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          {inSrs ? 'Đã lưu SRS' : 'Lưu SRS'}
                        </button>
                      </div>

                      {/* Core Logic (Tae Kim / Genki style) */}
                      <div className="rounded-xl bg-indigo-jp/7 border border-indigo-jp/20 p-4 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-indigo-jp dark:text-sky-300">
                          <Lightbulb className="w-4 h-4" />
                          HIỂU BẢN CHẤT
                        </div>
                        <p className="text-sm leading-relaxed text-sumi dark:text-sumi-dark-text">
                          {g.coreLogic}
                        </p>
                        <div className="pt-1 font-mono text-xs text-sumi-muted dark:text-sumi-dark-muted">
                          Cấu trúc: <strong>{g.structure}</strong>
                        </div>
                      </div>

                      {/* Examples */}
                      <div className="space-y-2">
                        {g.examples.map((ex, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between gap-3 rounded-xl bg-washi-surface/60 dark:bg-sumi-dark-surface px-4 py-2.5"
                          >
                            <div>
                              <div className="font-jp font-semibold text-sm">{ex.jp}</div>
                              <div className="font-jp text-xs text-sumi-muted">{ex.reading}</div>
                              <div className="text-xs text-sumi-muted dark:text-sumi-dark-muted mt-0.5">
                                {ex.vi}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => speakJapanese(ex.reading, slowMode ? 0.7 : 0.92)}
                              className="p-2 rounded-lg hover:bg-washi-card dark:hover:bg-sumi-dark-card text-vermilion shrink-0"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>

                      {/* Common Mistake Box */}
                      {g.commonMistake && (
                        <div className="rounded-xl bg-vermilion/8 border border-vermilion/25 p-4 space-y-2">
                          <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-vermilion">
                            <AlertTriangle className="w-4 h-4" />
                            LƯU Ý HAY SAI: {g.commonMistake.title}
                          </div>
                          <div className="grid sm:grid-cols-2 gap-2 text-xs">
                            <div className="rounded-lg bg-washi-card dark:bg-sumi-dark-card p-2.5 border border-vermilion/25">
                              <span className="font-mono font-bold text-vermilion">SAI: </span>
                              <span className="font-jp line-through opacity-80">
                                {g.commonMistake.wrong}
                              </span>
                            </div>
                            <div className="rounded-lg bg-washi-card dark:bg-sumi-dark-card p-2.5 border border-matcha/35">
                              <span className="font-mono font-bold text-matcha">ĐÚNG: </span>
                              <span className="font-jp font-semibold">{g.commonMistake.right}</span>
                            </div>
                          </div>
                          <p className="text-xs text-sumi dark:text-sumi-dark-text leading-relaxed">
                            {g.commonMistake.why}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}

                {onOpenPractice && (
                  <div className="rounded-2xl border border-vermilion/25 bg-vermilion/[0.05] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs sm:text-sm text-sumi dark:text-sumi-dark-text">
                      Muốn luyện thêm <strong>24+ câu Điền khuyết (gõ Romaji/Kana)</strong>, <strong>Ghép câu SOV</strong> và <strong>Quiz tổng hợp N5</strong>?
                    </div>
                    <button
                      type="button"
                      onClick={onOpenPractice}
                      className="btn-vermilion m-arrow-host shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold"
                    >
                      Mở Phòng Quiz & Điền khuyết
                      <ArrowRight className="w-3.5 h-3.5 m-arrow" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Sub-tab 3: Interactive JLPT Quiz */}
            {subTab === 'quiz' && (
              <div className="space-y-4">
                {lesson.quiz.map((q, qIdx) => {
                  const picked = answers[q.id];
                  const answered = picked !== undefined;
                  return (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-border-washi dark:border-sumi-dark-border p-5 space-y-3"
                    >
                      <div className="text-xs font-mono text-sumi-subtle">
                        CÂU {qIdx + 1} • {q.type === 'fill' ? 'Điền trợ từ / Từ phù hợp' : 'Trắc nghiệm JLPT'}
                      </div>
                      <div className="font-jp text-base sm:text-lg font-bold flex flex-wrap items-center gap-1.5">
                        {q.prompt.includes('___')
                          ? q.prompt.split('___').map((part, pIdx, arr) => (
                              <React.Fragment key={pIdx}>
                                <span>{part}</span>
                                {pIdx < arr.length - 1 && (
                                  <span
                                    className={`inline-flex items-center justify-center min-w-[54px] px-2.5 py-0.5 rounded-lg border-2 text-sm font-bold ${
                                      !answered
                                        ? 'border-dashed border-vermilion/60 bg-vermilion/[0.06] text-vermilion'
                                        : picked === q.answerIndex
                                          ? 'border-matcha bg-matcha/15 text-matcha dark:text-emerald-300'
                                          : 'border-vermilion bg-vermilion/15 text-vermilion'
                                    }`}
                                  >
                                    {answered ? q.options[picked].split(' / ')[pIdx] ?? q.options[picked] : '___'}
                                  </span>
                                )}
                              </React.Fragment>
                            ))
                          : q.prompt}
                      </div>
                      {q.promptSub && (
                        <div className="text-xs text-sumi-muted dark:text-sumi-dark-muted">
                          Gợi ý nghĩa: {q.promptSub}
                        </div>
                      )}
                      <div className="grid sm:grid-cols-2 gap-2 pt-1">
                        {q.options.map((opt, idx) => {
                          let cls =
                            'border-border-washi dark:border-sumi-dark-border hover:border-vermilion';
                          if (answered) {
                            if (idx === q.answerIndex) {
                              cls = 'border-matcha bg-matcha/15 text-matcha dark:text-emerald-300 font-semibold';
                            } else if (idx === picked) {
                              cls = 'border-vermilion bg-vermilion/15 text-vermilion';
                            } else {
                              cls = 'border-border-washi dark:border-sumi-dark-border opacity-55';
                            }
                          }
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => handleAnswerQuiz(q.id, idx)}
                              className={`text-left px-4 py-3 rounded-xl border font-jp text-sm transition-colors ${cls}`}
                            >
                              <span className="font-mono text-xs mr-2 opacity-60">{idx + 1}.</span>
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {answered && (
                        <div className="rounded-xl bg-washi-surface/70 dark:bg-sumi-dark-surface px-4 py-3 text-xs leading-relaxed">
                          <strong className={picked === q.answerIndex ? 'text-matcha' : 'text-vermilion'}>
                            {picked === q.answerIndex ? 'Chính xác! ' : 'Chưa đúng. '}
                          </strong>
                          {q.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}

                {onOpenPractice && (
                  <div className="rounded-2xl border border-vermilion/25 bg-vermilion/[0.05] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs sm:text-sm text-sumi dark:text-sumi-dark-text">
                      Muốn luyện thêm <strong>24+ câu Điền khuyết (gõ Romaji/Kana)</strong>, <strong>Ghép câu SOV</strong> và <strong>Quiz tổng hợp N5</strong>?
                    </div>
                    <button
                      type="button"
                      onClick={onOpenPractice}
                      className="btn-vermilion m-arrow-host shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold"
                    >
                      Mở Phòng Quiz & Điền khuyết
                      <ArrowRight className="w-3.5 h-3.5 m-arrow" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
