'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiGetClient } from '@/lib/api';
import type { Suggestion } from '@/lib/types';
import { SearchIcon } from './Icons';

export default function LiveSearch() {
  const router = useRouter();
  const [keyword, setKeyword] = useState('');
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = keyword.trim();
    if (q.length < 2) {
      setItems([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(async () => {
      const data = await apiGetClient<Suggestion[]>(`/suggestion?keyword=${encodeURIComponent(q)}`);
      if (cancelled) return;
      setItems(data ?? []);
      setOpen(true);
      setLoading(false);
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [keyword]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const q = keyword.trim();
    if (!q) return;
    setOpen(false);
    router.push(`/search?keyword=${encodeURIComponent(q)}`);
  };

  return (
    <div ref={wrapRef} className="relative w-full max-w-xl">
      <form onSubmit={submit}>
        <div className="flex items-center gap-2 rounded-full border border-line bg-panel px-4 py-2 focus-within:border-pastel/70">
          <SearchIcon className="h-4 w-4 shrink-0 text-muted" />
          <input
            value={keyword}
            onChange={event => setKeyword(event.target.value)}
            onFocus={() => items.length > 0 && setOpen(true)}
            placeholder="Search anime..."
            aria-label="Search anime"
            className="w-full bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none"
          />
          {loading ? <span className="h-3 w-3 shrink-0 animate-spin rounded-full border-2 border-line border-t-pastel" /> : null}
        </div>
      </form>

      {open && items.length > 0 ? (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[420px] overflow-y-auto rounded-xl border border-line bg-panel p-2 shadow-2xl">
          {items.slice(0, 8).map(item => (
            <Link
              key={`${item.id}-${item.title}`}
              href={item.id ? `/anime/${item.id}` : '#'}
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-lg p-2 transition hover:bg-panelsoft"
            >
              <div className="relative h-14 w-10 shrink-0 overflow-hidden rounded-md bg-panelsoft">
                {item.poster ? (
                  <Image src={item.poster} alt={item.title ?? ''} fill sizes="40px" className="object-cover" />
                ) : null}
              </div>
              <div className="min-w-0">
                <p className="line-clamp-1 text-sm font-medium text-ink">{item.title ?? 'Untitled'}</p>
                <p className="line-clamp-1 text-xs text-muted">
                  {[item.type, item.aired ?? item.duration].filter(Boolean).join(' • ')}
                </p>
              </div>
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
