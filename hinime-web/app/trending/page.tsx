import Link from 'next/link';
import { apiGet } from '@/lib/api';
import type { HomeData } from '@/lib/types';
import AnimeCard from '@/components/AnimeCard';

export const dynamic = 'force-dynamic';

export default async function TrendingPage() {
  const home = await apiGet<HomeData>('/home', 300);
  const trending = home?.trending ?? [];
  const topAiring = home?.topAiring ?? [];

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-extrabold text-ink">Trending</h1>
        <p className="text-sm text-muted">What everyone is watching right now.</p>
      </header>

      {trending.length === 0 ? (
        <div className="rounded-xl border border-line bg-panel p-10 text-center text-sm text-muted">
          Trending data is unavailable right now.{' '}
          <Link href="/" className="text-pastel hover:underline">
            Back to home
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
          {trending.map(item => (
            <div key={`${item.id}-${item.rank}`} className="relative">
              <span className="absolute -left-1 -top-2 z-10 rounded-full bg-pastel px-2 py-0.5 text-[10px] font-black text-[#111111]">
                #{item.rank}
              </span>
              <AnimeCard
                anime={{
                  title: item.title,
                  alternativeTitle: item.alternativeTitle ?? null,
                  id: item.id,
                  poster: item.poster,
                  type: null,
                  episodes: { sub: null, dub: null, eps: null },
                }}
                showType={false}
              />
            </div>
          ))}
        </div>
      )}

      {topAiring.length > 0 ? (
        <section>
          <h2 className="mb-3 text-lg font-bold text-ink">Top Airing</h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
            {topAiring.map((anime, index) => (
              <AnimeCard key={`${anime.id}-${index}`} anime={anime} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
