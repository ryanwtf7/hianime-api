'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { TrendingAnime } from '@/lib/types';

type TabKey = 'today' | 'week' | 'month';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
];

export default function Top10Tabs({
  data,
}: {
  data: { today: TrendingAnime[] | null; week: TrendingAnime[] | null; month: TrendingAnime[] | null };
}) {
  const [tab, setTab] = useState<TabKey>('today');
  const items = data[tab] ?? data.today ?? [];

  return (
    <section className="overflow-hidden rounded-xl border border-line bg-panel">
      <div className="flex items-center justify-between border-b border-line px-3 py-2.5">
        <h2 className="text-sm font-bold text-ink">Top 10</h2>
        <div className="flex items-center gap-1 rounded-full bg-panelsoft p-0.5">
          {TABS.map(entry => (
            <button
              key={entry.key}
              type="button"
              onClick={() => setTab(entry.key)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                tab === entry.key ? 'bg-pastel text-[#111111]' : 'text-muted hover:text-ink'
              }`}
            >
              {entry.label}
            </button>
          ))}
        </div>
      </div>

      <ol className="divide-y divide-line/70">
        {items.length === 0 ? (
          <li className="px-3 py-6 text-center text-xs text-muted">No ranking available</li>
        ) : (
          items.map(item => (
            <li key={`${item.id}-${item.rank}`}>
              <Link href={item.id ? `/anime/${item.id}` : '#'} className="group flex items-center gap-2.5 px-3 py-2">
                <span className="w-5 shrink-0 text-center text-sm font-black text-pastel">{item.rank}</span>
                <div className="relative h-12 w-9 shrink-0 overflow-hidden rounded bg-panelsoft">
                  {item.poster ? (
                    <Image src={item.poster} alt={item.title ?? ''} fill sizes="36px" className="object-cover" />
                  ) : null}
                </div>
                <div className="min-w-0">
                  <p className="line-clamp-1 text-xs font-semibold text-ink group-hover:text-pastel">{item.title}</p>
                  <p className="line-clamp-1 text-[10px] text-muted">{item.alternativeTitle ?? ''}</p>
                </div>
              </Link>
            </li>
          ))
        )}
      </ol>
    </section>
  );
}
