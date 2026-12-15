import { load } from 'cheerio';

export interface Suggestion {
  title: string | null;
  alternativeTitle: string | null;
  poster: string | null;
  id: string | null;
  aired: string | null;
  type: string | null;
  duration: string | null;
}

export interface SuggestionJson {
  id?: string | number;
  slug?: string;
  title?: string;
  alternativeTitle?: string;
  titles?: { romaji?: string };
  poster?: string;
  images?: { poster?: string };
  year?: string | number;
  type?: string;
  duration?: string;
  jname_native?: string;
}

export interface SuggestionAjaxResponse {
  success?: boolean;
  status?: number;
  result?: string;
  response?: SuggestionJson[];
}

const extractSuggestionsHtml = (html: string): Suggestion[] => {
  const $ = load(html);
  const items: Suggestion[] = [];
  $('.nav-item').each((_, el) => {
    const link = $(el);
    if (link.hasClass('nav-bottom')) return;
    const href = link.attr('href') || '';
    if (!href || href.includes('/search?')) return;
    const titleEl = link.find('.film-name').first();
    const aliasEl = link.find('.alias-name').first();
    const img = link.find('.film-poster img, img.film-poster-img').first();
    const title =
      titleEl.text().trim() ||
      titleEl.attr('data-title') ||
      img.attr('alt') ||
      titleEl.attr('data-jname') ||
      null;
    const alternativeTitle = aliasEl.text().trim() || titleEl.attr('data-jname') || null;

    const meta = link
      .find('.film-infor span')
      .map((__, spanEl) => $(spanEl).text().trim())
      .get()
      .filter(Boolean);
    const typeItem = meta.find(t => /^(tv|tv[_ ]?short|movie|ova|ona|special|music|pv)$/i.test(t));
    const airedItem = meta.find(t => /^\d{4}$/.test(t));
    const durationItem = meta.find(t => /^\d+(?:\.\d+)?\s*(?:m|min|h|hr)$/i.test(t));

    items.push({
      title,
      alternativeTitle,
      poster: img.attr('src') || img.attr('data-src') || null,
      id: href.split('?')[0].split('/').filter(Boolean).pop() || null,
      aired: airedItem || null,
      type: typeItem || null,
      duration: durationItem || null,
    });
  });
  return items;
};

export const extractSuggestions = (json: SuggestionAjaxResponse): Suggestion[] => {
  if (json && typeof json.result === 'string') {
    return extractSuggestionsHtml(json.result);
  }
  const items = Array.isArray(json.response) ? json.response : [];
  return items.map(anime => ({
    title: anime.title || null,
    alternativeTitle: anime.alternativeTitle || anime.titles?.romaji || anime.jname_native || null,
    poster: anime.images?.poster || anime.poster || null,
    id: anime.slug || (anime.id !== undefined ? String(anime.id) : null),
    aired: anime.year !== undefined ? String(anime.year) : null,
    type: anime.type || null,
    duration: anime.duration || null,
  }));
};
