import { load } from 'cheerio';
import { animeNumId, siteAjax } from '../fetch.js';
import { validationError } from '../utils/errors.js';

export interface Episode {
  title: string | null;
  alternativeTitle: string | null;
  id: string | null;
  isFiller: boolean;
  episodeNumber: number;
  sub: boolean;
  dub: boolean;
}

export interface EpisodeJson {
  id?: string | number;
  number?: number;
  titles?: { en?: string; romaji?: string; ja?: string };
  title?: string | null;
  alternativeTitle?: string | null;
  sub?: boolean;
  dub?: boolean;
  filler?: boolean;
}

interface EpisodesAjaxResponse {
  success?: boolean;
  status?: number;
  result?: string;
  episodes?: EpisodeJson[];
}

export const extractEpisodesFromHtml = (html: string): Episode[] => {
  const $ = load(html);
  const out: Episode[] = [];
  $('.ssl-item').each((i, el) => {
    const a = $(el);
    const titleEl = a.find('.ep-name').first();
    const num = Number(a.attr('data-number')) || Number(a.find('.ssli-order').text()) || i + 1;
    const title =
      titleEl.attr('data-title') ||
      titleEl.attr('title') ||
      titleEl.text().trim() ||
      a.attr('title') ||
      null;
    const alternativeTitle =
      titleEl.attr('data-jname') || titleEl.attr('data-alternativeTitle') || null;
    out.push({
      title,
      alternativeTitle,
      id: a.attr('data-id') || null,
      isFiller: a.hasClass('ssl-item-filler') || a.find('.ssli-filler').length > 0,
      episodeNumber: num,
      sub: a.attr('data-sub') === '1',
      dub: a.attr('data-dub') === '1',
    });
  });
  return out;
};

export const extractEpisodes = (
  episodes: EpisodeJson[] | string | EpisodesAjaxResponse
): Episode[] => {
  if (typeof episodes === 'string') return extractEpisodesFromHtml(episodes);
  if (!Array.isArray(episodes)) {
    if (episodes && typeof episodes === 'object') {
      if (typeof episodes.result === 'string') return extractEpisodesFromHtml(episodes.result);
      if (Array.isArray(episodes.episodes)) {
        return extractEpisodes(episodes.episodes);
      }
    }
    return [];
  }
  return episodes.map((ep, i) => {
    const num = typeof ep.number === 'number' ? ep.number : i + 1;
    const title = ep.titles?.en || (typeof ep.title === 'string' ? ep.title : null) || null;
    const alternativeTitle =
      ep.titles?.romaji ||
      ep.titles?.ja ||
      (typeof ep.alternativeTitle === 'string' ? ep.alternativeTitle : null) ||
      null;
    return {
      title,
      alternativeTitle,
      id: ep.id !== undefined && ep.id !== null ? String(ep.id) : null,
      isFiller: Boolean(ep.filler),
      episodeNumber: num,
      sub: Boolean(ep.sub),
      dub: Boolean(ep.dub),
    };
  });
};

export const getEpisodes = async (id: string): Promise<Episode[]> => {
  let data: EpisodesAjaxResponse;
  try {
    data = await siteAjax<EpisodesAjaxResponse>(
      `/ajax/episodes?id=${encodeURIComponent(animeNumId(id))}`,
      `/watch/${id}`
    );
  } catch (err: unknown) {
    throw new validationError(err instanceof Error ? err.message : 'make sure the id is correct', {
      validIdEX: 'one-piece-12',
    });
  }
  if (data.status !== undefined && data.status !== 200) {
    throw new validationError('make sure the id is correct', { validIdEX: 'one-piece-12' });
  }
  if (typeof data.result === 'string') {
    return extractEpisodesFromHtml(data.result);
  }
  if (data.success === false || !Array.isArray(data.episodes)) {
    throw new validationError('make sure the id is correct', { validIdEX: 'one-piece-12' });
  }
  return extractEpisodes(data.episodes);
};
