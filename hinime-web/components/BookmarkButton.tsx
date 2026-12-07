'use client';

import { useEffect, useState } from 'react';
import { isBookmarked, toggleBookmark, type Bookmark } from '@/lib/storage';
import { BookmarkIcon } from './Icons';

interface Props {
  anime: Omit<Bookmark, 'addedAt'>;
}

export default function BookmarkButton({ anime }: Props) {
  const [saved, setSaved] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSaved(isBookmarked(anime.id));
    setReady(true);
    const sync = () => setSaved(isBookmarked(anime.id));
    window.addEventListener('hinime:storage', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('hinime:storage', sync);
      window.removeEventListener('storage', sync);
    };
  }, [anime.id]);

  return (
    <button
      type="button"
      onClick={() => setSaved(toggleBookmark({ ...anime, addedAt: Date.now() }))}
      disabled={!ready}
      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
        saved
          ? 'bg-pastel text-[#111111]'
          : 'border border-line bg-panel text-ink hover:border-pastel hover:text-pastel'
      }`}
    >
      <BookmarkIcon filled={saved} className="h-4 w-4" />
      {saved ? 'Bookmarked' : '+ Add to Bookmark'}
    </button>
  );
}
