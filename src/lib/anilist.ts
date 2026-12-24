import type {
  AiringScheduleEntry,
  ExploreFilters,
  HomeFeedData,
  MediaCardItem,
  MediaDetailItem,
  MediaSort,
  MediaType,
  PaginatedMedia,
} from '@/types/anilist';
import { getCurrentAndNextSeason } from './format';
import { hasPlayableYouTubeLinks } from './streaming';

const ANILIST_ENDPOINT = 'https://graphql.anilist.co';

const CARD_FIELDS = `
  id
  idMal
  type
  title {
    romaji
    english
    native
  }
  bannerImage
  coverImage {
    extraLarge
    large
    color
  }
  description(asHtml: false)
  averageScore
  popularity
  episodes
  chapters
  volumes
  duration
  status
  format
  season
  seasonYear
  startDate {
    year
    month
    day
  }
  genres
  trailer {
    id
    site
    thumbnail
  }
  nextAiringEpisode {
    airingAt
    timeUntilAiring
    episode
  }
  studios(isMain: true) {
    nodes {
      name
    }
  }
  externalLinks {
    site
    url
    type
  }
`;

interface GraphQLResponse<T> {
  data?: T;
  errors?: { message: string; status?: number }[];
}

async function queryAniList<T>(
  query: string,
  variables: Record<string, unknown> = {},
  signal?: AbortSignal,
  attempt = 0
): Promise<T> {
  const response = await fetch(ANILIST_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ query, variables }),
    signal,
  });

  if (response.status === 429 && attempt < 2) {
    const retryAfter = Number(response.headers.get('Retry-After') || '2');
    await new Promise((resolve) => setTimeout(resolve, Math.min(retryAfter, 5) * 1000));
    return queryAniList<T>(query, variables, signal, attempt + 1);
  }

  const json = (await response.json()) as GraphQLResponse<T>;

  if (!response.ok || json.errors?.length) {
    const message = json.errors?.[0]?.message || `AniList API error (${response.status})`;
    throw new Error(message);
  }

  if (!json.data) {
    throw new Error('Data kosong dari AniList API.');
  }

  return json.data;
}

export async function fetchHomeFeed(signal?: AbortSignal): Promise<HomeFeedData> {
  const { season, year, nextSeason, nextYear } = getCurrentAndNextSeason();

  const query = `
    query HomeFeed(
      $season: MediaSeason,
      $year: Int,
      $nextSeason: MediaSeason,
      $nextYear: Int
    ) {
      trending: Page(page: 1, perPage: 12) {
        media(type: ANIME, sort: TRENDING_DESC, isAdult: false) {
          ${CARD_FIELDS}
        }
      }
      freeYoutube: Page(page: 1, perPage: 24) {
        media(type: ANIME, licensedBy: "YouTube", sort: POPULARITY_DESC, isAdult: false) {
          ${CARD_FIELDS}
        }
      }
      bstation: Page(page: 1, perPage: 12) {
        media(type: ANIME, licensedBy: "Bilibili TV", sort: TRENDING_DESC, isAdult: false) {
          ${CARD_FIELDS}
        }
      }
      seasonal: Page(page: 1, perPage: 12) {
        media(
          type: ANIME,
          season: $season,
          seasonYear: $year,
          sort: POPULARITY_DESC,
          isAdult: false
        ) {
          ${CARD_FIELDS}
        }
      }
      topRated: Page(page: 1, perPage: 12) {
        media(type: ANIME, sort: SCORE_DESC, isAdult: false) {
          ${CARD_FIELDS}
        }
      }
      upcoming: Page(page: 1, perPage: 12) {
        media(
          type: ANIME,
          season: $nextSeason,
          seasonYear: $nextYear,
          sort: POPULARITY_DESC,
          isAdult: false
        ) {
          ${CARD_FIELDS}
        }
      }
      movies: Page(page: 1, perPage: 10) {
        media(type: ANIME, format: MOVIE, sort: POPULARITY_DESC, isAdult: false) {
          ${CARD_FIELDS}
        }
      }
      genres: GenreCollection
    }
  `;

  const data = await queryAniList<{
    trending: { media: MediaCardItem[] };
    freeYoutube: { media: MediaCardItem[] };
    bstation: { media: MediaCardItem[] };
    seasonal: { media: MediaCardItem[] };
    topRated: { media: MediaCardItem[] };
    upcoming: { media: MediaCardItem[] };
    movies: { media: MediaCardItem[] };
    genres: string[];
  }>(query, { season, year, nextSeason, nextYear }, signal);

  return {
    trending: data.trending.media,
    freeYoutube: data.freeYoutube.media.filter((item) => hasPlayableYouTubeLinks(item.externalLinks)).slice(0, 12),
    bstation: data.bstation.media,
    seasonal: data.seasonal.media,
    topRated: data.topRated.media,
    upcoming: data.upcoming.media,
    movies: data.movies.media,
    genres: data.genres.filter((g) => g.toLowerCase() !== 'hentai' && g.toLowerCase() !== 'ecchi'),
  };
}

export async function fetchGenres(signal?: AbortSignal): Promise<string[]> {
  const data = await queryAniList<{ GenreCollection: string[] }>(
    'query { GenreCollection }',
    {},
    signal
  );
  return data.GenreCollection.filter(
    (g) => g.toLowerCase() !== 'hentai' && g.toLowerCase() !== 'ecchi'
  );
}

