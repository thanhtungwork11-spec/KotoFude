import type { GradingStrictness } from '../types';

export interface Point2D {
  x: number;
  y: number;
  pressure?: number;
}

export interface StrokeGradeResult {
  passed: boolean;
  score: number; // 0..100
  feedback: string;
  reason: 'ok' | 'short' | 'direction' | 'start' | 'shape';
}

const SAMPLE_COUNT = 32;
let sharedSvgNS: SVGSVGElement | null = null;
const sampledPathCache = new Map<string, Point2D[]>();

function ensureHiddenSvg(): SVGSVGElement {
  if (sharedSvgNS) return sharedSvgNS;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 109 109');
  svg.style.position = 'fixed';
  svg.style.left = '-9999px';
  svg.style.top = '-9999px';
  svg.style.width = '109px';
  svg.style.height = '109px';
  svg.style.pointerEvents = 'none';
  svg.style.opacity = '0';
  document.body.appendChild(svg);
  sharedSvgNS = svg;
  return svg;
}

/**
 * Sample N evenly spaced points in 0..109 KanjiVG coordinates along an SVG path d string.
 */
export function sampleKanjiVGPath(pathD: string, count: number = SAMPLE_COUNT): Point2D[] {
  const key = `${pathD}|${count}`;
  const cached = sampledPathCache.get(key);
  if (cached) return cached;

  const svg = ensureHiddenSvg();
  const pathEl = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  pathEl.setAttribute('d', pathD);
  svg.appendChild(pathEl);

  const totalLen = pathEl.getTotalLength();
  const pts: Point2D[] = [];
  if (totalLen <= 0.001) {
    const p = pathEl.getPointAtLength(0);
    for (let i = 0; i < count; i++) pts.push({ x: p.x, y: p.y });
  } else {
    for (let i = 0; i < count; i++) {
      const p = pathEl.getPointAtLength((totalLen * i) / (count - 1));
      pts.push({ x: p.x, y: p.y });
    }
  }

  svg.removeChild(pathEl);
  sampledPathCache.set(key, pts);
  return pts;
}

export function polylineLength(pts: Point2D[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return len;
}

export function resamplePolyline(pts: Point2D[], count: number = SAMPLE_COUNT): Point2D[] {
  if (pts.length === 0) return [];
  if (pts.length === 1) return Array.from({ length: count }, () => ({ ...pts[0] }));

  const total = polylineLength(pts);
  if (total < 0.001) return Array.from({ length: count }, () => ({ ...pts[0] }));

  const step = total / (count - 1);
  const out: Point2D[] = [{ x: pts[0].x, y: pts[0].y }];
  let accum = 0;
  let i = 1;
  let prev = pts[0];

  while (i < pts.length && out.length < count) {
    const curr = pts[i];
    const seg = Math.hypot(curr.x - prev.x, curr.y - prev.y);
    if (accum + seg >= step) {
      const t = (step - accum) / Math.max(seg, 1e-6);
      const nx = prev.x + t * (curr.x - prev.x);
      const ny = prev.y + t * (curr.y - prev.y);
      const np = { x: nx, y: ny };
      out.push(np);
      prev = np;
      accum = 0;
    } else {
      accum += seg;
      prev = curr;
      i++;
    }
  }

  while (out.length < count) {
    const last = pts[pts.length - 1];
    out.push({ x: last.x, y: last.y });
  }
  return out;
}

function dist(a: Point2D, b: Point2D): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Evaluate a single user stroke (normalized to 0..109 space) against a KanjiVG reference stroke.
 */
export function gradeSingleStroke(
  userPtsNormalized: Point2D[],
  refPathD: string,
  strictness: GradingStrictness = 'normal'
): StrokeGradeResult {
  const refPts = sampleKanjiVGPath(refPathD, SAMPLE_COUNT);
  const refLen = polylineLength(refPts);
  const userLen = polylineLength(userPtsNormalized);

  // Reject tiny accidental taps unless reference stroke itself is a dot
  if (userLen < Math.min(4.5, refLen * 0.25)) {
    return {
      passed: false,
      score: 15,
      reason: 'short',
      feedback: 'Nét quá ngắn — hãy kéo dứt khoát hết đường mẫu.',
    };
  }

  const uPts = resamplePolyline(userPtsNormalized, SAMPLE_COUNT);

  // Compare forward vs reversed alignment to detect backward strokes!
  let forwardMean = 0;
  let reverseMean = 0;
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    forwardMean += dist(uPts[i], refPts[i]);
    reverseMean += dist(uPts[SAMPLE_COUNT - 1 - i], refPts[i]);
  }
  forwardMean /= SAMPLE_COUNT;
  reverseMean /= SAMPLE_COUNT;

  const startDist = dist(uPts[0], refPts[0]);
  const endDist = dist(uPts[SAMPLE_COUNT - 1], refPts[SAMPLE_COUNT - 1]);

  // Overall start-to-end vector cosine similarity (skip for closed loops where ref start≈end)
  const refVecX = refPts[SAMPLE_COUNT - 1].x - refPts[0].x;
  const refVecY = refPts[SAMPLE_COUNT - 1].y - refPts[0].y;
  const refChord = Math.hypot(refVecX, refVecY);
  const uVecX = uPts[SAMPLE_COUNT - 1].x - uPts[0].x;
  const uVecY = uPts[SAMPLE_COUNT - 1].y - uPts[0].y;
  const uChord = Math.hypot(uVecX, uVecY);

  let dirCos = 1;
  if (refChord > 8 && uChord > 5) {
    dirCos = (refVecX * uVecX + refVecY * uVecY) / (refChord * uChord);
  }

  // Detect clearly backwards stroke
  const isBackward =
    (refChord > 10 && dirCos < -0.25) ||
    (refLen > 14 && reverseMean + 6 < forwardMean && startDist > 22);

  if (isBackward) {
    return {
      passed: false,
      score: 25,
      reason: 'direction',
      feedback: 'Ngược chiều nét! Hãy bắt đầu từ chấm đỏ đánh số và đi theo mũi tên.',
    };
  }

  // Strictness thresholds (in 0..109 KanjiVG canvas units)
  const limits =
    strictness === 'strict'
      ? { maxMean: 13.5, maxStart: 19, maxEnd: 21 }
      : strictness === 'relaxed'
        ? { maxMean: 26, maxStart: 32, maxEnd: 35 }
        : { maxMean: 19.5, maxStart: 25, maxEnd: 28 };

  const rawScore = Math.max(
    0,
    Math.min(100, Math.round(100 - forwardMean * 2.4 - Math.max(0, startDist - 8) * 0.7))
  );

  if (startDist > limits.maxStart) {
    return {
      passed: false,
      score: Math.min(rawScore, 62),
      reason: 'start',
      feedback: 'Điểm đặt bút hơi lệch — đặt bút gần chấm tròn đánh số của nét này.',
    };
  }

  if (forwardMean > limits.maxMean || endDist > limits.maxEnd) {
    return {
      passed: false,
      score: Math.min(rawScore, 68),
      reason: 'shape',
      feedback: 'Dáng nét chưa khớp mẫu — thử bám sát đường hướng dẫn hơn một chút.',
    };
  }

  const praise =
    rawScore >= 90
      ? 'Xuất sắc! Nét rất chuẩn.'
      : rawScore >= 78
        ? 'Rất tốt! Đúng hướng và tỷ lệ.'
        : 'Đạt chuẩn! Sang nét tiếp theo.';

  return {
    passed: true,
    score: Math.max(70, rawScore),
    reason: 'ok',
    feedback: praise,
  };
}

