'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { getHistory, removeHistory, type HistoryItem } from '@/lib/storage';
import { PlayIcon, TrashIcon } from './Icons';

export default function ContinueWatching() {
  const [items, setItems] = useState<HistoryItem[]>([]);

  useEffect(() => {
    const sync = () => setItems(getHistory());
    sync();
    window.addEventListener('hinime:storage', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('hinime:storage', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  if (!items.length) return null;

  return (
    <section>
      <div className="mb-3 flex items-end justify-between">
        <div>
          <h2 className="text-lg font-bold text-ink">Continue Watching</h2>
          <p className="text-xs text-muted">Pick up where you left off</p>
        </div>
        <button
          type="button"
          onClick={() => {
            items.forEach(item => removeHistory(item.id));
            setItems([]);
          }}
          className="text-xs font-medium text-muted transition hover:text-pastel"
        >
          Clear all
        </button>
      </div>

      <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
        {items.map(item => {
          const progress =
            item.totalEpisodes && item.totalEpisodes > 0
              ? Math.min(100, Math.round((item.episodeNumber / item.totalEpisodes) * 100))
              : null;

          return (
            <div
              key={item.id}
              className="group relative w-[160px] shrink-0 overflow-hidden rounded-xl border border-line bg-panel"
            >
              <Link href={`/watch/${item.id}?ep=${item.episodeNumber}`} className="block">
                <div className="relative aspect-[2/3] bg-panelsoft">
                  {item.poster ? (
                    <Image
                      src={item.poster}
                      alt={item.title}
                      fill
                      sizes="160px"
                      className="object-cover transition duration-300 group-hover:opacity-80"
                    />
                  ) : null}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition group-hover:opacity-100">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-pastel text-[#111111]">
                      <PlayIcon className="h-4 w-4" />
                    </span>
                  </div>
                  <span className="absolute bottom-1.5 left-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    EP {item.episodeNumber}
                  </span>
                </div>
                {progress !== null ? (
                  <div className="h-1 w-full bg-panelsoft">
                    <div className="h-full bg-pastel" style={{ width: `${progress}%` }} />
                  </div>
                ) : null}
                <p className="line-clamp-1 px-2 py-1.5 text-xs font-semibold text-ink">{item.title}</p>
              </Link>

              <button
                type="button"
                onClick={() => {
                  removeHistory(item.id);
                  setItems(getHistory());
                }}
                aria-label={`Remove ${item.title} from history`}
                title="Remove from history"
                className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white opacity-0 transition hover:bg-red-500 group-hover:opacity-100"
              >
                <TrashIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
