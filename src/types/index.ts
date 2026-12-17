export type AppView =
  | 'landing'
  | 'dashboard'
  | 'flashcards'
  | 'practice'
  | 'srs'
  | 'kana'
  | 'kanji'
  | 'lessons'
  | 'reading'
  | 'writing';

export interface KanaItem {
  char: string;
  romaji: string;
  script: 'hiragana' | 'katakana';
  row: string;
  col: number; // 0:a, 1:i, 2:u, 3:e, 4:o
  subtype: 'basic' | 'dakuten' | 'handakuten' | 'yoon';
  mnemonic: string;
  visualCue: string;
  pronunciationTip?: string;
  confusableWith?: string[];
  confusableTip?: string;
}

export interface KanjiExample {
  word: string;
  reading: string;
  meaning: string;
}

export type KanjiCategory =
  | 'Số đếm & Đơn vị'
  | 'Thời gian & Lịch'
  | 'Con người & Cơ thể'
  | 'Thiên nhiên & Địa điểm'
  | 'Phương hướng & Vị trí'
  | 'Tính chất & Màu sắc'
  | 'Hành động & Học tập';

export interface KanjiItem {
  char: string;
  hanViet: string;
  meaning: string;
  onyomi: string[];
  kunyomi: string[];
  strokes: number;
  category: KanjiCategory;
  radicals: string[];
  mnemonic: string;
  examples: KanjiExample[];
  hanVietRuleId?: number;
}

export interface RadicalItem {
  char: string;
  variant?: string;
  strokes: number;
  hanViet: string;
  meaning: string;
  position: string;
  note: string;
  samples: string[];
}

export interface HanVietRule {
  id: number;
  group: 'Nguyên âm & Vần' | 'Phụ âm đầu' | 'Âm cuối (-ng, -n, -t, -p, -c)';
  vietnamese: string;
  japaneseOn: string;
  summary: string;
  examples: {
    kanji: string;
    hanViet: string;
    on: string;
    meaning: string;
  }[];
}

export interface VocabItem {
  id: string;
  word: string;
  reading: string;
  meaning: string;
  hanViet?: string;
  morae: string[];
  /** 0 = Low, 1 = High per mora */
  pitch: (0 | 1)[];
  /** If true, pitch drops after the final mora (Odaka) */
  particleDrop?: boolean;
  pitchLabel: 'Heiban (Phẳng)' | 'Atamadaka (Đầu cao)' | 'Nakadaka (Giữa cao)' | 'Odaka (Đuôi cao)';
  sentenceJp: string;
  sentenceReading: string;
  sentenceVi: string;
}

export interface CommonMistake {
  title: string;
  wrong: string;
  right: string;
  why: string;
}

export interface GrammarPoint {
  id: string;
  pattern: string;
  title: string;
  summary: string;
  coreLogic: string;
  structure: string;
  examples: {
    jp: string;
    reading: string;
    vi: string;
  }[];
  commonMistake?: CommonMistake;
}

export interface LessonQuizItem {
  id: string;
  type: 'fill' | 'choice';
  prompt: string;
  promptSub?: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface Lesson {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  tag: string;
  vocab: VocabItem[];
  grammar: GrammarPoint[];
  quiz: LessonQuizItem[];
}

export interface FuriganaToken {
  text: string;
  furigana?: string;
}

export interface TadokuSentence {
  tokens: FuriganaToken[];
  plain: string;
  vi: string;
  note?: string;
}

export interface TadokuStory {
  id: string;
  level: 'Level 0 — Nhập môn' | 'Level 1 — Sơ cấp N5';
  titleJp: string;
  titleReading: string;
  titleVi: string;
  summary: string;
  wordCount: number;
  sentences: TadokuSentence[];
}

export type SrsCardType = 'kana' | 'kanji' | 'kanji-write' | 'vocab' | 'grammar';

export interface SrsCard {
  id: string;
  type: SrsCardType;
  front: string;
  frontSub?: string;
  back: string;
  backDetail?: string;
  audioText?: string;
  writeChar?: string;
  interval: number; // days
  easeFactor: number;
  repetitions: number;
  dueDate: string; // YYYY-MM-DD
  lastReviewed?: string;
}

export type BrushType = 'fude' | 'gel' | 'pencil';
export type WritingMode = 'guided' | 'recall' | 'sheet';
export type GradingStrictness = 'relaxed' | 'normal' | 'strict';

export interface TabletSettings {
  penOnly: boolean;
  handedness: 'right' | 'left';
  brushType: BrushType;
  strokeWidth: number;
  showGrid: boolean;
  showGhost: boolean;
  showStrokeNumbers: boolean;
  strictness: GradingStrictness;
}

export interface WritingRecord {
  bestScore: number;
  attempts: number;
  lastPracticed: string;
}

export interface UserProgress {
  hasEnteredWorkspace: boolean;
  theme: 'light' | 'dark';
  masteredKana: string[];
  masteredKanji: string[];
  completedLessons: string[];
  readStories: string[];
  writingRecords: Record<string, WritingRecord>;
  activityLog: Record<string, number>; // YYYY-MM-DD -> actions count
  srsCards: Record<string, SrsCard>;
  tabletSettings: TabletSettings;
}

export interface KanjiVGEntry {
  /** Array of SVG path 'd' strings in official stroke order (viewBox 0 0 109 109) */
  s: string[];
  /** Array of [x, y] stroke number positions */
  n: [number, number][];
}
