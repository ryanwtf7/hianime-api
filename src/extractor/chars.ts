import { load } from 'cheerio';
import { animeNumId, getHtml } from '../fetch.js';
import { validationError } from '../utils/errors.js';

export interface Character {
  name: string | null;
  id: string | null;
  imageUrl: string | null;
  role: string | null;
  voiceActors: VoiceActor[];
}

export interface VoiceActor {
  name: string | null;
  id: string | null;
  imageUrl: string | null;
  cast?: string | null;
}

export interface CharactersResponse {
  pageInfo?: {
    totalPages: number;
    currentPage: number;
    hasNextPage: boolean;
  };
  response: Character[];
}

const PAGE_SIZE = 12;

const idFromHref = (href: string | undefined, kind: 'character' | 'people'): string | null => {
  if (!href) return null;
  const m = href.match(new RegExp(`/${kind}/([^/?#]+)`));
  return m ? `${kind}:${m[1]}` : null;
};

/** Scrape characters from anime detail / ajax characters modal HTML. */
export const extractCharacters = (html: string): Character[] => {
  const $ = load(html);
  const modalItems = $('.char-list-wrap .bac-item');
  const root = modalItems.length
    ? modalItems
    : $('#modalVoiceActors .bac-item').length
      ? $('#modalVoiceActors .bac-item')
      : $('#characters-section .bac-item, #main-character-list .bac-item');

  const out: Character[] = [];
  root.each((_, el) => {
    const item = $(el);
    const charInfo = item.find('.per-info.ltr').first();
    const charLink = charInfo.find('a.pi-avatar, a.dynamic-name').first();
    const href = charLink.attr('href') || charInfo.find('a').first().attr('href');
    const nameEl = charInfo.find('.pi-name .dynamic-name, .pi-name a').first();
    const name =
      nameEl.attr('data-title') ||
      nameEl.attr('title') ||
      nameEl.text().trim() ||
      charInfo.find('img').attr('alt') ||
      null;
    const imageUrl =
      charInfo.find('img').attr('src') || charInfo.find('img').attr('data-src') || null;
    const role = charInfo.find('.pi-cast').first().text().trim() || null;

    const voiceActors: VoiceActor[] = [];
    const oldVaItems = item.find('.per-info.rtl');
    if (oldVaItems.length) {
      oldVaItems.each((__, vaEl) => {
        const va = $(vaEl);
        const vaHref =
          va.find('a.pi-avatar, a.dynamic-name').first().attr('href') || va.find('a').attr('href');
        voiceActors.push({
          name:
            va.find('.pi-name .dynamic-name').attr('data-title') ||
            va.find('.pi-name a').text().trim() ||
            va.find('img').attr('alt') ||
            null,
          id: idFromHref(vaHref, 'people'),
          imageUrl: va.find('img').attr('src') || va.find('img').attr('data-src') || null,
          cast: va.find('.pi-cast').text().trim() || null,
        });
      });
    } else {
      item.find('.per-info-xx .pix-list a.pi-avatar, .per-info-xx a.pi-avatar').each((__, vaEl) => {
        const va = $(vaEl);
        voiceActors.push({
          name: va.attr('data-name') || va.find('img').attr('alt') || null,
          id: idFromHref(va.attr('href'), 'people'),
          imageUrl: va.find('img').attr('src') || va.find('img').attr('data-src') || null,
          cast: va.attr('data-lang') || null,
        });
      });
    }

    if (!name && !href) return;
    out.push({
      name,
      id: idFromHref(href, 'character'),
      imageUrl,
      role,
      voiceActors,
    });
  });
  return out;
};

export const getCharacters = async (id: string, page = 1): Promise<CharactersResponse> => {
  let all: Character[] = [];
  const numericId = animeNumId(id);
  try {
    const result = await getHtml(`/ajax/characters?id=${encodeURIComponent(numericId)}&view=modal`);
    if (result.success && result.data) {
      let html = result.data;
      try {
        const parsed = JSON.parse(result.data) as { status?: number; result?: string };
        if (typeof parsed.result === 'string') html = parsed.result;
      } catch {
        // Plain HTML response fallback.
      }
      all = extractCharacters(html);
    }
  } catch {
    // Fall back to the detail page below.
  }

  if (all.length < 1) {
    const fallback = await getHtml(`/${id}`);
    if (fallback.success && fallback.data) {
      all = extractCharacters(fallback.data);
    }
  }
  if (all.length < 1) throw new validationError('characters not found');

  const totalPages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  const currentPage = Math.min(Math.max(page, 1), totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;

  return {
    pageInfo: {
      totalPages,
      currentPage,
      hasNextPage: currentPage < totalPages,
    },
    response: all.slice(start, start + PAGE_SIZE),
  };
};
