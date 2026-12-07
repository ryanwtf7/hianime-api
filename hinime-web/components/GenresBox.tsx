import Link from 'next/link';

const slug = (genre: string) => genre.trim().toLowerCase().replace(/\s+/g, '-');

export default function GenresBox({ genres }: { genres: string[] }) {
  const list = genres.filter(Boolean);
  if (!list.length) return null;

  return (
    <section className="rounded-xl border border-line bg-panel">
      <div className="border-b border-line px-3 py-2.5">
        <h2 className="text-sm font-bold text-ink">Genres</h2>
      </div>
      <div className="grid grid-cols-2 gap-1 p-2">
        {list.map(genre => (
          <Link
            key={genre}
            href={`/search?genre=${encodeURIComponent(slug(genre))}`}
            className="truncate rounded-md px-2 py-1.5 text-[11px] font-medium capitalize text-muted transition hover:bg-panelsoft hover:text-pastel"
          >
            {genre}
          </Link>
        ))}
      </div>
    </section>
  );
}
