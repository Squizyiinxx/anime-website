import { lazy, Suspense } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/context/AuthProvider';
import { WatchlistProvider } from '@/context/WatchlistProvider';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { ScrollToTop } from '@/components/layout/ScrollToTop';
import { CardGridSkeleton } from '@/components/ui/Skeletons';
import { fetchHomeFeed } from '@/lib/anilist';
import HomePage from '@/pages/HomePage';
const ExplorePage = lazy(() => import('@/pages/ExplorePage'));
const SchedulePage = lazy(() => import('@/pages/SchedulePage'));
const DetailPage = lazy(() => import('@/pages/DetailPage'));
const WatchPage = lazy(() => import('@/pages/WatchPage'));
const FreeWatchPage = lazy(() => import('@/pages/FreeWatchPage'));
const MoviePage = lazy(() => import('@/pages/MoviePage'));
const MangaPage = lazy(() => import('@/pages/MangaPage'));
const WatchlistPage = lazy(() => import('@/pages/WatchlistPage'));
const AuthPage = lazy(() => import('@/pages/AuthPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));
const AboutPage = lazy(() => import('@/pages/AboutPage'));
const ContactPage = lazy(() => import('@/pages/ContactPage'));
const PrivacyPage = lazy(() => import('@/pages/PrivacyPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      refetchOnWindowFocus: false,
    },
  },
});

if (typeof window !== 'undefined' && window.location.pathname === '/') {
  void queryClient.prefetchQuery({
    queryKey: ['home-feed'],
    queryFn: ({ signal }) => fetchHomeFeed(signal),
    staleTime: 1000 * 60 * 5,
  });
}

function RouteFallback() {
  return (
    <div className="min-h-screen bg-[#07090F] px-4 pb-20 pt-28 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <CardGridSkeleton count={12} />
      </div>
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="flex min-h-[75vh] flex-col items-center justify-center px-4 pt-24 text-center">
      <p className="font-display text-6xl font-bold text-[#F5B731]">404</p>
      <h1 className="mt-3 font-display text-2xl font-bold text-white">Halaman tidak ditemukan</h1>
      <p className="mt-2 max-w-md text-sm text-slate-400">
        Halaman yang kamu cari mungkin telah dipindahkan atau alamat URL tidak sesuai.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-xl bg-[#F5B731] px-5 py-2.5 text-sm font-extrabold text-[#07090F] transition hover:bg-[#FFCA4B]"
      >
        Kembali ke Beranda
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <WatchlistProvider>
            <ScrollToTop />
            <div className="flex min-h-screen w-full flex-col overflow-x-clip bg-[#07090F] text-[#F8FAFC]">
              <Navbar />
              <main className="min-w-0 w-full flex-1">
                <Suspense fallback={<RouteFallback />}>
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/explore" element={<ExplorePage />} />
                    <Route path="/searchByGenre" element={<ExplorePage />} />
                    <Route path="/schedule" element={<SchedulePage />} />
                    <Route path="/movie" element={<MoviePage />} />
                    <Route path="/manga" element={<MangaPage />} />
                    <Route path="/manga/:id" element={<DetailPage mediaType="MANGA" />} />
                    <Route path="/details/:id" element={<DetailPage mediaType="ANIME" />} />
                    <Route path="/anime/:id" element={<DetailPage mediaType="ANIME" />} />
                    <Route path="/watch/:id" element={<WatchPage />} />
                    <Route path="/free" element={<FreeWatchPage />} />
                    <Route path="/watchlist" element={<WatchlistPage />} />
                    <Route path="/auth" element={<AuthPage />} />
                    <Route path="/profile" element={<ProfilePage />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/privacy" element={<PrivacyPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </Suspense>
              </main>
              <Footer />
            </div>
          </WatchlistProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