/**
 * Evaluate a full character drawn in Recall (Memory) mode against all KanjiVG strokes.
 */
export function gradeWholeCharacter(
  userStrokesNormalized: Point2D[][],
  refPaths: string[],
  strictness: GradingStrictness = 'normal'
): { score: number; feedback: string; strokeResults: StrokeGradeResult[] } {
  if (userStrokesNormalized.length === 0) {
    return {
      score: 0,
      feedback: 'Bạn chưa viết nét nào lên giấy.',
      strokeResults: [],
    };
  }

  const strokeResults: StrokeGradeResult[] = [];
  const pairs = Math.min(userStrokesNormalized.length, refPaths.length);

  let sum = 0;
  for (let i = 0; i < pairs; i++) {
    const res = gradeSingleStroke(userStrokesNormalized[i], refPaths[i], strictness);
    strokeResults.push(res);
    sum += res.score;
  }

  const countDiff = Math.abs(userStrokesNormalized.length - refPaths.length);
  const baseAvg = pairs > 0 ? sum / refPaths.length : 0;
  const penalty = countDiff * 14;
  const finalScore = Math.max(5, Math.min(100, Math.round(baseAvg - penalty)));

  let feedback = '';
  if (countDiff > 0) {
    feedback = `Số nét chưa khớp (bạn viết ${userStrokesNormalized.length} nét, chữ chuẩn có ${refPaths.length} nét). Xem nét mẫu màu đỏ để đối chiếu nhé!`;
  } else if (finalScore >= 85) {
    feedback = 'Tuyệt vời! Đúng số nét, đúng thứ tự và cân đối trên ô giấy.';
  } else if (finalScore >= 68) {
    feedback = 'Khá tốt! Đúng số nét, bạn xem lại các nét màu đỏ để cân chỉnh tỷ lệ đẹp hơn.';
  } else {
    feedback = 'Thứ tự hoặc hướng vài nét chưa chuẩn. Hãy đối chiếu với nét mẫu màu đỏ và viết lại 1 lần nữa!';
  }

  return { score: finalScore, feedback, strokeResults };
}
