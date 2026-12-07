'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { API_BASE } from '@/lib/api';
import type { DetailData, Episode, ServerEntry } from '@/lib/types';
import { getHistoryFor, saveHistory } from '@/lib/storage';
import { ChevronLeftIcon, ChevronRightIcon, LightOffIcon, PlayIcon, StarIcon } from './Icons';

interface Props {
  id: string;
  initialEpisode: number | null;
}

type StreamType = 'sub' | 'dub';

export default function WatchClient({ id, initialEpisode }: Props) {
  const [detail, setDetail] = useState<DetailData | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [activeEp, setActiveEp] = useState<number | null>(null);
  const [type, setType] = useState<StreamType>('sub');
  const [servers, setServers] = useState<ServerEntry[]>([]);
  const [serverIndex, setServerIndex] = useState(0);
  const [loadingServers, setLoadingServers] = useState(false);
  const [lightOff, setLightOff] = useState(false);
  const [query, setQuery] = useState('');
  const [chunkStart, setChunkStart] = useState(1);
  const [loading, setLoading] = useState(true);
  const playerRef = useRef<HTMLDivElement>(null);

  // Load the anime detail + episode list once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [detailRes, episodesRes] = await Promise.all([
        fetch(`${API_BASE}/api/v2/anime/${encodeURIComponent(id)}`, { cache: 'no-store' })
          .then(res => (res.ok ? res.json() : null))
          .catch(() => null),
        fetch(`${API_BASE}/api/v2/episodes/${encodeURIComponent(id)}`, { cache: 'no-store' })
          .then(res => (res.ok ? res.json() : null))
          .catch(() => null),
      ]);
      if (cancelled) return;

      const nextDetail = (detailRes?.success ? detailRes.data : null) as DetailData | null;
      const nextEpisodes = (episodesRes?.success ? episodesRes.data : null) as Episode[] | null;

      if (nextDetail) setDetail(nextDetail);
      if (nextEpisodes?.length) {
        setEpisodes([...nextEpisodes].sort((a, b) => a.episodeNumber - b.episodeNumber));
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Decide which episode to open: explicit ?ep=, then local history, then ep 1.
  useEffect(() => {
    if (!episodes.length || activeEp !== null) return;
    const history = getHistoryFor(id);
    const candidates = [initialEpisode, history?.episodeNumber, 1].filter(
      (value): value is number => typeof value === 'number' && value > 0
    );
    const match = candidates.find(number => episodes.some(ep => ep.episodeNumber === number));
    const picked = match ?? episodes[0].episodeNumber;
    setActiveEp(picked);
    setChunkStart(Math.floor((picked - 1) / 100) * 100 + 1);
  }, [episodes, activeEp, id, initialEpisode]);

  // Fetch embed servers whenever the episode or the Sub/Dub mode changes.
  useEffect(() => {
    if (activeEp === null) return;
    const episode = episodes.find(entry => entry.episodeNumber === activeEp);
    if (!episode) return;

    let cancelled = false;
    setLoadingServers(true);
    setServers([]);
    setServerIndex(0);

    (async () => {
      const params = new URLSearchParams({ type });
      if (episode.aniId) params.set('ani', episode.aniId);
      if (episode.malId) params.set('mal', episode.malId);
      const fx = type === 'dub' ? episode.fxDub : episode.fxSub;
      if (fx) params.set('fx', fx);

      const candidates = [episode.embedId, episode.id].filter(
        (value): value is string => typeof value === 'string' && value.length > 0
      );

      let found: ServerEntry[] = [];
      for (const candidate of candidates) {
        try {
          const res = await fetch(
            `${API_BASE}/api/v2/servers/${encodeURIComponent(candidate)}?${params.toString()}`,
            { cache: 'no-store' }
          );
          if (!res.ok) continue;
          const json = await res.json();
          const list = (json?.success ? json.data?.servers : null) as ServerEntry[] | null;
          if (list?.length) {
            found = list;
            break;
          }
        } catch {
          /* try the next candidate id */
        }
      }

      if (cancelled) return;
      setServers(found);
      setLoadingServers(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [activeEp, type, episodes]);

  // Persist progress for the Continue Watching row.
  useEffect(() => {
    if (activeEp === null) return;
    const episode = episodes.find(entry => entry.episodeNumber === activeEp);
    saveHistory({
      id,
      title: detail?.title ?? episode?.title ?? id,
      poster: detail?.poster ?? null,
      episodeNumber: activeEp,
      episodeId: episode?.embedId ?? episode?.id ?? null,
      totalEpisodes: detail?.episodes?.eps ?? episodes.length ?? null,
      updatedAt: Date.now(),
    });
  }, [activeEp, detail, episodes, id]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightOff(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const numbers = useMemo(() => episodes.map(entry => entry.episodeNumber), [episodes]);
  const maxEp = numbers.length ? Math.max(...numbers) : 0;
  const chunks = useMemo(() => {
    const list: number[] = [];
    for (let start = 1; start <= maxEp; start += 100) list.push(start);
    return list;
  }, [maxEp]);

  const searchTerm = query.trim();
  const visible = useMemo(() => {
    if (searchTerm) {
      return episodes.filter(entry => String(entry.episodeNumber).includes(searchTerm));
    }
    return episodes.filter(
      entry => entry.episodeNumber >= chunkStart && entry.episodeNumber < chunkStart + 100
    );
  }, [episodes, chunkStart, searchTerm]);

  const current = episodes.find(entry => entry.episodeNumber === activeEp) ?? null;
  const activeServer = servers[serverIndex] ?? servers[0] ?? null;
  const dubAvailable = current ? current.dub : true;
  const prevEp = activeEp !== null ? numbers.filter(number => number < activeEp).pop() : undefined;
  const nextEp = activeEp !== null ? numbers.find(number => number > activeEp) : undefined;

  const selectEpisode = (number: number) => {
    setActiveEp(number);
    setChunkStart(Math.floor((number - 1) / 100) * 100 + 1);
    setQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="relative space-y-4 pt-1">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <Link href="/" className="hover:text-pastel">
          Home
        </Link>
        <span>/</span>
        <Link href={detail?.id ? `/anime/${detail.id}` : `/anime/${id}`} className="line-clamp-1 max-w-[280px] hover:text-pastel">
          {detail?.title ?? id}
        </Link>
        {activeEp !== null ? (
          <>
            <span>/</span>
            <span className="text-ink">Episode {activeEp}</span>
          </>
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-[290px_minmax(0,1fr)_310px]">
        {/* Episode number grid */}
        <aside className="order-2 rounded-xl border border-line bg-panel lg:order-1">
          <div className="border-b border-line p-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-ink">Episodes</h2>
              <span className="text-[11px] text-muted">{episodes.length || 0} eps</span>
            </div>
            <input
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Find episode number..."
              inputMode="numeric"
              className="mt-2 w-full rounded-md border border-line bg-panelsoft px-3 py-1.5 text-xs text-ink placeholder:text-muted focus:border-pastel/70 focus:outline-none"
            />
            {!searchTerm && chunks.length > 1 ? (
              <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto">
                {chunks.map(start => (
                  <button
                    key={start}
                    type="button"
                    onClick={() => setChunkStart(start)}
                    className={`shrink-0 rounded px-2 py-1 text-[10px] font-semibold transition ${
                      chunkStart === start
                        ? 'bg-pastel text-[#111111]'
                        : 'bg-panelsoft text-muted hover:text-ink'
                    }`}
                  >
                    {start}-{Math.min(start + 99, maxEp)}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="max-h-[420px] overflow-y-auto p-2 lg:max-h-[560px]">
            {loading ? (
              <p className="p-6 text-center text-xs text-muted">Loading episodes…</p>
            ) : visible.length === 0 ? (
              <p className="p-6 text-center text-xs text-muted">
                {episodes.length === 0 ? 'Episode list unavailable right now.' : 'No episode matches that number.'}
              </p>
            ) : (
              <div className="grid grid-cols-5 gap-1.5">
                {visible.map(entry => (
                  <button
                    key={entry.id ?? entry.episodeNumber}
                    type="button"
                    onClick={() => selectEpisode(entry.episodeNumber)}
                    className={`relative flex h-9 items-center justify-center rounded-md text-xs font-semibold transition ${
                      entry.episodeNumber === activeEp
                        ? 'bg-pastel text-[#111111]'
                        : 'bg-panelsoft text-ink hover:bg-pastel/30'
                    }`}
                  >
                    {entry.episodeNumber}
                    {entry.isFiller ? (
                      <span className="absolute right-0.5 top-0.5 h-1 w-1 rounded-full bg-orange-400" />
                    ) : null}
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Player column */}
        <section className="order-1 space-y-3 lg:order-2">
          <div
            ref={playerRef}
            className={`overflow-hidden rounded-xl border border-line bg-black ${lightOff ? 'relative z-[70]' : ''}`}
          >
            <div className="relative aspect-video w-full">
              {activeServer?.iframe ? (
                <iframe
                  key={activeServer.iframe}
                  src={activeServer.iframe}
                  title={`${detail?.title ?? id} episode ${activeEp ?? ''}`}
                  className="absolute inset-0 h-full w-full"
                  allowFullScreen
                  allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 p-6 text-center">
                  <PlayIcon className="h-8 w-8 text-pastel" />
                  <p className="text-sm font-semibold text-white">
                    {loadingServers ? 'Preparing player…' : 'No stream server is available for this episode'}
                  </p>
                  <p className="max-w-md text-xs text-white/60">
                    {loadingServers
                      ? 'Fetching the embed list from the API.'
                      : 'The source did not return an embed link. Try another episode or switch to Dub.'}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-panel p-2.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setType('sub')}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  type === 'sub' ? 'bg-pastel text-[#111111]' : 'bg-panelsoft text-muted hover:text-ink'
                }`}
              >
                SUB
              </button>
              <button
                type="button"
                onClick={() => setType('dub')}
                disabled={!dubAvailable}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                  type === 'dub' ? 'bg-pastel text-[#111111]' : 'bg-panelsoft text-muted hover:text-ink'
                }`}
              >
                DUB
              </button>
              {servers.length > 1 ? (
                <span className="mx-1 hidden h-5 w-px bg-line sm:block" />
              ) : null}
              {servers.length > 1
                ? servers.map((server, index) => (
                    <button
                      key={`${server.serverName}-${index}`}
                      type="button"
                      onClick={() => setServerIndex(index)}
                      className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                        index === serverIndex
                          ? 'bg-pastel/20 text-pastel'
                          : 'text-muted hover:text-ink'
                      }`}
                    >
                      {server.serverName ?? `Server ${index + 1}`}
                    </button>
                  ))
                : null}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={prevEp === undefined}
                onClick={() => prevEp !== undefined && selectEpisode(prevEp)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-panelsoft text-muted transition hover:text-ink disabled:opacity-30"
                aria-label="Previous episode"
              >
                <ChevronLeftIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={nextEp === undefined}
                onClick={() => nextEp !== undefined && selectEpisode(nextEp)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-panelsoft text-muted transition hover:text-ink disabled:opacity-30"
                aria-label="Next episode"
              >
                <ChevronRightIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setLightOff(value => !value)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  lightOff ? 'bg-pastel text-[#111111]' : 'border border-line text-ink hover:border-pastel hover:text-pastel'
                }`}
              >
                <LightOffIcon className="h-3.5 w-3.5" />
                {lightOff ? 'Light On' : 'Light Off'}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-panel p-3">
            <h2 className="line-clamp-1 text-sm font-bold text-ink">
              {detail?.title ?? 'Anime'}
              {activeEp !== null ? ` — Episode ${activeEp}` : ''}
            </h2>
            <p className="mt-0.5 line-clamp-1 text-xs text-muted">
              {current?.title ?? current?.alternativeTitle ?? 'Sub & Dub streaming'}
            </p>
          </div>
        </section>

        {/* Anime info column */}
        <aside className="order-3 space-y-3">
          <div className="rounded-xl border border-line bg-panel p-3">
            <div className="flex gap-3">
              <div className="relative h-24 w-16 shrink-0 overflow-hidden rounded-lg bg-panelsoft">
                {detail?.poster ? (
                  <Image src={detail.poster} alt={detail.title ?? ''} fill sizes="64px" className="object-cover" />
                ) : null}
              </div>
              <div className="min-w-0">
                <h2 className="line-clamp-2 text-sm font-bold text-ink">{detail?.title ?? id}</h2>
                <p className="line-clamp-1 text-[11px] text-muted">{detail?.alternativeTitle ?? ''}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {detail?.MAL_score ? (
                    <span className="inline-flex items-center gap-1 rounded bg-pastel/15 px-1.5 py-0.5 text-[10px] font-bold text-pastel">
                      <StarIcon className="h-2.5 w-2.5" />
                      {detail.MAL_score}
                    </span>
                  ) : null}
                  {detail?.type ? (
                    <span className="rounded bg-panelsoft px-1.5 py-0.5 text-[10px] text-muted">{detail.type}</span>
                  ) : null}
                  {detail?.status ? (
                    <span className="rounded bg-panelsoft px-1.5 py-0.5 text-[10px] capitalize text-muted">
                      {detail.status.toLowerCase()}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>

            <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-[11px]">
              {detail?.aired?.from ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Aired</dt>
                  <dd className="text-right text-ink">
                    {detail.aired.from}
                    {detail.aired.to ? ` – ${detail.aired.to}` : ''}
                  </dd>
                </div>
              ) : null}
              {detail?.duration ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Duration</dt>
                  <dd className="text-ink">{detail.duration}</dd>
                </div>
              ) : null}
              {detail?.episodes?.eps ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Episodes</dt>
                  <dd className="text-ink">{detail.episodes.eps}</dd>
                </div>
              ) : null}
              {detail?.studios?.length ? (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Studio</dt>
                  <dd className="line-clamp-1 text-right text-ink">{detail.studios[0].replace(/-/g, ' ')}</dd>
                </div>
              ) : null}
            </dl>

            {detail?.genres?.length ? (
              <div className="mt-3 flex flex-wrap gap-1">
                {detail.genres.slice(0, 6).map(genre => (
                  <Link
                    key={genre}
                    href={`/search?genre=${encodeURIComponent(genre.toLowerCase().replace(/\s+/g, '-'))}`}
                    className="rounded-full border border-line px-2 py-0.5 text-[10px] text-muted hover:border-pastel hover:text-pastel"
                  >
                    {genre}
                  </Link>
                ))}
              </div>
            ) : null}

            {detail?.synopsis ? (
              <p className="mt-3 max-h-40 overflow-y-auto border-t border-line pt-3 text-[11px] leading-relaxed text-muted">
                {detail.synopsis}
              </p>
            ) : null}

            <Link
              href={detail?.id ? `/anime/${detail.id}` : `/anime/${id}`}
              className="mt-3 block rounded-full bg-pastel py-1.5 text-center text-xs font-bold text-[#111111]"
            >
              View anime details
            </Link>
          </div>
        </aside>
      </div>

      {lightOff ? (
        <div className="fixed inset-0 z-[60] bg-black/90" onClick={() => setLightOff(false)} aria-hidden="true" />
      ) : null}
    </div>
  );
}
