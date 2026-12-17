import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  BookText,
  Download,
  Flower2,
  Home,
  Layers,
  LayoutDashboard,
  ListChecks,
  Menu,
  Moon,
  PenTool,
  Repeat,
  Sparkles,
  SquareStack,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import type { AppView, SrsCard, TabletSettings, UserProgress } from './types';
import {
  exportProgressJson,
  loadProgress,
  parseImportedProgress,
  recordActivity,
  saveProgress,
} from './utils/storage';
import { getDueCards, getTodayIso } from './utils/srs';
import { HankoStamp, SakuraAmbientLayer } from './components/JapaneseMotifs';
import { LandingPage } from './components/LandingPage';
import { Dashboard } from './components/Dashboard';
import { FlashcardStudio, type FlashcardDeckId } from './components/FlashcardStudio';
import { PracticeArena, type ArenaMode, type QuizTopic } from './components/PracticeArena';
import { HandwritingStudio } from './components/HandwritingStudio';
import { KanaModule } from './components/KanaModule';
import { KanjiModule } from './components/KanjiModule';
import { LessonsModule } from './components/LessonsModule';
import { ReadingShadowingModule } from './components/ReadingShadowingModule';
import { SrsModule } from './components/SrsModule';

const VIEW_WATERMARKS: Record<Exclude<AppView, 'landing'>, string> = {
  dashboard: '書斎・日々の精進',
  flashcards: '暗記カード・反復の極意',
  practice: '演習場・穴埋めと問答',
  srs: '記憶帳・忘却を超える',
  kana: '五十音・言の葉の源',
  kanji: '漢字道・漢越の知恵',
  lessons: '文法・本質を掴む',
  reading: '多読室・生きた言葉',
  writing: '書道場・一画入魂',
};