export async function fetchExploreMedia(
  filters: ExploreFilters,
  signal?: AbortSignal
): Promise<PaginatedMedia> {
  const query = `
    query ExploreMedia(
      $page: Int,
      $perPage: Int,
      $type: MediaType,
      $search: String,
      $genre: String,
      $format: MediaFormat,
      $status: MediaStatus,
      $licensedBy: String,
      $seasonYear: Int,
      $sort: [MediaSort]
    ) {
      Page(page: $page, perPage: $perPage) {
        pageInfo {
          total
          currentPage
          lastPage
          hasNextPage
          perPage
        }
        media(
          type: $type,
          search: $search,
          genre: $genre,
          format: $format,
          status: $status,
          licensedBy: $licensedBy,
          seasonYear: $seasonYear,
          sort: $sort,
          isAdult: false
        ) {
          ${CARD_FIELDS}
        }
      }
    }
  `;

  const variables: Record<string, unknown> = {
    page: filters.page ?? 1,
    perPage: filters.perPage ?? 24,
    type: filters.type ?? 'ANIME',
    sort: [filters.sort ?? (filters.search ? 'SEARCH_MATCH' : 'POPULARITY_DESC')],
  };

  if (filters.search?.trim()) variables.search = filters.search.trim();
  if (filters.genre) variables.genre = filters.genre;
  if (filters.format) variables.format = filters.format;
  if (filters.status) variables.status = filters.status;
  if (filters.licensedBy) variables.licensedBy = filters.licensedBy;
  if (filters.seasonYear) variables.seasonYear = Number(filters.seasonYear);

  const data = await queryAniList<{ Page: PaginatedMedia }>(query, variables, signal);
  return data.Page;
}

export async function fetchQuickSearch(
  search: string,
  type: MediaType,
  signal?: AbortSignal
): Promise<MediaCardItem[]> {
  if (search.trim().length < 2) return [];
  const query = `
    query QuickSearch($search: String, $type: MediaType) {
      Page(page: 1, perPage: 8) {
        media(search: $search, type: $type, isAdult: false, sort: [SEARCH_MATCH, POPULARITY_DESC]) {
          ${CARD_FIELDS}
        }
      }
    }
  `;
  const data = await queryAniList<{ Page: { media: MediaCardItem[] } }>(
    query,
    { search: search.trim(), type },
    signal
  );
  return data.Page.media;
}

export async function fetchMediaDetail(
  id: number,
  type: MediaType = 'ANIME',
  signal?: AbortSignal
): Promise<MediaDetailItem> {
  const detailFields = `
    ${CARD_FIELDS}
    favourites
    source
    siteUrl
    rankings {
      rank
      type
      allTime
      context
    }
    externalLinks {
      id
      site
      url
      type
      icon
      color
      language
    }
    streamingEpisodes {
      title
      thumbnail
      url
      site
    }
    characters(perPage: 10, sort: [ROLE, FAVOURITES_DESC]) {
      edges {
        role
        node {
          id
          name {
            full
          }
          image {
            large
          }
        }
        voiceActors(language: JAPANESE, sort: FAVOURITES_DESC) {
          id
          name {
            full
          }
          image {
            medium
          }
          languageV2
        }
      }
    }
    relations {
      edges {
        relationType(version: 2)
        node {
          id
          type
          title {
            romaji
            english
            native
          }
          coverImage {
            large
          }
          format
          status
          averageScore
        }
      }
    }
    recommendations(perPage: 10, sort: RATING_DESC) {
      nodes {
        mediaRecommendation {
          ${CARD_FIELDS}
        }
      }
    }
  `;

  const queryById = `
    query MediaDetail($id: Int, $type: MediaType) {
      Media(id: $id, type: $type, isAdult: false) {
        ${detailFields}
      }
    }
  `;

  try {
    const data = await queryAniList<{ Media: MediaDetailItem }>(
      queryById,
      { id, type },
      signal
    );
    return data.Media;
  } catch {
    // Graceful fallback if someone opens a legacy MyAnimeList ID link (/details/:malId)
    const queryByMal = `
      query MediaDetailByMal($idMal: Int, $type: MediaType) {
        Media(idMal: $idMal, type: $type, isAdult: false) {
          ${detailFields}
        }
      }
    `;
    const data = await queryAniList<{ Media: MediaDetailItem }>(
      queryByMal,
      { idMal: id, type },
      signal
    );
    return data.Media;
  }
}

export async function fetchDaySchedule(
  startUnix: number,
  endUnix: number,
  signal?: AbortSignal
): Promise<AiringScheduleEntry[]> {
  const query = `
    query DaySchedule($start: Int, $end: Int) {
      Page(page: 1, perPage: 50) {
        airingSchedules(airingAt_greater: $start, airingAt_lesser: $end, sort: TIME) {
          id
          airingAt
          timeUntilAiring
          episode
          media {
            isAdult
            ${CARD_FIELDS}
          }
        }
      }
    }
  `;

  const data = await queryAniList<{ Page: { airingSchedules: AiringScheduleEntry[] } }>(
    query,
    { start: startUnix, end: endUnix },
    signal
  );

  return data.Page.airingSchedules.filter(
    (entry) => entry.media && !entry.media.isAdult && entry.media.format !== 'MUSIC'
  );
}

export async function fetchMoviesCatalog(
  sort: MediaSort,
  page: number,
  signal?: AbortSignal
): Promise<PaginatedMedia> {
  return fetchExploreMedia(
    {
      type: 'ANIME',
      format: 'MOVIE',
      sort,
      page,
      perPage: 20,
    },
    signal
  );
}

export async function fetchMangaCatalog(
  sort: MediaSort,
  search: string,
  page: number,
  signal?: AbortSignal
): Promise<PaginatedMedia> {
  return fetchExploreMedia(
    {
      type: 'MANGA',
      sort,
      search,
      page,
      perPage: 20,
    },
    signal
  );
}
