import Image from 'next/image';
import Link from 'next/link';
import { apiGet } from '@/lib/api';
import type { DetailData, Episode } from '@/lib/types';
import AnimeCard from '@/components/AnimeCard';
import BookmarkButton from '@/components/BookmarkButton';
import { CcIcon, MicIcon, PlayIcon, StarIcon } from '@/components/Icons';

export const revalidate = 600;

function InfoRow({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div className="flex gap-2 text-sm">
      <span className="w-24 shrink-0 text-muted">{label}</span>
      <span className="text-ink">{value}</span>
    </div>
  );
}

export default async function AnimeDetailPage({ params }: { params: { id: string } }) {
  const id = decodeURIComponent(params.id);
  const [detail, episodes] = await Promise.all([
    apiGet<DetailData>(`/anime/${encodeURIComponent(id)}`, 600),
    apiGet<Episode[]>(`/episodes/${encodeURIComponent(id)}`, 600),
  ]);

  if (!detail) {
    return (
      <div className="rounded-2xl border border-line bg-panel p-10 text-center">
        <h1 className="text-lg font-bold text-ink">Anime not found</h1>
        <p className="mt-1 text-sm text-muted">The upstream didn&apos;t return this title. Try another one.</p>
        <Link href="/" className="mt-4 inline-block rounded-full bg-pastel px-5 py-2 text-sm font-bold text-[#111111]">
          Back to home
        </Link>
      </div>
    );
  }

  const episodeList = (episodes ?? []).slice().sort((a, b) => a.episodeNumber - b.episodeNumber);
  const airing = detail.aired?.from
    ? `${detail.aired.from}${detail.aired.to ? ` → ${detail.aired.to}` : ' → ?'}`
    : null;

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-2xl border border-line bg-panel">
        <div className="flex flex-col gap-5 p-5 sm:flex-row">
          <div className="relative mx-auto aspect-[2/3] w-40 shrink-0 overflow-hidden rounded-xl bg-panelsoft sm:mx-0 sm:w-48">
            {detail.poster ? (
              <Image src={detail.poster} alt={detail.title ?? ''} fill sizes="192px" className="object-cover" priority />
            ) : null}
          </div>

          <div className="min-w-0 flex-1 space-y-3">
            <div>
              <h1 className="text-xl font-extrabold text-ink sm:text-2xl">{detail.title}</h1>
              {detail.alternativeTitle ? (
                <p className="line-clamp-1 text-sm text-muted">{detail.alternativeTitle}</p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {detail.MAL_score ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-pastel/15 px-2.5 py-1 font-bold text-pastel">
                  <StarIcon className="h-3 w-3" />
                  {detail.MAL_score} MAL
                </span>
              ) : null}
              {detail.rating ? <span className="rounded-full bg-panelsoft px-2.5 py-1 text-muted">{detail.rating}</span> : null}
              {detail.type ? <span className="rounded-full bg-panelsoft px-2.5 py-1 text-muted">{detail.type}</span> : null}
              {detail.status ? (
                <span className="rounded-full bg-panelsoft px-2.5 py-1 capitalize text-muted">{detail.status.toLowerCase()}</span>
              ) : null}
              {detail.episodes?.sub ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-sub px-2.5 py-1 font-bold text-[#10301c]">
                  <CcIcon className="h-3 w-3" />
                  {detail.episodes.sub} Sub
                </span>
              ) : null}
              {detail.episodes?.dub ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-dub px-2.5 py-1 font-bold text-[#0f2436]">
                  <MicIcon className="h-3 w-3" />
                  {detail.episodes.dub} Dub
                </span>
              ) : null}
            </div>

            <p className="line-clamp-4 text-sm leading-relaxed text-muted">{detail.synopsis}</p>

            <div className="flex flex-wrap items-center gap-2">
              {episodeList.length > 0 ? (
                <Link
                  href={`/watch/${detail.id ?? id}?ep=${episodeList[0].episodeNumber}`}
                  className="inline-flex items-center gap-2 rounded-full bg-pastel px-5 py-2 text-sm font-bold text-[#111111]"
                >
                  <PlayIcon className="h-3.5 w-3.5" />
                  Watch Now
                </Link>
              ) : null}
              <BookmarkButton
                anime={{
                  id: detail.id ?? id,
                  title: detail.title ?? id,
                  poster: detail.poster,
                  type: detail.type,
                  episodes: detail.episodes?.eps ?? null,
                }}
              />
            </div>
          </div>
        </div>

        <div className="grid gap-2 border-t border-line p-5 sm:grid-cols-2">
          <InfoRow label="Japanese" value={detail.japanese} />
          <InfoRow label="Synonyms" value={detail.synonyms} />
          <InfoRow label="Aired" value={airing} />
          <InfoRow label="Premiered" value={detail.premiered} />
          <InfoRow label="Duration" value={detail.duration} />
          <InfoRow label="Status" value={detail.status} />
          <InfoRow label="Studios" value={detail.studios?.join(', ').replace(/-/g, ' ')} />
          <InfoRow label="Producers" value={detail.producers?.join(', ').replace(/-/g, ' ')} />
        </div>

        {detail.genres?.length ? (
          <div className="flex flex-wrap gap-2 border-t border-line p-5">
            {detail.genres.map(genre => (
              <Link
                key={genre}
                href={`/search?genre=${encodeURIComponent(genre.toLowerCase().replace(/\s+/g, '-'))}`}
                className="rounded-full border border-line px-3 py-1 text-xs font-medium text-muted transition hover:border-pastel hover:text-pastel"
              >
                {genre}
              </Link>
            ))}
          </div>
        ) : null}
      </section>

      <section>
        <div className="mb-3 flex items-end justify-between">
          <h2 className="text-lg font-bold text-ink">Episodes</h2>
          <span className="text-xs text-muted">{episodeList.length} available</span>
        </div>

        {episodeList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">
            Episode list is unavailable right now. You can still open the player.
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-12">
            {episodeList.map(episode => (
              <Link
                key={episode.id ?? episode.episodeNumber}
                href={`/watch/${detail.id ?? id}?ep=${episode.episodeNumber}`}
                className="flex h-9 items-center justify-center rounded-md border border-line bg-panel text-xs font-semibold text-ink transition hover:border-pastel hover:bg-pastel hover:text-[#111111]"
              >
                {episode.episodeNumber}
              </Link>
            ))}
          </div>
        )}
      </section>

      {detail.recommended?.length ? (
        <section>
          <h2 className="mb-3 text-lg font-bold text-ink">Recommended</h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
            {detail.recommended.slice(0, 12).map((anime, index) => (
              <AnimeCard key={`${anime.id}-${index}`} anime={anime} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
