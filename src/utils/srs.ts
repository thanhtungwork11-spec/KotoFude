import type { SrsCard, SrsCardType } from '../types';

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function createCard(params: {
  id: string;
  type: SrsCardType;
  front: string;
  frontSub?: string;
  back: string;
  backDetail?: string;
  audioText?: string;
  writeChar?: string;
}): SrsCard {
  return {
    ...params,
    interval: 0,
    easeFactor: 2.5,
    repetitions: 0,
    dueDate: getTodayIso(),
  };
}

/**
 * SM-2 Spaced Repetition rating:
 * 0 = Lại (Again) -> reset, review today / 1 day
 * 1 = Khó (Hard)  -> small step
 * 2 = Tốt (Good)  -> standard SM-2 progression
 * 3 = Dễ (Easy)   -> accelerated progression
 */
export function reviewSrsCard(card: SrsCard, rating: 0 | 1 | 2 | 3): SrsCard {
  const today = getTodayIso();
  const qualityMap = [1, 3, 4, 5];
  const q = qualityMap[rating];

  let repetitions = card.repetitions;
  let interval = card.interval;
  let easeFactor = card.easeFactor;

  if (rating === 0) {
    repetitions = 0;
    interval = 1;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
  } else {
    if (repetitions === 0) {
      interval = rating === 1 ? 1 : rating === 2 ? 1 : 4;
    } else if (repetitions === 1) {
      interval = rating === 1 ? 3 : rating === 2 ? 6 : 10;
    } else {
      const mult = rating === 1 ? 1.2 : rating === 3 ? easeFactor * 1.3 : easeFactor;
      interval = Math.max(1, Math.round(interval * mult));
    }
    repetitions += 1;
    easeFactor = Math.max(
      1.3,
      Math.round((easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))) * 100) / 100
    );
  }

  return {
    ...card,
    repetitions,
    interval,
    easeFactor,
    lastReviewed: today,
    dueDate: rating === 0 ? today : addDaysIso(today, interval),
  };
}

export function previewNextInterval(card: SrsCard, rating: 0 | 1 | 2 | 3): string {
  if (rating === 0) return 'Ôn lại ngay';
  const next = reviewSrsCard(card, rating);
  if (next.interval === 1) return '1 ngày';
  return `${next.interval} ngày`;
}

export function getDueCards(cards: Record<string, SrsCard>): SrsCard[] {
  const today = getTodayIso();
  return Object.values(cards)
    .filter((c) => c.dueDate <= today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}
