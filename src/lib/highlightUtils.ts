import { HighlightColorKey, SongHighlightsMap } from '../types';

export interface HighlightColorOption {
  key: HighlightColorKey;
  label: string;
  swatchClass: string;
  lineClass: string;
}

export const HIGHLIGHT_COLORS: HighlightColorOption[] = [
  {
    key: 'yellow',
    label: 'Amarelo',
    swatchClass: 'bg-yellow-300 border-yellow-500',
    lineClass: 'bg-yellow-200/80 border-l-4 border-yellow-500 rounded-md px-2'
  },
  {
    key: 'green',
    label: 'Verde',
    swatchClass: 'bg-emerald-300 border-emerald-500',
    lineClass: 'bg-emerald-200/75 border-l-4 border-emerald-500 rounded-md px-2'
  },
  {
    key: 'blue',
    label: 'Azul',
    swatchClass: 'bg-sky-300 border-sky-500',
    lineClass: 'bg-sky-200/75 border-l-4 border-sky-500 rounded-md px-2'
  },
  {
    key: 'pink',
    label: 'Rosa',
    swatchClass: 'bg-pink-300 border-pink-500',
    lineClass: 'bg-pink-200/75 border-l-4 border-pink-500 rounded-md px-2'
  },
  {
    key: 'purple',
    label: 'Roxo',
    swatchClass: 'bg-purple-300 border-purple-500',
    lineClass: 'bg-purple-200/75 border-l-4 border-purple-500 rounded-md px-2'
  },
  {
    key: 'orange',
    label: 'Laranja',
    swatchClass: 'bg-orange-300 border-orange-500',
    lineClass: 'bg-orange-200/75 border-l-4 border-orange-500 rounded-md px-2'
  }
];

export const HIGHLIGHT_COLOR_MAP: Record<HighlightColorKey, HighlightColorOption> =
  HIGHLIGHT_COLORS.reduce((acc, opt) => {
    acc[opt.key] = opt;
    return acc;
  }, {} as Record<HighlightColorKey, HighlightColorOption>);

const LOCAL_HIGHLIGHTS_PREFIX = 'song_line_highlights_v1_';

export const readLocalSongHighlights = (songId: string): SongHighlightsMap | null => {
  try {
    const raw = localStorage.getItem(`${LOCAL_HIGHLIGHTS_PREFIX}${songId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return sanitizeHighlightsMap(parsed);
  } catch {
    return null;
  }
};

export const writeLocalSongHighlights = (songId: string, highlights: SongHighlightsMap | null) => {
  try {
    const key = `${LOCAL_HIGHLIGHTS_PREFIX}${songId}`;
    if (!highlights || Object.keys(highlights).length === 0) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(sanitizeHighlightsMap(highlights)));
    }
  } catch {
    // Ignore storage quota errors
  }
};

export const sanitizeHighlightsMap = (input: Record<string, any> | null | undefined): SongHighlightsMap => {
  const result: SongHighlightsMap = {};
  if (!input || typeof input !== 'object') return result;
  for (const [k, v] of Object.entries(input)) {
    if (/^\d+$/.test(k) && typeof v === 'string' && v in HIGHLIGHT_COLOR_MAP) {
      result[k] = v as HighlightColorKey;
    }
  }
  return result;
};

const stripTags = (line: string) => line.replace(/<[^>]*>/g, '').trim();

export const isChorusHeaderLine = (line: string): boolean => {
  const plain = stripTags(line);
  if (!plain) return false;
  return /^\[.*(?:refr[aã]o|coro|bis).*\]$/i.test(plain) ||
    /^(?:refr[aã]o|coro)\s*[:\-]?$/i.test(plain);
};

export const isAnySectionHeaderLine = (line: string): boolean => {
  const plain = stripTags(line);
  if (!plain) return false;
  return /^\[[^\]]+\]$/.test(plain) || /^Tom:\s*[A-G]/i.test(plain);
};

export const findSectionLineIndices = (lines: string[], startIndex: number): number[] => {
  const indices: number[] = [];
  for (let i = startIndex; i < lines.length; i++) {
    const plain = stripTags(lines[i]);
    if (i > startIndex && (plain.length === 0 || isAnySectionHeaderLine(lines[i]))) {
      break;
    }
    if (plain.length > 0) {
      indices.push(i);
    }
  }
  return indices;
};

export const findAllChorusLineIndices = (lines: string[]): number[] => {
  const indices: number[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (isChorusHeaderLine(lines[i])) {
      indices.push(...findSectionLineIndices(lines, i));
    }
  }
  return Array.from(new Set(indices));
};
