import { Category, Song } from '../types';

export interface MassAutoSlotDefinition {
  key: string;
  label: string;
  shortLabel: string;
  categories: Category[];
}

export interface MassAutoSlotItem {
  slotId: string;
  slotKey: string;
  label: string;
  categories: Category[];
  songId: string | null;
}

export const MASS_AUTO_SLOTS: MassAutoSlotDefinition[] = [
  {
    key: 'entrada',
    label: 'Entrada',
    shortLabel: 'Entrada',
    categories: ['Entrada', 'Tempo do Advento'],
  },
  {
    key: 'ato-penitencial',
    label: 'Ato penitencial',
    shortLabel: 'Ato penit.',
    categories: ['Ato penitência', 'Perdão'],
  },
  {
    key: 'gloria',
    label: 'Glória',
    shortLabel: 'Glória',
    categories: ['Glória'],
  },
  {
    key: 'salmo',
    label: 'Salmo',
    shortLabel: 'Salmo',
    categories: ['Salmos'],
  },
  {
    key: 'aleluia',
    label: 'Aleluia',
    shortLabel: 'Aleluia',
    categories: ['Aleluia'],
  },
  {
    key: 'ofertorio',
    label: 'Ofertório',
    shortLabel: 'Ofertório',
    categories: ['Ofertório'],
  },
  {
    key: 'santo',
    label: 'Santo',
    shortLabel: 'Santo',
    categories: ['Santo'],
  },
  {
    key: 'cordeiro',
    label: 'Cordeiro',
    shortLabel: 'Cordeiro',
    categories: ['Cordeiro'],
  },
  {
    key: 'comunhao',
    label: 'Comunhão',
    shortLabel: 'Comunhão',
    categories: ['Comunhão'],
  },
  {
    key: 'final',
    label: 'Final',
    shortLabel: 'Final',
    categories: ['Final'],
  },
];

const HISTORY_STORAGE_KEY = 'cifras_auto_missa_history_v1';
const MAX_HISTORY_PER_SLOT = 5;

export function readAutoMissaHistory(): Record<string, string[]> {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveAutoMissaHistory(items: MassAutoSlotItem[]): void {
  try {
    const current = readAutoMissaHistory();
    for (const item of items) {
      if (!item.songId) continue;
      const prev = Array.isArray(current[item.slotKey]) ? current[item.slotKey] : [];
      const next = [item.songId, ...prev.filter((id) => id !== item.songId)].slice(
        0,
        MAX_HISTORY_PER_SLOT
      );
      current[item.slotKey] = next;
    }
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage quota errors
  }
}

function getSlotCandidates(
  categories: Category[],
  songs: Song[]
): { primary: Song[]; fallback: Song[] } {
  const primaryCat = categories[0];
  const fallbackCats = categories.slice(1);
  const primary = songs.filter((s) => s.category === primaryCat);
  const fallback =
    fallbackCats.length > 0
      ? songs.filter((s) => fallbackCats.includes(s.category))
      : [];
  return { primary, fallback };
}

export function pickSongForSlot(
  categories: Category[],
  songs: Song[],
  excludeIds: Set<string>,
  recentIds: string[] = []
): Song | null {
  const { primary, fallback } = getSlotCandidates(categories, songs);

  const pickFromPool = (pool: Song[]): Song | null => {
    const available = pool.filter((s) => !excludeIds.has(s.id));
    if (available.length === 0) return null;

    const fresh = available.filter((s) => !recentIds.includes(s.id));
    const target = fresh.length > 0 ? fresh : available;
    const idx = Math.floor(Math.random() * target.length);
    return target[idx] || null;
  };

  return (
    pickFromPool(primary) ||
    pickFromPool(fallback) ||
    // If every candidate is excluded (e.g. only 1 song in category), reuse it
    (primary.length > 0
      ? primary[Math.floor(Math.random() * primary.length)]
      : fallback.length > 0
      ? fallback[Math.floor(Math.random() * fallback.length)]
      : null)
  );
}

export function generateAutoMissaItems(songs: Song[]): MassAutoSlotItem[] {
  const history = readAutoMissaHistory();
  const usedIds = new Set<string>();

  return MASS_AUTO_SLOTS.map((slot) => {
    const recent = Array.isArray(history[slot.key]) ? history[slot.key] : [];
    const chosen = pickSongForSlot(slot.categories, songs, usedIds, recent);
    if (chosen) {
      usedIds.add(chosen.id);
    }
    return {
      slotId: `slot_${slot.key}`,
      slotKey: slot.key,
      label: slot.label,
      categories: slot.categories,
      songId: chosen ? chosen.id : null,
    };
  });
}

export function moveArrayItem<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return list;
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function getDefaultMassTitle(dateStr: string): string {
  if (!dateStr) return 'Missa';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return `Missa ${dateStr}`;
  const [y, m, d] = parts;
  const parsed = new Date(`${y}-${m}-${d}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return `Missa ${d}/${m}/${y}`;
  const weekday = parsed.toLocaleDateString('pt-BR', { weekday: 'long' });
  const capitalized = weekday.charAt(0).toUpperCase() + weekday.slice(1).split('-')[0];
  return `Missa de ${capitalized} (${d}/${m})`;
}

export function getTodayIsoLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCategoryCandidatesCount(categories: Category[], songs: Song[]): number {
  return songs.filter((s) => categories.includes(s.category)).length;
}
