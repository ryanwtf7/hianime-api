export interface EpisodeCounts {
  sub: number | null;
  dub: number | null;
  eps: number | null;
}

export interface AnimeCard {
  title: string | null;
  alternativeTitle?: string | null;
  id: string | null;
  poster: string | null;
  type: string | null;
  duration?: string | null;
  is18Plus?: boolean;
  episodes: EpisodeCounts;
}

export interface TrendingAnime {
  title: string | null;
  alternativeTitle?: string | null;
  rank: number;
  id: string | null;
  poster: string | null;
}

export interface SpotlightAnime {
  title: string | null;
  alternativeTitle: string | null;
  id: string | null;
  poster: string | null;
  rank: number;
  type: string | null;
  quality: string | null;
  duration: string | null;
  aired: string | null;
  synopsis: string | null;
  episodes: EpisodeCounts;
}

export interface HomeData {
  spotlight: SpotlightAnime[];
  trending: TrendingAnime[];
  topAiring: AnimeCard[];
  mostPopular: AnimeCard[];
  mostFavorite: AnimeCard[];
  latestCompleted: AnimeCard[];
  latestEpisode: AnimeCard[];
  newAdded: AnimeCard[];
  topUpcoming: AnimeCard[];
  top10: {
    today: TrendingAnime[] | null;
    week: TrendingAnime[] | null;
    month: TrendingAnime[] | null;
  };
  genres: string[];
}

export interface DetailData {
  title: string | null;
  alternativeTitle: string | null;
  japanese: string | null;
  id: string | null;
  poster: string | null;
  rating: string | null;
  type: string | null;
  is18Plus: boolean;
  episodes: EpisodeCounts;
  synopsis: string | null;
  synonyms: string | null;
  aired: { from: string | null; to: string | null };
  premiered: string | null;
  duration: string | null;
  status: string | null;
  MAL_score: string | null;
  genres: string[];
  studios: string[];
  producers: string[];
  moreSeasons: {
    title: string | null;
    alternativeTitle: string | null;
    id: string | null;
    poster: string | null;
    isActive: boolean;
  }[];
  related: AnimeCard[];
  mostPopular: AnimeCard[];
  recommended: AnimeCard[];
}

export interface Episode {
  title: string | null;
  alternativeTitle: string | null;
  id: string | null;
  isFiller: boolean;
  episodeNumber: number;
  sub: boolean;
  dub: boolean;
  embedId: string | null;
  aniId: string | null;
  malId: string | null;
  fxSub: string | null;
  fxDub: string | null;
}

export interface ServerEntry {
  serverName: string | null;
  serverId: string | null;
  iframe: string;
}

export interface ServersResponse {
  episodeId: string;
  type: 'sub' | 'dub';
  servers: ServerEntry[];
}

export interface Suggestion {
  title: string | null;
  alternativeTitle: string | null;
  poster: string | null;
  id: string | null;
  aired: string | null;
  type: string | null;
  duration: string | null;
}

export interface ListPage {
  pageInfo: {
    currentPage: number;
    hasNextPage: boolean;
    totalPages: number;
  };
  response: (AnimeCard & { duration: string | null })[];
}
