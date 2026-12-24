import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Bookmark,
  BookOpen,
  CalendarDays,
  Compass,
  Film,
  Home,
  Info,
  LogIn,
  PlayCircle,
  Search,
  User,
} from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { SearchModal } from '@/components/layout/SearchModal';
import { useAuth } from '@/hooks/useAuth';
import { useWatchlist } from '@/hooks/useWatchlist';

const NAV_ITEMS = [
  { to: '/', label: 'Beranda', icon: Home, end: true },
  { to: '/free', label: 'Gratis di Web', icon: PlayCircle },
  { to: '/explore', label: 'Jelajah', icon: Compass },
  { to: '/schedule', label: 'Jadwal', icon: CalendarDays },
  { to: '/movie', label: 'Film', icon: Film },
  { to: '/manga', label: 'Manga', icon: BookOpen },
  { to: '/about', label: 'Tentang', icon: Info },
];

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { user, profileAvatarUrl } = useAuth();
  const { items } = useWatchlist();
  const { pathname } = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (
        e.key === '/' &&
        !searchOpen &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen]);

  const isTransparentTop =
    (pathname === '/' || pathname.startsWith('/details/') || pathname.startsWith('/manga/')) && !isScrolled;

  const mobileTabs = [
    { to: '/', label: 'Beranda', icon: Home, end: true },
    { to: '/free', label: 'Gratis', icon: PlayCircle },
    { to: '/explore', label: 'Jelajah', icon: Compass },
    { to: '/watchlist', label: 'List', icon: Bookmark },
    { to: user ? '/profile' : '/auth', label: user ? 'Akun' : 'Masuk', icon: User },
  ];

  const userInitial = user?.name?.trim()?.charAt(0)?.toUpperCase() || 'A';

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
          isTransparentTop
            ? 'bg-gradient-to-b from-[#07090F]/90 via-[#07090F]/45 to-transparent border-b border-transparent'
            : 'bg-[#07090F]/82 backdrop-blur-xl border-b border-white/8 shadow-lg shadow-black/25'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:h-18 sm:px-6 lg:px-8">
          <Link to="/" aria-label="Animexx Beranda">
            <BrandLogo />
          </Link>

          <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
            {NAV_ITEMS.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#F5B731]/14 text-[#FCD34D]'
                      : 'text-slate-300 hover:bg-white/6 hover:text-white'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Buka pencarian cepat"
              className="group flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300 transition hover:border-[#F5B731]/45 hover:bg-white/10 hover:text-white"
            >
              <Search className="h-4 w-4 text-[#F5B731]" />
              <span className="hidden xl:inline text-xs font-medium text-slate-400 group-hover:text-slate-200">
                Cari...
              </span>
              <kbd className="hidden rounded-md border border-white/10 bg-black/40 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 xl:inline-block">
                Ctrl K
              </kbd>
            </button>

            <NavLink
              to="/watchlist"
              aria-label="Watchlist Saya"
              className={({ isActive }) =>
                `relative hidden sm:inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                  isActive
                    ? 'border-[#F5B731]/50 bg-[#F5B731]/15 text-[#FCD34D]'
                    : 'border-white/10 bg-white/5 text-slate-200 hover:border-white/20 hover:bg-white/10'
                }`
              }
            >
              <Bookmark className="h-4 w-4" />
              <span className="hidden md:inline text-xs">Watchlist</span>
              {user && items.length > 0 ? (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F5B731] px-1.5 text-[11px] font-bold text-[#07090F] tabular-nums">
                  {items.length}
                </span>
              ) : null}
            </NavLink>

            {user ? (
              <NavLink
                to="/profile"
                className={({ isActive }) =>
                  `hidden sm:inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                    isActive
                      ? 'border-[#F5B731]/60 bg-[#F5B731]/16 text-[#FCD34D]'
                      : 'border-white/10 bg-white/5 text-white hover:border-white/25'
                  }`
                }
              >
                {(profileAvatarUrl || user.image) ? (
                  <img src={(profileAvatarUrl || user.image)!} alt={user.name} className="h-6 w-6 rounded-lg object-cover" />
                ) : (
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#F5B731] text-[11px] font-extrabold text-[#07090F]">
                    {userInitial}
                  </span>
                )}
                <span className="hidden max-w-24 truncate md:inline">{user.name}</span>
              </NavLink>
            ) : (
              <NavLink
                to="/auth"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5B731] px-3.5 py-2 text-xs font-extrabold text-[#07090F] transition hover:bg-[#FFCA4B]"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Masuk</span>
              </NavLink>
            )}
          </div>
        </div>
      </header>

      <nav
        aria-label="Navigasi mobile"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-[#080B12]/94 backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 px-2 py-1.5">
          {mobileTabs.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                  isActive ? 'text-[#F5B731]' : 'text-slate-400 hover:text-slate-200'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
              {to === '/watchlist' && user && items.length > 0 ? (
                <span className="absolute right-3 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F5B731] px-1 text-[9px] font-extrabold text-[#07090F]">
                  {items.length > 9 ? '9+' : items.length}
                </span>
              ) : null}
            </NavLink>
          ))}
        </div>
      </nav>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}


