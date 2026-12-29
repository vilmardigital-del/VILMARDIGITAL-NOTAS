export interface YoutubeSearchCandidate {
  id: string;
  title: string;
  channel: string;
  duration?: string;
  views?: string;
  thumbnail?: string;
  url: string;
}

export interface YoutubeMatchResult {
  url: string;
  title: string;
  channel: string;
}

const YOUTUBE_ID_REGEX =
  /^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|v\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})(?:[?&#/].*)?$/i;

export function extractYoutubeId(url?: string | null): string | null {
  if (!url) return null;
  const match = url.trim().match(YOUTUBE_ID_REGEX);
  return match ? match[1] : null;
}

function normalizeText(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pickBestCandidate(
  videos: YoutubeSearchCandidate[],
  songTitle: string,
  artist?: string
): YoutubeSearchCandidate | null {
  if (!Array.isArray(videos) || videos.length === 0) return null;

  const titleWithoutGenericParens = songTitle
    .replace(/\(\s*novo\s+missal\s*\)/gi, ' ')
    .replace(/[()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const titleCore = songTitle.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim() || titleWithoutGenericParens;
  const titleNorm = normalizeText(titleCore);
  const fullTitleNorm = normalizeText(titleWithoutGenericParens);
  const titleWords = titleNorm.split(' ').filter((w) => w.length >= 2);
  const artistNorm = normalizeText(artist || '');

  let best: YoutubeSearchCandidate | null = null;
  let bestScore = -Infinity;

  for (let i = 0; i < videos.length; i++) {
    const v = videos[i];
    if (!v || !v.url || !extractYoutubeId(v.url)) continue;

    const vt = normalizeText(v.title || '');
    const vc = normalizeText(v.channel || '');

    let score = Math.max(0, 12 - i) * 1.5;

    let matched = 0;
    for (const w of titleWords) {
      if (vt.includes(w)) matched++;
    }
    const ratio = titleWords.length > 0 ? matched / titleWords.length : 0;
    score += ratio * 60;

    if (titleNorm && vt.includes(titleNorm)) {
      score += 30;
    } else if (fullTitleNorm && vt.includes(fullTitleNorm)) {
      score += 25;
    }

    if (artistNorm && (vt.includes(artistNorm) || vc.includes(artistNorm))) {
      score += 22;
    }

    if (/\b(1 hora|2 horas|3 horas|coletanea|compilacao|melhores|pot pourri|medley|live completa|santa missa completa|homilia|pregacao)\b/.test(vt)) {
      score -= 45;
    }

    if (/\b(cifra|letra|clipe|oficial|audio|topic|cantado)\b/.test(vt) || vc.includes('topic')) {
      score += 8;
    }

    if (score > bestScore) {
      bestScore = score;
      best = v;
    }
  }

  return best;
}

async function queryYoutubeApi(queryText: string): Promise<YoutubeSearchCandidate[]> {
  try {
    const response = await fetch(`/api/youtube-search?q=${encodeURIComponent(queryText)}`);
    if (!response.ok) return [];
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return [];
    const data = JSON.parse(await response.text());
    if (!data?.success || !Array.isArray(data.videos)) return [];
    return data.videos;
  } catch {
    return [];
  }
}

export async function findYoutubeVideoForSong(song: {
  title: string;
  artist?: string;
  category?: string;
}): Promise<YoutubeMatchResult | null> {
  const rawTitle = (song.title || '').trim();
  if (!rawTitle) return null;

  const cleanTitleForQuery = rawTitle
    .replace(/\(\s*novo\s+missal\s*\)/gi, ' ')
    .replace(/[()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || rawTitle;

  const artistPart = (song.artist || '').trim();
  const isSalmo = song.category === 'Salmos' || /^salmo\b/i.test(cleanTitleForQuery);
  const contextSuffix = isSalmo ? 'salmo cantado' : 'música católica';

  const primaryQuery = [cleanTitleForQuery, artistPart, contextSuffix].filter(Boolean).join(' ').trim();
  let candidates = await queryYoutubeApi(primaryQuery);

  if (candidates.length === 0) {
    const fallbackQuery = [cleanTitleForQuery, artistPart].filter(Boolean).join(' ').trim();
    if (fallbackQuery !== primaryQuery) {
      candidates = await queryYoutubeApi(fallbackQuery);
    }
  }

  const best = pickBestCandidate(candidates, rawTitle, artistPart);
  if (!best) return null;

  const videoId = extractYoutubeId(best.url) || (best.id && /^[a-zA-Z0-9_-]{11}$/.test(best.id) ? best.id : null);
  if (!videoId) return null;

  return {
    url: `https://www.youtube.com/watch?v=${videoId}`,
    title: best.title,
    channel: best.channel
  };
}
