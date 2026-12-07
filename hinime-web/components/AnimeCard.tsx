import Link from 'next/link';
import Image from 'next/image';
import type { AnimeCard as AnimeCardType } from '@/lib/types';
import { CcIcon, MicIcon } from './Icons';

interface Props {
  anime: AnimeCardType;
  showType?: boolean;
}

export default function AnimeCard({ anime, showType = true }: Props) {
  const sub = anime.episodes?.sub ?? null;
  const dub = anime.episodes?.dub ?? null;
  const total = anime.episodes?.eps ?? sub ?? null;

  return (
    <Link href={anime.id ? `/anime/${anime.id}` : '#'} className="group block">
      <div className="poster-frame relative aspect-[2/3] overflow-hidden rounded-xl bg-panelsoft">
        {anime.poster ? (
          <Image
            src={anime.poster}
            alt={anime.title ?? 'Anime poster'}
            fill
            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 200px"
            className="object-cover transition duration-300 group-hover:scale-[1.06]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-muted">No poster</div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center gap-1 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-1.5">
          {sub ? (
            <span className="flex items-center gap-0.5 rounded bg-sub px-1 py-0.5 text-[10px] font-bold leading-none text-[#10301c]">
              <CcIcon className="h-2.5 w-2.5" />
              {sub}
            </span>
          ) : null}
          {dub ? (
            <span className="flex items-center gap-0.5 rounded bg-dub px-1 py-0.5 text-[10px] font-bold leading-none text-[#0f2436]">
              <MicIcon className="h-2.5 w-2.5" />
              {dub}
            </span>
          ) : null}
        </div>

        {showType && anime.type ? (
          <span className="absolute right-1.5 top-1.5 rounded-md bg-black/65 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-pastel">
            {anime.type}
          </span>
        ) : null}

        {total ? (
          <span className="absolute left-1.5 top-1.5 rounded-md bg-black/65 px-1.5 py-0.5 text-[9px] font-semibold text-white">
            {total} EP
          </span>
        ) : null}
      </div>

      <h3 className="mt-2 line-clamp-1 text-sm font-semibold text-ink transition group-hover:text-pastel">
        {anime.title ?? 'Untitled'}
      </h3>
      <p className="line-clamp-1 text-[11px] text-muted">
        {anime.alternativeTitle || anime.duration || anime.type || ''}
      </p>
    </Link>
  );
}