export function App() {
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [view, setView] = useState<AppView>(() =>
    progress.hasEnteredWorkspace ? 'dashboard' : 'landing'
  );
  const [flashcardDeck, setFlashcardDeck] = useState<FlashcardDeckId>('hiragana-15');
  const [practiceInit, setPracticeInit] = useState<{ mode: ArenaMode; topic: QuizTopic }>({
    mode: 'quiz',
    topic: 'kanji-vi',
  });
  const [writingChar, setWritingChar] = useState<string>('道');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [ambientPetals, setAmbientPetals] = useState<boolean>(true);
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    saveProgress(progress);
    const root = document.documentElement;
    if (progress.theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [progress]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  const dueCount = useMemo(() => getDueCards(progress.srsCards).length, [progress.srsCards]);

  const handleToggleTheme = () => {
    setProgress((p) => ({ ...p, theme: p.theme === 'dark' ? 'light' : 'dark' }));
  };

  const handleEnterWorkspace = (targetView: AppView = 'dashboard') => {
    setProgress((p) => ({ ...p, hasEnteredWorkspace: true }));
    setView(targetView);
    window.scrollTo({ top: 0 });
  };

  const handleOpenFlashcards = (deck: FlashcardDeckId = 'hiragana-15') => {
    setFlashcardDeck(deck);
    setProgress((p) => ({ ...p, hasEnteredWorkspace: true }));
    setView('flashcards');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0 });
  };

  const handleOpenPractice = (mode: ArenaMode = 'quiz', topic: QuizTopic = 'kanji-vi') => {
    setPracticeInit({ mode, topic });
    setProgress((p) => ({ ...p, hasEnteredWorkspace: true }));
    setView('practice');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0 });
  };

  const handleOpenWriting = (char: string = '道') => {
    setWritingChar(char);
    setProgress((p) => ({ ...p, hasEnteredWorkspace: true }));
    setView('writing');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0 });
  };

  const handleNavigate = (nextView: AppView) => {
    setView(nextView);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0 });
  };

  const handleLogActivity = (points: number = 1) => {
    setProgress((p) => recordActivity(p, points));
  };

  const handleUpdateTabletSettings = (patch: Partial<TabletSettings>) => {
    setProgress((p) => ({
      ...p,
      tabletSettings: { ...p.tabletSettings, ...patch },
    }));
  };

  const handleRecordPractice = (char: string, score: number) => {
    setProgress((p) => {
      const prev = p.writingRecords[char];
      const nextRec = {
        bestScore: Math.max(prev?.bestScore ?? 0, score),
        attempts: (prev?.attempts ?? 0) + 1,
        lastPracticed: getTodayIso(),
      };
      return recordActivity(
        {
          ...p,
          writingRecords: { ...p.writingRecords, [char]: nextRec },
        },
        2
      );
    });
  };

  const handleToggleMasteredKana = (char: string, forceMastered?: boolean) => {
    setProgress((p) => {
      const exists = p.masteredKana.includes(char);
      if (forceMastered && exists) return recordActivity(p, 1);
      const next =
        forceMastered || !exists
          ? [...new Set([...p.masteredKana, char])]
          : p.masteredKana.filter((c) => c !== char);
      return recordActivity({ ...p, masteredKana: next }, forceMastered || !exists ? 1 : 0);
    });
  };

  const handleToggleMasteredKanji = (char: string, forceMastered?: boolean) => {
    setProgress((p) => {
      const exists = p.masteredKanji.includes(char);
      if (forceMastered && exists) return recordActivity(p, 1);
      const next =
        forceMastered || !exists
          ? [...new Set([...p.masteredKanji, char])]
          : p.masteredKanji.filter((c) => c !== char);
      return recordActivity({ ...p, masteredKanji: next }, forceMastered || !exists ? 1 : 0);
    });
  };

  const handleCompleteLesson = (lessonId: string) => {
    setProgress((p) => {
      const exists = p.completedLessons.includes(lessonId);
      const next = exists
        ? p.completedLessons.filter((id) => id !== lessonId)
        : [...p.completedLessons, lessonId];
      return recordActivity({ ...p, completedLessons: next }, exists ? 0 : 3);
    });
  };

  const handleMarkStoryRead = (storyId: string) => {
    setProgress((p) => {
      const exists = p.readStories.includes(storyId);
      const next = exists
        ? p.readStories.filter((id) => id !== storyId)
        : [...p.readStories, storyId];
      return recordActivity({ ...p, readStories: next }, exists ? 0 : 2);
    });
  };

  const handleAddSrsCard = (card: SrsCard) => {
    setProgress((p) => ({
      ...p,
      srsCards: { ...p.srsCards, [card.id]: p.srsCards[card.id] ?? card },
    }));
    showToast(`Đã lưu thẻ 「${card.front}」 vào Sổ ôn tập SRS.`);
  };

  const handleBulkAddSrsCards = (cards: SrsCard[]) => {
    let added = 0;
    setProgress((p) => {
      const next = { ...p.srsCards };
      for (const c of cards) {
        if (!next[c.id]) {
          next[c.id] = c;
          added++;
        }
      }
      return { ...p, srsCards: next };
    });
    showToast(
      added > 0
        ? `Đã nạp ${added} thẻ mới vào Sổ ôn tập SRS.`
        : 'Các thẻ trong gói này đã có sẵn trong Sổ SRS.'
    );
  };

  const handleUpdateSrsCard = (card: SrsCard) => {
    setProgress((p) =>
      recordActivity(
        {
          ...p,
          srsCards: { ...p.srsCards, [card.id]: card },
        },
        1
      )
    );
  };

  const handleDeleteSrsCard = (id: string) => {
    setProgress((p) => {
      const next = { ...p.srsCards };
      delete next[id];
      return { ...p, srsCards: next };
    });
  };

  const handleExportBackup = () => {
    const json = exportProgressJson(progress);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kotofude-backup-${getTodayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã tải xuống file sao lưu tiến độ JSON.');
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseImportedProgress(String(reader.result || ''));
      if (parsed) {
        setProgress(parsed);
        showToast('Khôi phục dữ liệu học tập thành công!');
      } else {
        showToast('File JSON không hợp lệ — vui lòng kiểm tra lại.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  if (view === 'landing') {
    return (
      <LandingPage
        theme={progress.theme}
        onToggleTheme={handleToggleTheme}
        onStartWorkspace={() => handleEnterWorkspace('dashboard')}
        onStartFlashcards={() => handleOpenFlashcards('hiragana-15')}
        onStartQuiz={() => handleOpenPractice('quiz', 'kanji-vi')}
        onTryWriting={(ch) => handleOpenWriting(ch || '道')}
      />
    );
  }

  type NavDef = {
    id: AppView;
    label: string;
    jpTag: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  };

  const primaryNav: NavDef[] = [
    { id: 'dashboard', label: 'Bàn học tổng quan', jpTag: '書斎', icon: LayoutDashboard },
    { id: 'flashcards', label: 'Flashcard Chữ & Kanji', jpTag: '暗記', icon: SquareStack },
    { id: 'practice', label: 'Quiz & Điền khuyết', jpTag: '演習', icon: ListChecks },
    { id: 'srs', label: 'Sổ ôn tập SRS', jpTag: '記憶', icon: Repeat, badge: dueCount },
  ];

  const studyNav: NavDef[] = [
    { id: 'kana', label: 'Ngũ thập âm Kana', jpTag: '仮名', icon: Sparkles },
    { id: 'kanji', label: '105 Kanji & Hán-Việt', jpTag: '漢字', icon: Layers },
    { id: 'lessons', label: 'Giáo trình N5', jpTag: '文法', icon: BookOpen },
    { id: 'reading', label: 'Đọc & Shadowing', jpTag: '多読', icon: BookText },
  ];

  const extraNav: NavDef[] = [
    { id: 'writing', label: 'Tập viết (Bảng vẽ)', jpTag: '書道', icon: PenTool },
  ];

  const renderNavButton = (item: NavDef) => {
    const Icon = item.icon;
    const active = view === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleNavigate(item.id)}
        className={`group w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
          active
            ? 'bg-vermilion text-white font-semibold shadow-sm translate-x-0.5'
            : 'text-sumi-muted dark:text-sumi-dark-muted hover:text-sumi dark:hover:text-sumi-dark-text hover:bg-washi-surface/85 dark:hover:bg-sumi-dark-card hover:translate-x-0.5'
        }`}
      >
        <span className="flex items-center gap-2.5 truncate">
          <Icon className="w-4 h-4 shrink-0" />
          <span className="truncate">{item.label}</span>
        </span>
        {item.badge !== undefined && item.badge > 0 ? (
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${
              active ? 'bg-white/20 text-white' : 'bg-vermilion/15 text-vermilion'
            }`}
          >
            {item.badge}
          </span>
        ) : (
          <span
            className={`font-serif-jp text-[11px] tracking-wider ${
              active
                ? 'text-white/85'
                : 'text-sumi-subtle/75 group-hover:text-vermilion transition-colors'
            }`}
          >
            {item.jpTag}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row washi-grain relative">
      <SakuraAmbientLayer enabled={ambientPetals} />

      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 h-14 px-4 border-b border-border-washi dark:border-sumi-dark-border bg-washi/95 dark:bg-sumi-dark-bg/95 backdrop-blur-md flex items-center justify-between">
        <button
          type="button"
          onClick={() => handleNavigate('dashboard')}
          className="flex items-center gap-2.5"
        >
          <HankoStamp text="言筆" size="sm" />
          <span className="font-serif-jp font-bold text-base">KotoFude</span>
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleTheme}
            className="p-2 rounded-lg border border-border-washi dark:border-sumi-dark-border"
            aria-label="Đổi giao diện Sáng/Tối"
          >
            {progress.theme === 'dark' ? (
              <Sun className="w-4 h-4 text-kintsugi" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            className="p-2 rounded-lg border border-border-washi dark:border-sumi-dark-border"
            aria-label="Mở menu điều hướng"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Shoji Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 top-14 z-40 bg-washi/98 dark:bg-sumi-dark-bg/98 p-4 flex flex-col justify-between overflow-y-auto">
          <nav className="space-y-4">
            <div className="space-y-1">
              <div className="px-3 text-[10px] font-mono uppercase tracking-widest text-vermilion font-semibold">
                Trọng tâm học tập
              </div>
              {primaryNav.map(renderNavButton)}
            </div>
            <div className="space-y-1">
              <div className="px-3 text-[10px] font-mono uppercase tracking-widest text-sumi-subtle">
                Tra cứu & Giáo trình
              </div>
              {studyNav.map(renderNavButton)}
            </div>
            <div className="space-y-1 pt-2 border-t border-border-washi dark:border-sumi-dark-border">
              <div className="px-3 text-[10px] font-mono uppercase tracking-widest text-sumi-subtle">
                Tính năng thêm
              </div>
              {extraNav.map(renderNavButton)}
            </div>
          </nav>

          <div className="pt-4 border-t border-border-washi dark:border-sumi-dark-border flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportBackup}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-border-washi dark:border-sumi-dark-border text-xs font-medium"
            >
              <Download className="w-3.5 h-3.5" />
              Xuất JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-border-washi dark:border-sumi-dark-border text-xs font-medium"
            >
              <Upload className="w-3.5 h-3.5" />
              Nhập JSON
            </button>
            <button
              type="button"
              onClick={() => {
                setView('landing');
                setMobileMenuOpen(false);
                window.scrollTo({ top: 0 });
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-vermilion/35 bg-vermilion/8 text-vermilion text-xs font-semibold"
            >
              <Home className="w-3.5 h-3.5" />
              Xem Trang giới thiệu (Landing)
            </button>
          </div>
        </div>
      )}

      {/* Desktop Shoji Lattice Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[276px] lg:shrink-0 border-r border-border-washi dark:border-sumi-dark-border bg-washi-card/90 dark:bg-sumi-dark-surface/92 backdrop-blur-sm sticky top-0 h-screen p-4 justify-between z-20 overflow-y-auto">
        <div className="space-y-5">
          {/* Brand Seal Header */}
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="group flex items-center gap-3 px-2 py-1 text-left w-full rounded-xl transition-colors"
          >
            <HankoStamp text="言筆" size="sm" />
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-serif-jp font-bold text-lg leading-tight text-sumi dark:text-sumi-dark-text group-hover:text-vermilion transition-colors">
                  KotoFude
                </span>
                <span className="text-[10px] font-mono text-vermilion font-semibold">N5</span>
              </div>
              <div className="text-[11px] font-mono text-sumi-muted dark:text-sumi-dark-muted">
                Flashcard • Quiz • JLPT
              </div>
            </div>
          </button>

          {/* 3-Tier Navigation: Primary -> Study -> Extra */}
          <nav className="space-y-4">
            <div className="space-y-1">
              <div className="px-3 pb-0.5 text-[10px] font-mono uppercase tracking-widest text-vermilion font-semibold">
                Trọng tâm học tập
              </div>
              {primaryNav.map(renderNavButton)}
            </div>

            <div className="space-y-1">
              <div className="px-3 pb-0.5 text-[10px] font-mono uppercase tracking-widest text-sumi-subtle">
                Tra cứu & Giáo trình
              </div>
              {studyNav.map(renderNavButton)}
            </div>

            <div className="space-y-1 pt-2.5 border-t border-border-washi/80 dark:border-sumi-dark-border">
              <div className="px-3 pb-0.5 text-[10px] font-mono uppercase tracking-widest text-sumi-subtle">
                Tính năng thêm
              </div>
              {extraNav.map(renderNavButton)}
            </div>
          </nav>
        </div>

        {/* Bottom Studio Controls */}
        <div className="space-y-2 pt-3 border-t border-border-washi dark:border-sumi-dark-border mt-4">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handleToggleTheme}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion/45 text-[11px] font-medium text-sumi-muted dark:text-sumi-dark-muted hover:text-sumi dark:hover:text-sumi-dark-text transition-colors"
            >
              {progress.theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-kintsugi" />
                  <span>Washi Sáng</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" />
                  <span>Sumi Tối</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setAmbientPetals((v) => !v)}
              title="Bật/Tắt cánh hoa Sakura rơi nhẹ trong thư phòng"
              className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border text-[11px] font-medium transition-colors ${
                ambientPetals
                  ? 'border-vermilion/35 bg-vermilion/[0.06] text-vermilion'
                  : 'border-border-washi dark:border-sumi-dark-border text-sumi-muted dark:text-sumi-dark-muted'
              }`}
            >
              <Flower2 className="w-3.5 h-3.5" />
              <span>Sakura</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion/40 text-[11px] font-medium text-sumi-muted dark:text-sumi-dark-muted hover:text-sumi dark:hover:text-sumi-dark-text transition-colors"
              title="Sao lưu tiến độ ra file JSON"
            >
              <Download className="w-3.5 h-3.5" />
              Xuất JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl border border-border-washi dark:border-sumi-dark-border hover:border-vermilion/40 text-[11px] font-medium text-sumi-muted dark:text-sumi-dark-muted hover:text-sumi dark:hover:text-sumi-dark-text transition-colors"
              title="Khôi phục từ file JSON"
            >
              <Upload className="w-3.5 h-3.5" />
              Nhập JSON
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setView('landing');
              window.scrollTo({ top: 0 });
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-vermilion/30 bg-vermilion/[0.05] hover:bg-vermilion/12 text-[11px] font-semibold text-vermilion transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            Xem Trang giới thiệu (Landing)
          </button>
        </div>
      </aside>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        onChange={handleImportBackup}
        className="hidden"
      />

      {/* Main Tokonoma Stage */}
      <main className="flex-1 min-w-0 relative z-10">
        <div
          aria-hidden="true"
          className="hidden 2xl:flex flex-col items-center gap-2.5 fixed right-5 top-10 select-none pointer-events-none opacity-45 z-10"
        >
          <span className="tategaki text-xs text-sumi-muted dark:text-sumi-dark-muted">
            {VIEW_WATERMARKS[view]}
          </span>
          <span className="w-px h-12 bg-vermilion/45" />
        </div>

        <div
          key={view}
          className={`mx-auto px-4 sm:px-6 py-6 sm:py-8 ${
            view === 'writing' ? 'max-w-[1780px]' : 'max-w-6xl lg:px-8'
          }`}
        >
          {view === 'dashboard' && (
            <Dashboard
              progress={progress}
              onNavigate={handleNavigate}
              onOpenFlashcards={handleOpenFlashcards}
              onOpenPractice={handleOpenPractice}
              onOpenWriting={handleOpenWriting}
            />
          )}
          {view === 'flashcards' && (
            <FlashcardStudio
              initialDeck={flashcardDeck}
              progress={progress}
              onMarkMasteredKana={handleToggleMasteredKana}
              onMarkMasteredKanji={handleToggleMasteredKanji}
              onAddSrsCard={handleAddSrsCard}
              onOpenQuiz={(topic) =>
                handleOpenPractice('quiz', (topic as QuizTopic) || 'kanji-vi')
              }
              onOpenWriting={handleOpenWriting}
              onLogActivity={handleLogActivity}
            />
          )}
          {view === 'practice' && (
            <PracticeArena
              initialMode={practiceInit.mode}
              initialTopic={practiceInit.topic}
              onAddSrsCard={handleAddSrsCard}
              onBulkAddSrsCards={handleBulkAddSrsCards}
              onOpenFlashcards={() => handleOpenFlashcards('kanji-all')}
              onLogActivity={handleLogActivity}
            />
          )}
          {view === 'srs' && (
            <SrsModule
              progress={progress}
              onUpdateSrsCard={handleUpdateSrsCard}
              onBulkAddSrsCards={handleBulkAddSrsCards}
              onDeleteSrsCard={handleDeleteSrsCard}
              onOpenWriting={handleOpenWriting}
            />
          )}
          {view === 'kana' && (
            <KanaModule
              progress={progress}
              onToggleMasteredKana={handleToggleMasteredKana}
              onAddSrsCard={handleAddSrsCard}
              onOpenFlashcards={(deck) => handleOpenFlashcards(deck)}
              onOpenQuiz={(topic) => handleOpenPractice('quiz', topic)}
              onOpenWriting={handleOpenWriting}
              onLogActivity={handleLogActivity}
            />
          )}
          {view === 'kanji' && (
            <KanjiModule
              progress={progress}
              onToggleMasteredKanji={handleToggleMasteredKanji}
              onAddSrsCard={handleAddSrsCard}
              onOpenFlashcards={(deck) => handleOpenFlashcards(deck)}
              onOpenQuiz={(topic) => handleOpenPractice('quiz', topic)}
              onOpenWriting={handleOpenWriting}
            />
          )}
          {view === 'lessons' && (
            <LessonsModule
              progress={progress}
              onCompleteLesson={handleCompleteLesson}
              onAddSrsCard={handleAddSrsCard}
              onLogActivity={handleLogActivity}
              onOpenPractice={() => handleOpenPractice('cloze', 'kanji-vi')}
            />
          )}
          {view === 'reading' && (
            <ReadingShadowingModule
              progress={progress}
              onMarkStoryRead={handleMarkStoryRead}
              onLogActivity={handleLogActivity}
            />
          )}
          {view === 'writing' && (
            <HandwritingStudio
              initialChar={writingChar}
              progress={progress}
              onUpdateTabletSettings={handleUpdateTabletSettings}
              onRecordPractice={handleRecordPractice}
            />
          )}
        </div>
      </main>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-vermilion/40 bg-sumi dark:bg-washi-card text-washi dark:text-sumi px-4 py-2.5 text-xs font-medium shadow-lg animate-fade-up flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-vermilion" />
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
