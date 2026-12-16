import { load } from 'cheerio';
import { siteAjax } from '../fetch.js';
import { validationError } from '../utils/errors.js';

export type ServerType = 'sub' | 'dub';

export interface ServerJson {
  serverId?: string;
  serverName?: string;
  index?: number;
}

export interface ServerPayload {
  sub?: ServerJson[];
  dub?: ServerJson[];
  raw?: ServerJson[];
  status?: number;
  result?: string;
  success?: boolean;
}

export interface ServerEntry {
  serverName: string | null;
  serverId: string | null;
  iframe: string;
}

export interface ServersResponse {
  episodeId: string;
  type: ServerType;
  servers: ServerEntry[];
}

const buildPlayerUrl = (base: string): string => {
  const useZanixQuery = base.includes('zanixcloud.blog');
  const sep = base.includes('?') ? '&' : '?';
  return useZanixQuery
    ? `${base}${sep}autoplay=0&skipintro=0&skipoutro=0`
    : `${base}${sep}k=1&autoPlay=0&skipIntro=0&skipOutro=0`;
};

const decodeEmbed = (value: string): string => {
  try {
    return Buffer.from(value, 'base64').toString('utf8').trim();
  } catch {
    return '';
  }
};

export const extractServersFromHtml = (
  html: string,
  episodeId: string,
  type: ServerType
): ServersResponse => {
  const $ = load(html);
  const servers: ServerEntry[] = [];
  $('.btn-server').each((_, el) => {
    const btn = $(el);
    let btnType = btn.attr('data-server-type');
    if (!btnType) {
      const blockClass = btn.closest('.ps_-block').attr('class') || '';
      btnType = blockClass.match(/ps_-block-(sub|dub|raw)\b/)?.[1];
    }
    if (btnType && btnType !== type) return;
    const base = decodeEmbed(btn.attr('data-embed') || '');
    if (!base) return;
    servers.push({
      serverName: btn.attr('data-server-name') || null,
      serverId: btn.attr('data-server-id') || null,
      iframe: buildPlayerUrl(base),
    });
  });
  return { episodeId, type, servers };
};

export const extractServers = (
  payload: ServerPayload | string,
  episodeId: string,
  type: ServerType
): ServersResponse => {
  if (typeof payload === 'string') {
    return extractServersFromHtml(payload, episodeId, type);
  }
  if (payload && typeof payload.result === 'string') {
    return extractServersFromHtml(payload.result, episodeId, type);
  }
  const list =
    (type === 'dub' ? payload.dub : type === 'sub' ? payload.sub : payload.raw) ||
    payload.sub ||
    [];
  return {
    episodeId,
    type,
    servers: list.map(entry => ({
      serverName: entry.serverName || null,
      serverId: entry.serverId || null,
      iframe: '',
    })),
  };
};

export const getServers = async (episodeId: string, type: ServerType): Promise<ServersResponse> => {
  let payload: ServerPayload;
  try {
    payload = await siteAjax<ServerPayload>(`/ajax/server?ep=${encodeURIComponent(episodeId)}`);
  } catch (err: unknown) {
    throw new validationError(
      err instanceof Error ? err.message : 'make sure the episodeId is correct'
    );
  }
  if (payload && payload.status !== undefined && payload.status !== 200) {
    throw new validationError('make sure the episodeId is correct');
  }
  if (payload && payload.success === false) {
    throw new validationError('make sure the episodeId is correct');
  }
  if (payload && typeof payload.result === 'string') {
    return extractServersFromHtml(payload.result, episodeId, type);
  }
  return { episodeId, type, servers: [] };
};
