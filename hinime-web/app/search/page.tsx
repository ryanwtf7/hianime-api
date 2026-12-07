import Link from 'next/link';
import { apiGet } from '@/lib/api';
import type { ListPage } from '@/lib/types';
import AnimeCard from '@/components/AnimeCard';

interface SearchParams {
  keyword?: string;
  genre?: string;
  page?: string;
}

function pageHref(keyword: string, genre: string, page: number) {
  const params = new URLSearchParams();
  if (keyword) params.set('keyword', keyword);
  if (genre) params.set('genre', genre);
  if (page > 1) params.set('page', String(page));
  const query = params.toString();
  return query ? `/search?${query}` : '/search';
}

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const keyword = (searchParams.keyword ?? '').trim();
  const genre = (searchParams.genre ?? '').trim();
  const page = Math.max(1, Number(searchParams.page ?? '1') || 1);

  let data: ListPage | null = null;
  if (keyword) {
    data = await apiGet<ListPage>(`/search?keyword=${encodeURIComponent(keyword)}&page=${page}`, 0);
  } else if (genre) {
    data = await apiGet<ListPage>(`/filter?genres=${encodeURIComponent(genre)}&page=${page}`, 0);
  }

  const results = data?.response ?? [];
  const heading = keyword ? `Results for “${keyword}”` : genre ? `Genre: ${genre.replace(/-/g, ' ')}` : 'Search anime';
  const pageInfo = data?.pageInfo;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold capitalize text-ink">{heading}</h1>
        <p className="text-sm text-muted">
          {results.length ? `${results.length} title${results.length > 1 ? 's' : ''} on this page` : 'Browse or use the search bar above.'}
        </p>
      </header>

      {results.length === 0 ? (
        <div className="rounded-xl border border-line bg-panel p-10 text-center text-sm text-muted">
          {keyword || genre
            ? 'No anime matched this query. The source may be temporarily unavailable.'
            : 'Type a keyword in the search bar to find anime.'}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
          {results.map((anime, index) => (
            <AnimeCard key={`${anime.id}-${index}`} anime={anime} />
          ))}
        </div>
      )}

      {pageInfo && (pageInfo.hasNextPage || pageInfo.currentPage > 1) ? (
        <div className="flex items-center justify-center gap-3 pt-2">
          {pageInfo.currentPage > 1 ? (
            <Link
              href={pageHref(keyword, genre, pageInfo.currentPage - 1)}
              className="rounded-full border border-line bg-panel px-4 py-2 text-sm font-semibold text-ink transition hover:border-pastel hover:text-pastel"
            >
              Previous
            </Link>
          ) : null}
          <span className="text-xs text-muted">
            Page {pageInfo.currentPage} of {pageInfo.totalPages}
          </span>
          {pageInfo.hasNextPage ? (
            <Link
              href={pageHref(keyword, genre, pageInfo.currentPage + 1)}
              className="rounded-full bg-pastel px-4 py-2 text-sm font-bold text-[#111111]"
            >
              Next
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
