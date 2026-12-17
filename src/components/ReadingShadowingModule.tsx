import React, { useEffect, useRef, useState } from 'react';
import {
  BookText,
  CheckCircle2,
  Eye,
  EyeOff,
  Mic,
  Play,
  Square,
  Volume2,
  Languages,
} from 'lucide-react';
import type { UserProgress } from '../types';
import { TADOKU_STORIES } from '../data/stories';
import { speakJapanese, stopSpeaking } from '../utils/audio';

interface ReadingShadowingModuleProps {
  progress: UserProgress;
  onMarkStoryRead: (storyId: string) => void;
  onLogActivity: (points?: number) => void;
}

export const ReadingShadowingModule: React.FC<ReadingShadowingModuleProps> = ({
  progress,
  onMarkStoryRead,
  onLogActivity,
}) => {
  const [selectedId, setSelectedId] = useState(TADOKU_STORIES[0].id);
  const [showFurigana, setShowFurigana] = useState(true);
  const [showVietnamese, setShowVietnamese] = useState(true);
  const [slowMode, setSlowMode] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);

  // Shadowing local browser recorder state
  const [recordingIdx, setRecordingIdx] = useState<number | null>(null);
  const [recordings, setRecordings] = useState<Record<string, string>>({});
  const [micError, setMicError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const story = TADOKU_STORIES.find((s) => s.id === selectedId) ?? TADOKU_STORIES[0];
  const isRead = progress.readStories.includes(story.id);

  useEffect(() => {
    return () => {
      stopSpeaking();
      Object.values(recordings).forEach((url) => URL.revokeObjectURL(url));
    };
  }, [recordings]);

  const handleReadSentence = async (idx: number, text: string) => {
    setSpeakingIdx(idx);
    await speakJapanese(text, slowMode ? 0.68 : 0.92);
    setSpeakingIdx((curr) => (curr === idx ? null : curr));
  };

  const handleReadAll = async () => {
    for (let i = 0; i < story.sentences.length; i++) {
      setSpeakingIdx(i);
      await speakJapanese(story.sentences[i].plain, slowMode ? 0.68 : 0.92);
    }
    setSpeakingIdx(null);
    onLogActivity(2);
  };

  const handleToggleRecord = async (idx: number) => {
    const key = `${story.id}-${idx}`;
    setMicError(null);

    // Stop if already recording this sentence
    if (recordingIdx === idx && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecordingIdx(null);
      return;
    }

    // Stop any other active recording
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError('Trình duyệt hiện tại không hỗ trợ thu âm micro.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setRecordings((prev) => {
          if (prev[key]) URL.revokeObjectURL(prev[key]);
          return { ...prev, [key]: url };
        });
        stream.getTracks().forEach((t) => t.stop());
        onLogActivity(1);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordingIdx(idx);
    } catch {
      setMicError('Không thể truy cập micro. Hãy cấp quyền micro cho trình duyệt để luyện Shadowing.');
    }
  };

  const playUserRecording = (key: string) => {
    const url = recordings[key];
    if (!url) return;
    const audio = new Audio(url);
    audio.play().catch(() => {});
  };

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-vermilion font-semibold flex items-center gap-1.5">
            <BookText className="w-3.5 h-3.5" />
            多読と音読 • Đọc hiểu Tadoku & Luyện nói đuổi Shadowing
          </div>
          <h1 className="font-serif-jp text-2xl sm:text-3xl font-bold text-sumi dark:text-sumi-dark-text mt-0.5">
            Truyện ngắn N5 bật/tắt Furigana & Thu âm so sánh giọng
          </h1>
        </div>

        {/* Reading Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFurigana((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
              showFurigana
                ? 'border-vermilion bg-vermilion/10 text-vermilion'
                : 'border-border-washi dark:border-sumi-dark-border text-sumi-muted'
            }`}
          >
            {showFurigana ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            Furigana: {showFurigana ? 'BẬT' : 'TẮT'}
          </button>

          <button
            type="button"
            onClick={() => setShowVietnamese((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
              showVietnamese
                ? 'border-indigo-jp bg-indigo-jp/10 text-indigo-jp dark:text-sky-300'
                : 'border-border-washi dark:border-sumi-dark-border text-sumi-muted'
            }`}
          >
            <Languages className="w-3.5 h-3.5" />
            Dịch Việt: {showVietnamese ? 'BẬT' : 'TẮT'}
          </button>

          <button
            type="button"
            onClick={() => setSlowMode((v) => !v)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-mono ${
              slowMode
                ? 'border-vermilion bg-vermilion/10 text-vermilion'
                : 'border-border-washi dark:border-sumi-dark-border text-sumi-muted'
            }`}
          >
            {slowMode ? '0.7x Chậm' : '0.92x Tự nhiên'}
          </button>
        </div>
      </div>

      {micError && (
        <div className="rounded-xl border border-vermilion/30 bg-vermilion/10 px-4 py-2.5 text-xs text-vermilion">
          {micError}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Story List */}
        <div className="lg:col-span-4 space-y-2.5">
          {TADOKU_STORIES.map((item) => {
            const active = item.id === story.id;
            const done = progress.readStories.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setSpeakingIdx(null);
                  setSelectedId(item.id);
                }}
                className={`w-full text-left rounded-2xl border p-4 transition-all ${
                  active
                    ? 'border-vermilion bg-vermilion/8 dark:bg-vermilion/15'
                    : 'border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-card hover:border-vermilion/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-semibold text-indigo-jp dark:text-amber-400">
                    {item.level}
                  </span>
                  {done && <CheckCircle2 className="w-4 h-4 text-matcha shrink-0" />}
                </div>
                <div className="font-serif-jp text-lg font-bold mt-1">{item.titleJp}</div>
                <div className="text-xs font-medium text-sumi-muted dark:text-sumi-dark-muted">
                  {item.titleVi}
                </div>
                <p className="text-[11px] text-sumi-subtle mt-1.5 line-clamp-2">{item.summary}</p>
              </button>
            );
          })}
        </div>

        {/* Active Story Reader + Shadowing Studio */}
        <div className="lg:col-span-8 washi-card rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-border-washi dark:border-sumi-dark-border">
            <div>
              <span className="text-xs font-mono font-semibold text-vermilion">{story.level}</span>
              <h2 className="font-serif-jp text-2xl font-bold mt-1">{story.titleJp}</h2>
              <p className="text-sm text-sumi-muted dark:text-sumi-dark-muted">{story.titleVi}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReadAll}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-vermilion hover:bg-vermilion-hover text-white text-xs font-semibold"
              >
                <Play className="w-3.5 h-3.5" />
                Đọc cả truyện
              </button>
              <button
                type="button"
                onClick={() => onMarkStoryRead(story.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold ${
                  isRead
                    ? 'border-matcha bg-matcha/15 text-matcha dark:text-emerald-300'
                    : 'border-border-washi dark:border-sumi-dark-border hover:border-matcha'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isRead ? 'Đã đọc xong' : 'Đánh dấu đã đọc'}
              </button>
            </div>
          </div>

          {/* Sentences */}
          <div className="space-y-4">
            {story.sentences.map((sent, idx) => {
              const recKey = `${story.id}-${idx}`;
              const isRecording = recordingIdx === idx;
              const hasRec = Boolean(recordings[recKey]);
              const isSpeaking = speakingIdx === idx;

              return (
                <div
                  key={idx}
                  className={`rounded-2xl border p-4 sm:p-5 space-y-2.5 transition-colors ${
                    isSpeaking
                      ? 'border-vermilion bg-vermilion/6'
                      : 'border-border-washi dark:border-sumi-dark-border bg-washi-surface/35 dark:bg-sumi-dark-surface/60'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <p className="font-serif-jp text-xl sm:text-2xl leading-[2.1] text-sumi dark:text-sumi-dark-text">
                      {sent.tokens.map((tok, tIdx) =>
                        tok.furigana && showFurigana ? (
                          <ruby key={tIdx}>
                            {tok.text}
                            <rt>{tok.furigana}</rt>
                          </ruby>
                        ) : (
                          <span key={tIdx}>{tok.text}</span>
                        )
                      )}
                    </p>

                    {/* Audio + Shadowing controls */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleReadSentence(idx, sent.plain)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-card hover:border-vermilion text-xs font-medium"
                        title="Nghe câu mẫu"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-vermilion" />
                        Nghe
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleRecord(idx)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                          isRecording
                            ? 'border-vermilion bg-vermilion text-white'
                            : 'border-border-washi dark:border-sumi-dark-border bg-washi-card dark:bg-sumi-dark-card hover:border-indigo-jp'
                        }`}
                        title="Thu âm giọng đọc đuổi (Shadowing)"
                      >
                        {isRecording ? (
                          <>
                            <Square className="w-3 h-3" />
                            Dừng
                          </>
                        ) : (
                          <>
                            <Mic className="w-3.5 h-3.5 text-indigo-jp dark:text-amber-400" />
                            Thu âm
                          </>
                        )}
                      </button>

                      {hasRec && (
                        <button
                          type="button"
                          onClick={() => playUserRecording(recKey)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-matcha/40 bg-matcha/10 text-matcha dark:text-emerald-300 text-xs font-semibold"
                          title="Nghe lại giọng thu âm của bạn"
                        >
                          <Play className="w-3 h-3" />
                          Nghe lại
                        </button>
                      )}
                    </div>
                  </div>

                  {showVietnamese && (
                    <p className="text-sm text-sumi-muted dark:text-sumi-dark-muted">{sent.vi}</p>
                  )}

                  {sent.note && (
                    <p className="text-xs font-medium text-indigo-jp dark:text-sky-300 bg-indigo-jp/8 rounded-lg px-3 py-1.5 inline-block">
                      Ghi chú: {sent.note}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
