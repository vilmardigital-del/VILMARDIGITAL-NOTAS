import { ScrollSyncData, ScrollSyncKeyframe } from '../types';

const clamp = (val: number, min: number, max: number) => Math.min(max, Math.max(min, val));
const roundT = (t: number) => Math.round(Math.max(0, t) * 100) / 100;
const roundR = (r: number) => Math.round(clamp(r, 0, 1) * 10000) / 10000;

export const formatScrollSyncTime = (seconds: number): string => {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export const sanitizeScrollSyncOwnerKey = (raw?: string | null): string => {
  const cleaned = (raw || 'master')
    .trim()
    .replace(/[./[\]*~]/g, '_')
    .slice(0, 64);
  return cleaned || 'master';
};

export const appendScrollKeyframe = (
  keyframes: ScrollSyncKeyframe[],
  rawTSec: number,
  rawRatio: number,
  force = false
): boolean => {
  const t = roundT(rawTSec);
  const r = roundR(rawRatio);

  if (keyframes.length === 0) {
    keyframes.push({ t, r });
    return true;
  }

  const prev = keyframes[keyframes.length - 1];
  const deltaR = Math.abs(r - prev.r);
  const deltaT = t - prev.t;

  if (!force && deltaR < 0.0015) {
    return false;
  }

  // Throttle high-frequency scroll ticks unless it's a large jump
  if (!force && deltaT < 0.06 && deltaR < 0.04) {
    return false;
  }

  // Insert an anchor point when resuming after a pause so stationary parts stay completely still
  if (deltaT > 0.18 && deltaR >= 0.0015) {
    const anchorT = roundT(Math.max(prev.t + 0.01, t - 0.04));
    if (anchorT > prev.t && anchorT < t) {
      keyframes.push({ t: anchorT, r: prev.r });
    }
  }

  if (t <= keyframes[keyframes.length - 1].t) {
    keyframes[keyframes.length - 1] = { t: keyframes[keyframes.length - 1].t, r };
  } else {
    keyframes.push({ t, r });
  }
  return true;
};

const simplifyCollinearKeyframes = (
  points: ScrollSyncKeyframe[],
  epsilon: number
): ScrollSyncKeyframe[] => {
  if (points.length <= 2) return points;
  const result: ScrollSyncKeyframe[] = [points[0]];

  for (let i = 1; i < points.length - 1; i++) {
    const prev = result[result.length - 1];
    const curr = points[i];
    const next = points[i + 1];

    const dt = next.t - prev.t;
    if (dt <= 0.001) {
      continue;
    }

    const expectedR = prev.r + ((curr.t - prev.t) / dt) * (next.r - prev.r);
    const deviation = Math.abs(curr.r - expectedR);

    // Always keep exact plateau boundaries and direction reversals (e.g. scrolling back to top)
    const dirBefore = curr.r - prev.r;
    const dirAfter = next.r - curr.r;
    const isTurnOrPlateauBoundary =
      (Math.abs(dirBefore) < 0.0005 && Math.abs(dirAfter) >= 0.0015) ||
      (Math.abs(dirBefore) >= 0.0015 && Math.abs(dirAfter) < 0.0005) ||
      (dirBefore * dirAfter < 0);

    if (isTurnOrPlateauBoundary || deviation >= epsilon) {
      result.push(curr);
    }
  }

  result.push(points[points.length - 1]);
  return result;
};

export const finalizeScrollKeyframes = (
  rawKeyframes: ScrollSyncKeyframe[],
  totalDurationSec: number,
  finalRatio: number,
  maxPoints = 1800
): ScrollSyncKeyframe[] => {
  const copy = rawKeyframes.map((k) => ({ t: roundT(k.t), r: roundR(k.r) }));
  const endT = roundT(Math.max(0.1, totalDurationSec));
  const endR = roundR(finalRatio);

  if (copy.length === 0) {
    return [
      { t: 0, r: endR },
      { t: endT, r: endR },
    ];
  }

  const last = copy[copy.length - 1];
  if (endT > last.t) {
    if (Math.abs(endR - last.r) >= 0.0015 && endT - last.t > 0.18) {
      const anchorT = roundT(Math.max(last.t + 0.01, endT - 0.04));
      if (anchorT > last.t && anchorT < endT) {
        copy.push({ t: anchorT, r: last.r });
      }
    }
    copy.push({ t: endT, r: endR });
  }

  let simplified = simplifyCollinearKeyframes(copy, 0.0012);
  if (simplified.length > maxPoints) {
    simplified = simplifyCollinearKeyframes(simplified, 0.003);
  }
  if (simplified.length > maxPoints) {
    const step = (simplified.length - 1) / (maxPoints - 1);
    const downsampled: ScrollSyncKeyframe[] = [];
    for (let i = 0; i < maxPoints - 1; i++) {
      downsampled.push(simplified[Math.round(i * step)]);
    }
    downsampled.push(simplified[simplified.length - 1]);
    simplified = downsampled;
  }

  return simplified;
};

export const interpolateScrollRatio = (
  keyframes: ScrollSyncKeyframe[],
  tSec: number
): number => {
  if (!keyframes || keyframes.length === 0) return 0;
  if (tSec <= keyframes[0].t) return keyframes[0].r;
  const lastIdx = keyframes.length - 1;
  if (tSec >= keyframes[lastIdx].t) return keyframes[lastIdx].r;

  // Binary search for largest index lo where keyframes[lo].t <= tSec
  let lo = 0;
  let hi = lastIdx;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (keyframes[mid].t <= tSec) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const k0 = keyframes[lo];
  const k1 = keyframes[hi];
  const dt = k1.t - k0.t;
  if (dt <= 0.0001) return k1.r;

  const alpha = clamp((tSec - k0.t) / dt, 0, 1);
  return clamp(k0.r + alpha * (k1.r - k0.r), 0, 1);
};

export interface ScrollMovementCue {
  id: number;
  startTime: number;
  endTime: number;
  fromRatio: number;
  toRatio: number;
  direction: 'down' | 'up';
}

export const extractScrollMovementCues = (
  keyframes: ScrollSyncKeyframe[]
): ScrollMovementCue[] => {
  if (!keyframes || keyframes.length < 2) return [];

  const cues: ScrollMovementCue[] = [];
  let inMove = false;
  let moveStartT = 0;
  let moveEndT = 0;
  let moveFromR = keyframes[0].r;
  let moveToR = keyframes[0].r;
  let moveDir: 'down' | 'up' = 'down';

  const flushMove = () => {
    if (!inMove) return;
    if (Math.abs(moveToR - moveFromR) >= 0.008) {
      cues.push({
        id: cues.length + 1,
        startTime: roundT(moveStartT),
        endTime: roundT(Math.max(moveStartT + 0.1, moveEndT)),
        fromRatio: roundR(moveFromR),
        toRatio: roundR(moveToR),
        direction: moveDir,
      });
    }
    inMove = false;
  };

  for (let i = 1; i < keyframes.length; i++) {
    const prev = keyframes[i - 1];
    const curr = keyframes[i];
    const dt = curr.t - prev.t;
    const dr = curr.r - prev.r;
    const absDr = Math.abs(dr);

    const isMovingSegment = absDr >= 0.003;
    if (!isMovingSegment) {
      if (inMove && dt >= 0.35) {
        flushMove();
      } else if (inMove) {
        moveEndT = curr.t;
      }
      continue;
    }

    const segDir: 'down' | 'up' = dr >= 0 ? 'down' : 'up';

    if (!inMove) {
      inMove = true;
      moveStartT = prev.t;
      moveEndT = curr.t;
      moveFromR = prev.r;
      moveToR = curr.r;
      moveDir = segDir;
    } else if (segDir !== moveDir || prev.t - moveEndT >= 0.35) {
      flushMove();
      inMove = true;
      moveStartT = prev.t;
      moveEndT = curr.t;
      moveFromR = prev.r;
      moveToR = curr.r;
      moveDir = segDir;
    } else {
      moveEndT = curr.t;
      moveToR = curr.r;
    }
  }

  flushMove();
  return cues;
};

const LOCAL_SCROLL_SYNC_PREFIX = 'cifras_scroll_sync_v1_';

export const readLocalScrollSync = (songId: string): ScrollSyncData | null => {
  if (!songId) return null;
  try {
    const raw = localStorage.getItem(`${LOCAL_SCROLL_SYNC_PREFIX}${songId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ScrollSyncData;
    if (!parsed || !Array.isArray(parsed.keyframes) || parsed.keyframes.length === 0) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

export const writeLocalScrollSync = (
  songId: string,
  data: ScrollSyncData | null
): void => {
  if (!songId) return;
  try {
    const key = `${LOCAL_SCROLL_SYNC_PREFIX}${songId}`;
    if (!data) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(data));
    }
  } catch {
    // ignore storage quota errors
  }
};
