export interface UserHubActivitySummary {
  userId: string;
  branch: string;
  totalSaved: number;
  watchingCount: number;
  planCount: number;
  completedCount: number;
  totalEpisodesWatched: number;
  hasCustomAvatar: boolean;
  lastActivityAt: string | null;
}

export interface CommunityTrendingItem {
  id: number;
  type: 'ANIME' | 'MANGA';
  title: string;
  coverImage: string;
  format: string | null;
  score: number | null;
  saveCount: number;
}

export async function fetchUserHubActivity(
  baseUrl: string,
  token: string
): Promise<UserHubActivitySummary | null> {
  if (!baseUrl || !token) return null;
  const res = await fetch(`${baseUrl}/me/activity`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) return null;
  return (await res.json()) as UserHubActivitySummary;
}

export async function fetchCommunityTrending(
  baseUrl: string
): Promise<{ branch: string; items: CommunityTrendingItem[] }> {
  if (!baseUrl) return { branch: '', items: [] };
  try {
    const res = await fetch(`${baseUrl}/community-trending`);
    if (!res.ok) return { branch: '', items: [] };
    return (await res.json()) as { branch: string; items: CommunityTrendingItem[] };
  } catch {
    return { branch: '', items: [] };
  }
}
