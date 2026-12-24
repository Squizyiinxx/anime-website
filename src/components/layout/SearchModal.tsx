import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Film, Loader2, Search, Star, X } from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';
import { useQuickSearch } from '@/hooks/useAnimeQueries';
import { formatFormat, formatScore, getPreferredTitle } from '@/lib/format';
import type { MediaType } from '@/types/anilist';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

const POPULAR_SUGGESTIONS = ['One Piece', 'Frieren', 'Jujutsu Kaisen', 'Solo Leveling', 'Dandadan', 'Attack on Titan'];

export function SearchModal({ open, onClose }: SearchModalProps) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [mediaType, setMediaType] = useState<MediaType>('ANIME');
  const debouncedQuery = useDebounce(query, 320);

  const { data: results = [], isFetching } = useQuickSearch(debouncedQuery, mediaType);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const goToDetail = (id: number, type: MediaType) => {
    onClose();
    setQuery('');
    navigate(type === 'MANGA' ? `/manga/${id}` : `/details/${id}`);
  };

  const handleFullSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    onClose();
    if (mediaType === 'MANGA') {
      navigate(`/manga?q=${encodeURIComponent(query.trim())}`);
    } else {
      navigate(`/explore?q=${encodeURIComponent(query.trim())}`);
    }
    setQuery('');
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-start justify-center bg-black/75 px-4 pt-16 backdrop-blur-md sm:pt-24"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Pencarian cepat Anime dan Manga"
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-3xl border border-white/12 bg-[#0E121C] shadow-2xl shadow-black/80"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleFullSearch} className="flex items-center gap-3 border-b border-white/8 px-4 py-3.5 sm:px-5">
          <Search className="h-5 w-5 shrink-0 text-[#F5B731]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              mediaType === 'ANIME'
                ? 'Cari judul anime, film, atau serial...'
                : 'Cari judul manga atau light novel...'
            }
            className="w-full bg-transparent text-base text-white placeholder-slate-500 focus:outline-none"
          />
          {isFetching ? <Loader2 className="h-4.5 w-4.5 shrink-0 animate-spin text-[#F5B731]" /> : null}
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Hapus pencarian"
              className="cursor-pointer rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            className="hidden cursor-pointer rounded-lg border border-white/10 px-2 py-1 text-[11px] font-semibold text-slate-400 transition hover:text-white sm:inline-block"
          >
            ESC
          </button>
        </form>

        <div className="flex items-center justify-between border-b border-white/6 bg-[#0A0D15] px-4 py-2.5 sm:px-5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMediaType('ANIME')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                mediaType === 'ANIME'
                  ? 'bg-[#F5B731] text-[#07090F]'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Film className="h-3.5 w-3.5" />
              Anime
            </button>
            <button
              type="button"
              onClick={() => setMediaType('MANGA')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                mediaType === 'MANGA'
                  ? 'bg-[#38BDF8] text-[#07090F]'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Manga
            </button>
          </div>
          {query.trim().length >= 2 ? (
            <button
              type="button"
              onClick={handleFullSearch}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#F5B731] hover:underline"
            >
              Lihat semua hasil
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3 sm:p-4">
          {debouncedQuery.trim().length < 2 ? (
            <div className="py-4">
              <p className="mb-3 px-1 text-xs font-semibold tracking-wider text-slate-400 uppercase">
                Pencarian Populer
              </p>
              <div className="flex flex-wrap gap-2">
                {POPULAR_SUGGESTIONS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="cursor-pointer rounded-xl border border-white/8 bg-white/4 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-[#F5B731]/50 hover:bg-[#F5B731]/10 hover:text-[#FCD34D]"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          ) : results.length === 0 && !isFetching ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-slate-300">
                Tidak ada hasil untuk &ldquo;{debouncedQuery}&rdquo;
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Coba gunakan judul bahasa Inggris atau Romaji Jepang.
              </p>
            </div>
          ) : (
            <ul className="space-y-1.5">
              {results.map((item) => {
                const title = getPreferredTitle(item.title);
                const score = formatScore(item.averageScore);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => goToDetail(item.id, item.type)}
                      className="flex w-full cursor-pointer items-center gap-3.5 rounded-2xl p-2 text-left transition hover:bg-white/6"
                    >
                      <img
                        src={item.coverImage.large}
                        alt={title}
                        loading="lazy"
                        className="h-16 w-11 shrink-0 rounded-lg object-cover bg-slate-900"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm font-bold text-white">
                          {title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span className="rounded-md bg-white/6 px-1.5 py-0.5 text-[11px] font-medium text-slate-300">
                            {formatFormat(item.format)}
                          </span>
                          {item.seasonYear || item.startDate?.year ? (
                            <span>{item.seasonYear || item.startDate?.year}</span>
                          ) : null}
                          {item.episodes ? <span>• {item.episodes} Ep</span> : null}
                          {item.chapters ? <span>• {item.chapters} Ch</span> : null}
                        </div>
                      </div>
                      {score ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#F5B731]/14 px-2 py-1 text-xs font-bold text-[#F5B731] tabular-nums">
                          <Star className="h-3 w-3 fill-[#F5B731]" />
                          {score}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
