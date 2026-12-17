import type { UserProgress, SrsCard } from '../types';
import { createCard, getTodayIso } from './srs';

const STORAGE_KEY = 'kotofude_progress_v1';

function buildStarterSrsCards(): Record<string, SrsCard> {
  const starters: SrsCard[] = [
    createCard({
      id: 'kana:あ',
      type: 'kana',
      front: 'あ',
      frontSub: 'Hiragana',
      back: 'a',
      backDetail: 'Quả táo (Apple) có cuống chữ thập — hàng nguyên âm A.',
      audioText: 'あ',
      writeChar: 'あ',
    }),
    createCard({
      id: 'kana:い',
      type: 'kana',
      front: 'い',
      frontSub: 'Hiragana',
      back: 'i',
      backDetail: 'Hai con lươn đứng cạnh nhau (nét trái dài có móc, nét phải ngắn).',
      audioText: 'い',
      writeChar: 'い',
    }),
    createCard({
      id: 'kana:シ',
      type: 'kana',
      front: 'シ',
      frontSub: 'Katakana (Dễ nhầm với ツ)',
      back: 'shi',
      backDetail: '2 chấm xếp DỌC bên trái + nét 3 HẤT TỪ DƯỚI LÊN.',
      audioText: 'し',
      writeChar: 'シ',
    }),
    createCard({
      id: 'kana:ツ',
      type: 'kana',
      front: 'ツ',
      frontSub: 'Katakana (Dễ nhầm với シ)',
      back: 'tsu',
      backDetail: '2 chấm xếp NGANG trên đỉnh + nét 3 KÉO TỪ TRÊN XUỐNG.',
      audioText: 'つ',
      writeChar: 'ツ',
    }),
    createCard({
      id: 'kanji:日',
      type: 'kanji',
      front: '日',
      frontSub: 'Kanji N5 • 4 nét',
      back: 'NHẬT — Ngày, mặt trời',
      backDetail: 'On: ニチ・ジツ | Kun: ひ・か | VD: 日本 (にほん - Nhật Bản)',
      audioText: 'にほん',
      writeChar: '日',
    }),
    createCard({
      id: 'kanji-write:山',
      type: 'kanji-write',
      front: 'SƠN — Ngọn núi (やま)',
      frontSub: 'Thử viết Kanji từ trí nhớ',
      back: '山',
      backDetail: '3 nét: viết nét sổ giữa trước, rồi nét gập trái-đáy, cuối cùng nét sổ phải.',
      audioText: 'やま',
      writeChar: '山',
    }),
    createCard({
      id: 'vocab:v1-2',
      type: 'vocab',
      front: '学生',
      frontSub: 'HỌC SINH • Bài 1',
      back: 'がくせい — Học sinh, sinh viên',
      backDetail: '私は大学の学生です。(Tôi là sinh viên đại học.)',
      audioText: 'がくせい',
    }),
    createCard({
      id: 'grammar:g1-1',
      type: 'grammar',
      front: 'N1 は N2 です',
      frontSub: 'Ngữ pháp Bài 1',
      back: 'Khẳng định danh từ (Chủ đề là gì)',
      backDetail: 'は đọc là "wa", đánh dấu CHỦ ĐỀ câu. Phủ định: じゃありません.',
      audioText: 'わたしはがくせいです',
    }),
  ];

  const map: Record<string, SrsCard> = {};
  for (const c of starters) map[c.id] = c;
  return map;
}

export function getDefaultProgress(): UserProgress {
  return {
    hasEnteredWorkspace: false,
    theme: 'light',
    masteredKana: [],
    masteredKanji: [],
    completedLessons: [],
    readStories: [],
    writingRecords: {},
    activityLog: {},
    srsCards: buildStarterSrsCards(),
    tabletSettings: {
      penOnly: false,
      handedness: 'right',
      brushType: 'fude',
      strokeWidth: 14,
      showGrid: true,
      showGhost: true,
      showStrokeNumbers: true,
      strictness: 'normal',
    },
  };
}

export function loadProgress(): UserProgress {
  const def = getDefaultProgress();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return {
      ...def,
      ...parsed,
      tabletSettings: {
        ...def.tabletSettings,
        ...(parsed.tabletSettings || {}),
      },
      srsCards: parsed.srsCards && Object.keys(parsed.srsCards).length > 0 ? parsed.srsCards : def.srsCards,
    };
  } catch {
    return def;
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    localStorage.setItem('kotofude_theme', progress.theme);
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function recordActivity(progress: UserProgress, amount: number = 1): UserProgress {
  const today = getTodayIso();
  const prev = progress.activityLog[today] || 0;
  return {
    ...progress,
    activityLog: {
      ...progress.activityLog,
      [today]: prev + amount,
    },
  };
}

export function exportProgressJson(progress: UserProgress): string {
  return JSON.stringify(
    {
      app: 'KotoFude',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: progress,
    },
    null,
    2
  );
}

export function parseImportedProgress(jsonText: string): UserProgress | null {
  try {
    const obj = JSON.parse(jsonText);
    const data = obj?.data ?? obj;
    if (!data || typeof data !== 'object') return null;
    const def = getDefaultProgress();
    return {
      ...def,
      ...data,
      tabletSettings: {
        ...def.tabletSettings,
        ...(data.tabletSettings || {}),
      },
    };
  } catch {
    return null;
  }
}
