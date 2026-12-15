import { load } from 'cheerio';

export interface NextEpisodeScheduleJson {
  success?: boolean;
  status?: number;
  result?: string;
  episode?: number;
  airing_at_iso?: string;
  airingAt?: string;
  timeUntilAiring?: number;
}

export interface NextEpisodeSchedule {
  episode: number | null;
  airingAt: string | null;
  timeUntilAiring: number | null;
}

const extractFromHtml = (html: string): NextEpisodeSchedule | null => {
  const $ = load(html);
  const el = $('.schedule-next').first();
  if (!el.length) return null;
  const episodeText = el.attr('data-ep');
  const episode = episodeText !== undefined ? Number(episodeText) : NaN;
  const airingAt = el.attr('data-airing') || el.attr('data-airing-at') || null;
  if (!Number.isFinite(episode) || !airingAt) return null;
  const airingMs = Date.parse(airingAt);
  const timeUntilAiring = Number.isFinite(airingMs)
    ? Math.max(0, Math.floor((airingMs - Date.now()) / 1000))
    : null;
  return {
    episode,
    airingAt,
    timeUntilAiring,
  };
};

export const extractNextEpisodeSchedule = (
  json: NextEpisodeScheduleJson
): NextEpisodeSchedule | null => {
  if (json && typeof json.result === 'string') {
    return extractFromHtml(json.result);
  }
  if (!json || typeof json.episode !== 'number') return null;
  const airingAt = json.airing_at_iso || json.airingAt || null;
  let timeUntilAiring = typeof json.timeUntilAiring === 'number' ? json.timeUntilAiring : null;
  if (timeUntilAiring === null && airingAt) {
    const airingMs = Date.parse(airingAt);
    if (Number.isFinite(airingMs)) {
      timeUntilAiring = Math.max(0, Math.floor((airingMs - Date.now()) / 1000));
    }
  }
  return {
    episode: json.episode,
    airingAt,
    timeUntilAiring,
  };
};
