import { load } from 'cheerio';

export interface ScheduledAnime {
  title: string | null;
  alternativeTitle: string | null;
  id: string | null;
  time: string | null;
  episode: number | null;
}

export type ScheduleJson = ZangetsuScheduleJson;

export interface ZangetsuScheduleJson {
  id?: string | number;
  slug?: string;
  title?: string;
  name?: string;
  alternativeTitle?: string;
  episode?: number;
  episodes?: { sub?: number; dub?: number; eps?: number };
  time?: string;
}

const extractScheduleHtml = (html: string): ScheduledAnime[] => {
  const $ = load(html);
  const items: ScheduledAnime[] = [];
  $('li').each((_, el) => {
    const link = $(el).find('a.tsl-link, a').first();
    if (!link.length) return;
    const titleEl = link.find('.film-name');
    const href = link.attr('href') || '';
    const id = href.split('?')[0].split('/').filter(Boolean).pop() || null;
    const episodeText = link.find('.fd-play').text().trim() || link.text();
    const epMatch = episodeText.match(/Episode\s+(\d+)/i);
    items.push({
      title:
        titleEl.attr('data-title') || titleEl.text().trim() || titleEl.attr('data-jname') || null,
      alternativeTitle: titleEl.attr('data-jname') || null,
      id,
      time: link.find('.time').text().trim() || null,
      episode: epMatch ? Number(epMatch[1]) : null,
    });
  });
  return items;
};

export const extractSchedule = (input: unknown): ScheduledAnime[] => {
  if (typeof input === 'string') return extractScheduleHtml(input);
  if (Array.isArray(input)) {
    return input.map(item => {
      const it = (item || {}) as ZangetsuScheduleJson;
      return {
        title: it.title || it.name || null,
        alternativeTitle: it.alternativeTitle || null,
        id: it.slug || (it.id !== undefined && it.id !== null ? String(it.id) : null),
        time: it.time || null,
        episode: typeof it.episode === 'number' ? it.episode : null,
      };
    });
  }
  if (input && typeof input === 'object') {
    const obj = input as Record<string, unknown>;
    if (typeof obj.result === 'string') return extractScheduleHtml(obj.result);
  }
  return [];
};
