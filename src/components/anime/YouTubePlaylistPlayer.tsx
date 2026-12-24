interface YouTubePlaylistPlayerProps {
  listId: string | null;
  videoId: string | null;
  selectedIndex: number;
  autoPlay: boolean;
  title: string;
}

export function YouTubePlaylistPlayer({
  listId,
  videoId,
  selectedIndex,
  autoPlay,
  title,
}: YouTubePlaylistPlayerProps) {
  const autoParam = autoPlay ? '&autoplay=1' : '';

  const embedUrl = videoId
    ? `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?rel=0${autoParam}`
    : listId
    ? `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(listId)}&index=${selectedIndex + 1}&rel=0${autoParam}`
    : '';

  if (!embedUrl) return null;

  return (
    <iframe
      key={embedUrl}
      src={embedUrl}
      title={title}
      className="h-full w-full bg-black"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      referrerPolicy="strict-origin-when-cross-origin"
      allowFullScreen
    />
  );
}
