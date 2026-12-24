export type MediaType = 'ANIME' | 'MANGA';

export type MediaFormat =
  | 'TV'
  | 'TV_SHORT'
  | 'MOVIE'
  | 'SPECIAL'
  | 'OVA'
  | 'ONA'
  | 'MUSIC'
  | 'MANGA'
  | 'NOVEL'
  | 'ONE_SHOT';

export type MediaStatus =
  | 'FINISHED'
  | 'RELEASING'
  | 'NOT_YET_RELEASED'
  | 'CANCELLED'
  | 'HIATUS';

export type MediaSeason = 'WINTER' | 'SPRING' | 'SUMMER' | 'FALL';

export type MediaSort =
  | 'TRENDING_DESC'
  | 'POPULARITY_DESC'
  | 'SCORE_DESC'
  | 'START_DATE_DESC'
  | 'FAVOURITES_DESC';

export interface MediaTitle {
  romaji: string;
  english: string | null;
  native: string | null;
}

export interface CoverImage {
  extraLarge: string;
  large: string;
  medium?: string;
  color: string | null;
}

export interface MediaTrailer {
  id: string;
  site: string;
  thumbnail: string | null;
}

export interface NextAiringEpisode {
  airingAt: number;
  timeUntilAiring: number;
  episode: number;
}

export interface ExternalLink {
  id?: number;
  site: string;
  url: string;
  type: 'INFO' | 'STREAMING' | 'SOCIAL' | null;
  icon: string | null;
  color: string | null;
  language: string | null;
}

export interface StreamingEpisode {
  title: string | null;
  thumbnail: string | null;
  url: string | null;
  site: string | null;
}

export interface MediaCardItem {
  id: number;
  idMal: number | null;
  type: MediaType;
  title: MediaTitle;
  bannerImage: string | null;
  coverImage: CoverImage;
  description: string | null;
  averageScore: number | null;
  popularity: number | null;
  episodes: number | null;
  chapters: number | null;
  volumes: number | null;
  duration: number | null;
  status: MediaStatus | null;
  format: MediaFormat | null;
  season: MediaSeason | null;
  seasonYear: number | null;
  startDate?: {
    year: number | null;
    month: number | null;
    day: number | null;
  } | null;
  genres: string[];
  trailer?: MediaTrailer | null;
  nextAiringEpisode?: NextAiringEpisode | null;
  studios?: {
    nodes: { name: string }[];
  } | null;
  externalLinks?: ExternalLink[];
}

export interface CharacterEdge {
  role: 'MAIN' | 'SUPPORTING' | 'BACKGROUND';
  node: {
    id: number;
    name: { full: string };
    image: { large: string };
  };
  voiceActors: {
    id: number;
    name: { full: string };
    image: { medium: string };
    languageV2?: string;
  }[];
}

export interface RelationEdge {
  relationType: string;
  node: {
    id: number;
    type: MediaType;
    title: MediaTitle;
    coverImage: { large: string };
    format: MediaFormat | null;
    status: MediaStatus | null;
    averageScore: number | null;
  };
}

export interface MediaDetailItem extends MediaCardItem {
  favourites: number | null;
  source: string | null;
  siteUrl: string;
  rankings?: {
    rank: number;
    type: 'RATED' | 'POPULAR';
    allTime: boolean;
    context: string;
  }[];
  externalLinks: ExternalLink[];
  streamingEpisodes: StreamingEpisode[];
  characters: {
    edges: CharacterEdge[];
  };
  relations: {
    edges: RelationEdge[];
  };
  recommendations: {
    nodes: {
      mediaRecommendation: MediaCardItem | null;
    }[];
  };
}

export interface PageInfo {
  total: number;
  currentPage: number;
  lastPage: number;
  hasNextPage: boolean;
  perPage: number;
}

export interface PaginatedMedia {
  pageInfo: PageInfo;
  media: MediaCardItem[];
}

export interface HomeFeedData {
  trending: MediaCardItem[];
  freeYoutube: MediaCardItem[];
  bstation: MediaCardItem[];
  seasonal: MediaCardItem[];
  topRated: MediaCardItem[];
  upcoming: MediaCardItem[];
  movies: MediaCardItem[];
  genres: string[];
}

export interface KitsuStreamingLink {
  id: string;
  site: string;
  url: string;
  subs: string[];
  dubs: string[];
}

export interface KitsuEpisode {
  id: string;
  number: number;
  title: string;
  synopsis: string | null;
  airdate: string | null;
  length: number | null;
  thumbnail: string | null;
}

export interface KitsuEnrichment {
  kitsuId: string | null;
  streamingLinks: KitsuStreamingLink[];
  episodes: KitsuEpisode[];
}

export interface AiringScheduleEntry {
  id: number;
  airingAt: number;
  timeUntilAiring: number;
  episode: number;
  media: MediaCardItem & { isAdult?: boolean };
}

export interface ExploreFilters {
  type?: MediaType;
  search?: string;
  genre?: string;
  format?: MediaFormat | '';
  status?: MediaStatus | '';
  licensedBy?: string;
  sort?: MediaSort;
  seasonYear?: number | '';
  page?: number;
  perPage?: number;
}

export type WatchlistStatus = 'watching' | 'plan' | 'completed';

export interface WatchlistEntry {
  id: number;
  type: MediaType;
  title: string;
  coverImage: string;
  score: number | null;
  format: MediaFormat | null;
  episodes: number | null;
  chapters: number | null;
  status: WatchlistStatus;
  watchedEpisodes: number[];
  lastWatchedEpisode?: number | null;
  updatedAt: number;
}
