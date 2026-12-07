'use client';

import { useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { TrendingAnime } from '@/lib/types';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons';

export default function TrendingCarousel({ items }: { items: TrendingAnime[] }) {
  const trackRef = useRef<HTMLDivElement>(null);

  if (!items.length) return null;

  const scroll = (direction: number) => {
    trackRef.current?.scrollBy({ left: direction * 480, behavior: 'smooth' });
  };

  return (
    <div className="relative">
      <div className="mb-3 flex items-end justify-between">
        <div>
          <h2 className="text-lg font-bold text-ink">Trending Now</h2>
          <p className="text-xs text-muted">Most watched this season</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scroll(-1)}
            aria-label="Scroll trending left"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-panel text-muted transition hover:text-pastel"
          >
            <ChevronLeftIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scroll(1)}
            aria-label="Scroll trending right"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-panel text-muted transition hover:text-pastel"
          >
            <ChevronRightIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div ref={trackRef} className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
        {items.map(item => (
          <Link
            key={`${item.id}-${item.rank}`}
            href={item.id ? `/anime/${item.id}` : '#'}
            className="group flex w-[150px] shrink-0 items-end gap-1"
          >
            <span className="-mb-1 select-none text-4xl font-black leading-none text-transparent [-webkit-text-stroke:1.5px_rgb(var(--border-rgb))] transition group-hover:[-webkit-text-stroke:1.5px_#ffbade]">
              {String(item.rank).padStart(2, '0')}
            </span>
            <div className="min-w-0 flex-1">
              <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-panelsoft">
                {item.poster ? (
                  <Image
                    src={item.poster}
                    alt={item.title ?? 'Trending anime'}
                    fill
                    sizes="120px"
                    className="object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : null}
              </div>
              <p className="mt-1.5 line-clamp-1 text-xs font-semibold text-ink group-hover:text-pastel">
                {item.title}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
