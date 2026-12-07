import Link from 'next/link';
import { apiGet } from '@/lib/api';
import type { HomeData } from '@/lib/types';
import AnimeCard from '@/components/AnimeCard';
import ContinueWatching from '@/components/ContinueWatching';
import GenresBox from '@/components/GenresBox';
import HeroSlider from '@/components/HeroSlider';
import Top10Tabs from '@/components/Top10Tabs';
import TrendingCarousel from '@/components/TrendingCarousel';

export const dynamic = 'force-dynamic';

function Section({
  title,
  subtitle,
  href,
  children,
}: {
  title: string;
  subtitle?: string;
  href?: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-3 flex items-end justify-between">
        <div>
          <h2 className="text-lg font-bold text-ink">{title}</h2>
          {subtitle ? <p className="text-xs text-muted">{subtitle}</p> : null}
        </div>
        {href ? (
          <Link href={href} className="text-xs font-semibold text-muted transition hover:text-pastel">
            View all
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function Grid({ items }: { items: HomeData['topAiring'] }) {
  if (!items.length) {
    return (
      <div className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">
        Nothing here yet — try again in a moment.
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {items.map((anime, index) => (
        <AnimeCard key={`${anime.id}-${index}`} anime={anime} />
      ))}
    </div>
  );
}

export default async function HomePage() {
  const home = await apiGet<HomeData>('/home', 300);

  if (!home) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-panel p-10 text-center">
        <h1 className="text-xl font-bold text-ink">Hinime can&apos;t reach the API right now</h1>
        <p className="max-w-md text-sm text-muted">
          The upstream source is rate-limited or temporarily down. Refresh the page in a moment.
        </p>
        <Link
          href="/"
          className="mt-2 rounded-full bg-pastel px-5 py-2 text-sm font-bold text-[#111111]"
        >
          Try again
        </Link>
      </div>
    );
  }

  const latest = home.latestEpisode?.length ? home.latestEpisode : home.newAdded;
  const topAiring = home.topAiring?.length ? home.topAiring : home.mostPopular;

  return (
    <div className="space-y-8">
      <HeroSlider items={home.spotlight ?? []} />
      <ContinueWatching />
      <TrendingCarousel items={(home.trending ?? []).slice(0, 20)} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
        <div className="space-y-8">
          <Section title="Latest Episode" subtitle="Freshly aired episodes" href="/trending">
            <Grid items={latest ?? []} />
          </Section>

          <Section title="Top Airing" subtitle="Currently broadcasting" href="/trending">
            <Grid items={topAiring ?? []} />
          </Section>
        </div>

        <aside className="space-y-5">
          <Top10Tabs data={home.top10 ?? { today: [], week: [], month: [] }} />
          <GenresBox genres={home.genres ?? []} />
        </aside>
      </div>
    </div>
  );
}
