import WatchClient from '@/components/WatchClient';

export default function WatchPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { ep?: string };
}) {
  const id = decodeURIComponent(params.id);
  const parsed = Number(searchParams.ep);
  const initialEpisode = Number.isFinite(parsed) && parsed > 0 ? parsed : null;

  return <WatchClient id={id} initialEpisode={initialEpisode} />;
}
