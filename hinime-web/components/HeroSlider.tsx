'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { SpotlightAnime } from '@/lib/types';
import { ChevronLeftIcon, ChevronRightIcon, PlayIcon } from './Icons';

export default function HeroSlider({ items }: { items: SpotlightAnime[] }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (items.length < 2) return;
    const timer = setInterval(() => setIndex(current => (current + 1) % items.length), 7000);
    return () => clearInterval(timer);
  }, [items.length]);

  if (!items.length) return null;

  const item = items[Math.min(index, items.length - 1)];
  const go = (step: number) => setIndex(current => (current + step + items.length) % items.length);

  return (
    <section className="relative overflow-hidden rounded-2xl border border-line bg-panel">
      <div className="absolute inset-0">
        {item.poster ? (
          <Image
            src={item.poster}
            alt={item.title ?? 'Spotlight'}
            fill
            priority
            sizes="100vw"
            className="object-cover object-[70%_center]"
          />
        ) : null}
        <div className="absolute inset-0 bg-spotlight-fade" />
      </div>

      <div className="relative flex min-h-[360px] flex-col justify-center gap-3 p-6 sm:min-h-[420px] sm:p-10 md:max-w-3xl">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
          <span className="rounded bg-pastel/15 px-2 py-0.5 text-pastel">#{item.rank} Spotlight</span>
          {item.type ? <span>{item.type}</span> : null}
          {item.duration ? <span>• {item.duration}</span> : null}
          {item.quality ? <span>• {item.quality}</span> : null}
          {item.aired ? <span>• {item.aired}</span> : null}
        </div>

        <h1 className="text-2xl font-extrabold leading-tight text-ink sm:text-4xl">{item.title}</h1>
        {item.alternativeTitle ? (
          <p className="-mt-1 line-clamp-1 text-sm text-muted">{item.alternativeTitle}</p>
        ) : null}

        <p className="line-clamp-3 max-w-2xl text-sm leading-relaxed text-muted">{item.synopsis}</p>

        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted">
          {item.episodes?.sub ? <span className="rounded bg-panel/80 px-2 py-1">Sub: {item.episodes.sub}</span> : null}
          {item.episodes?.dub ? <span className="rounded bg-panel/80 px-2 py-1">Dub: {item.episodes.dub}</span> : null}
          {item.episodes?.eps ? <span className="rounded bg-panel/80 px-2 py-1">Total: {item.episodes.eps} ep</span> : null}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Link
            href={item.id ? `/watch/${item.id}` : '#'}
            className="inline-flex items-center gap-2 rounded-full bg-pastel px-5 py-2.5 text-sm font-bold text-[#111111] transition hover:brightness-95"
          >
            <PlayIcon className="h-3.5 w-3.5" />
            Watch Now
          </Link>
          <Link
            href={item.id ? `/anime/${item.id}` : '#'}
            className="rounded-full border border-line bg-panel/70 px-5 py-2.5 text-sm font-semibold text-ink transition hover:border-pastel hover:text-pastel"
          >
            Detail
          </Link>
        </div>
      </div>

      {items.length > 1 ? (
        <>
          <div className="absolute bottom-4 right-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous spotlight"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-base/70 text-ink transition hover:text-pastel"
            >
              <ChevronLeftIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next spotlight"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-base/70 text-ink transition hover:text-pastel"
            >
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          </div>

          <div className="absolute bottom-4 left-6 flex items-center gap-1.5 sm:left-10">
            {items.slice(0, 10).map((entry, dotIndex) => (
              <button
                key={`${entry.id}-${dotIndex}`}
                type="button"
                onClick={() => setIndex(dotIndex)}
                aria-label={`Go to slide ${dotIndex + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  dotIndex === index ? 'w-6 bg-pastel' : 'w-1.5 bg-ink/30 hover:bg-ink/60'
                }`}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
