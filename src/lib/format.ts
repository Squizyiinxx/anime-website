import type { MediaFormat, MediaSeason, MediaStatus, MediaTitle } from '@/types/anilist';

export function getPreferredTitle(title?: MediaTitle | null): string {
  if (!title) return 'Tanpa Judul';
  return title.english || title.romaji || title.native || 'Tanpa Judul';
}

export function stripHtml(raw?: string | null): string {
  if (!raw) return 'Sinopsis belum tersedia untuk judul ini.';
  return raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?i>/gi, '')
    .replace(/<\/?b>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function formatScore(score?: number | null): string | null {
  if (score === null || score === undefined || score <= 0) return null;
  return (score / 10).toFixed(1);
}

export function formatCountdown(seconds: number): string {
  if (seconds <= 0) return 'Tayang sekarang';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}h ${hours}j`;
  if (hours > 0) return `${hours}j ${minutes}m`;
  return `${Math.max(1, minutes)}m`;
}

export function formatLocalClock(unixSeconds: number): string {
  const date = new Date(unixSeconds * 1000);
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function formatStatus(status?: MediaStatus | null): string {
  switch (status) {
    case 'RELEASING':
      return 'Sedang Tayang';
    case 'FINISHED':
      return 'Selesai';
    case 'NOT_YET_RELEASED':
      return 'Segera Tayang';
    case 'HIATUS':
      return 'Hiatus';
    case 'CANCELLED':
      return 'Dibatalkan';
    default:
      return 'Tidak Diketahui';
  }
}

export function formatFormat(format?: MediaFormat | null): string {
  switch (format) {
    case 'TV':
      return 'TV Series';
    case 'TV_SHORT':
      return 'TV Pendek';
    case 'MOVIE':
      return 'Film';
    case 'SPECIAL':
      return 'Spesial';
    case 'OVA':
      return 'OVA';
    case 'ONA':
      return 'ONA';
    case 'MUSIC':
      return 'Musik';
    case 'MANGA':
      return 'Manga';
    case 'NOVEL':
      return 'Light Novel';
    case 'ONE_SHOT':
      return 'One-Shot';
    default:
      return 'Anime';
  }
}

export function formatSeason(season?: MediaSeason | null, year?: number | null): string {
  const map: Record<MediaSeason, string> = {
    WINTER: 'Winter',
    SPRING: 'Spring',
    SUMMER: 'Summer',
    FALL: 'Fall',
  };
  if (season && year) return `${map[season]} ${year}`;
  if (year) return String(year);
  return 'TBA';
}

export function formatRelationType(relation: string): string {
  const map: Record<string, string> = {
    ADAPTATION: 'Adaptasi',
    PREQUEL: 'Prekuel',
    SEQUEL: 'Sekuel',
    PARENT: 'Cerita Utama',
    SIDE_STORY: 'Side Story',
    CHARACTER: 'Karakter',
    SUMMARY: 'Ringkasan',
    ALTERNATIVE: 'Alternatif',
    SPIN_OFF: 'Spin-Off',
    OTHER: 'Terkait',
    SOURCE: 'Sumber',
    COMPILATION: 'Kompilasi',
  };
  return map[relation] ?? relation.replace(/_/g, ' ');
}

export function formatSource(source?: string | null): string {
  if (!source) return 'Tidak Diketahui';
  const map: Record<string, string> = {
    ORIGINAL: 'Karya Orisinal',
    MANGA: 'Manga',
    LIGHT_NOVEL: 'Light Novel',
    VISUAL_NOVEL: 'Visual Novel',
    VIDEO_GAME: 'Video Game',
    WEB_NOVEL: 'Web Novel',
    NOVEL: 'Novel',
    OTHER: 'Lainnya',
  };
  return map[source] ?? source.replace(/_/g, ' ');
}

export function formatCompactNumber(num?: number | null): string {
  if (!num) return '0';
  return new Intl.NumberFormat('id-ID', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(num);
}

export function getCurrentAndNextSeason(): {
  season: MediaSeason;
  year: number;
  nextSeason: MediaSeason;
  nextYear: number;
} {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  if (month <= 3) {
    return { season: 'WINTER', year, nextSeason: 'SPRING', nextYear: year };
  }
  if (month <= 6) {
    return { season: 'SPRING', year, nextSeason: 'SUMMER', nextYear: year };
  }
  if (month <= 9) {
    return { season: 'SUMMER', year, nextSeason: 'FALL', nextYear: year };
  }
  return { season: 'FALL', year, nextSeason: 'WINTER', nextYear: year + 1 };
}

export function sanitizeHexColor(color?: string | null): string {
  if (color && /^#[0-9a-fA-F]{6}$/.test(color)) {
    return color;
  }
  return '#F5B731';
}
