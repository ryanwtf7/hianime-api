'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { getBookmarks, removeBookmark, type Bookmark } from '@/lib/storage';
import { CcIcon, TrashIcon } from '@/components/Icons';

export default function WatchlistPage() {
  const [items, setItems] = useState<Bookmark[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setItems(getBookmarks());
    sync();
    setReady(true);
    window.addEventListener('hinime:storage', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('hinime:storage', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold text-ink">My Bookmark</h1>
        <p className="text-sm text-muted">Saved on this device — {items.length} title{items.length === 1 ? '' : 's'}.</p>
      </header>

      {ready && items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-panel p-10 text-center">
          <p className="text-sm font-semibold text-ink">Your watchlist is empty</p>
          <p className="mt-1 text-sm text-muted">Open any anime and press “+ Add to Bookmark”.</p>
          <Link href="/" className="mt-4 inline-block rounded-full bg-pastel px-5 py-2 text-sm font-bold text-[#111111]">
            Browse anime
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
          {items.map(item => (
            <div key={item.id} className="group relative">
              <Link href={`/anime/${item.id}`} className="block">
                <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-panelsoft">
                  {item.poster ? (
                    <Image
                      src={item.poster}
                      alt={item.title}
                      fill
                      sizes="(max-width: 640px) 45vw, 180px"
                      className="object-cover transition group-hover:opacity-85"
                    />
                  ) : null}
                  {item.episodes ? (
                    <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded bg-sub px-1 py-0.5 text-[10px] font-bold text-[#10301c]">
                      <CcIcon className="h-2.5 w-2.5" />
                      {item.episodes}
                    </span>
                  ) : null}
                </div>
                <h3 className="mt-2 line-clamp-1 text-sm font-semibold text-ink">{item.title}</h3>
                <p className="text-[11px] text-muted">{item.type ?? 'Anime'}</p>
              </Link>

              <button
                type="button"
                onClick={() => {
                  removeBookmark(item.id);
                  setItems(getBookmarks());
                }}
                aria-label={`Remove ${item.title} from bookmarks`}
                className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white opacity-0 transition hover:bg-red-500 group-hover:opacity-100"
              >
                <TrashIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
