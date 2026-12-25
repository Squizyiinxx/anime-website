import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { fetchYouTubePlaylistFeed, isValidYouTubeListId } from './shared/youtubeFeed.ts';
import { getAuthCapabilities } from './shared/auth.ts';
import { handleWatchlistRequest } from './shared/watchlistHandler.ts';
import { handleProfileRequest } from './shared/profileHandler.ts';
import { handleRealtimeWatchlistRequest } from './shared/realtimeHandler.ts';

const DEFAULT_SITE_URL = 'https://animexxa.netlify.app';

interface StaticRouteMeta {
  route: string;
  title: string;
  description: string;
  heading: string;
  paragraphs: string[];
  bullets: string[];
}

const STATIC_SEO_ROUTES: StaticRouteMeta[] = [
  {
    route: 'free',
    title: 'Nonton Anime Gratis & Resmi Sub Indo / Eng Sub | Animexx',
    description:
      'Nonton anime gratis dan legal dari YouTube Resmi (Muse Asia, Muse Indonesia, Ani-One), Bstation, dan iQIYI tanpa iklan pop-up berbahaya.',
    heading: 'Nonton Anime Gratis & Resmi di Animexx',
    paragraphs: [
      'Temukan koleksi anime berlisensi gratis yang dapat langsung diputar melalui kanal YouTube resmi seperti Muse Asia, Muse Indonesia, Ani-One Asia, dan Ani-One Indonesia tanpa pindah situs maupun pop-up mengganggu.',
      'Selain YouTube resmi, halaman ini juga merangkum serial populer gratis dan freemium berlisensi dengan subtitle Bahasa Indonesia di Bstation (Bilibili) dan iQIYI, lengkap dengan filter genre serta pencarian judul cepat.',
    ],
    bullets: [
      'Pemutar langsung untuk daftar episode penuh YouTube resmi (Muse Asia, Muse Indonesia, Ani-One).',
      'Katalog anime Sub Indo resmi di Bstation (Bilibili) dan iQIYI.',
      'Bebas diakses langsung tanpa perlu membuat akun atau berlangganan terlebih dahulu.',
    ],
  },
  {
    route: 'explore',
    title: 'Jelajah Katalog Anime Lengkap & Resmi | Animexx',
    description:
      'Cari dan filter ribuan katalog anime berdasarkan genre, status tayang, format TV/Movie/OVA, rating komunitas, dan platform streaming resmi.',
    heading: 'Jelajahi Katalog Anime Lengkap',
    paragraphs: [
      'Gunakan filter lengkap Animexx untuk menyaring ribuan judul anime berdasarkan genre favorit seperti Action, Adventure, Comedy, Drama, Fantasy, Romance, Sci-Fi, Mystery, dan Slice of Life.',
      'Kamu juga dapat mengurutkan berdasarkan anime yang sedang trending, rating tertinggi sepanjang masa, rilis musim terbaru, maupun memfilter berdasarkan ketersediaan di platform resmi seperti YouTube, Bstation, Netflix, Crunchyroll, dan iQIYI.',
    ],
    bullets: [
      'Filter lintas genre, status tayang (Sedang Tayang, Selesai, Segera Tayang), dan format (TV, Movie, OVA, ONA).',
      'Pencarian judul cepat beserta informasi skor komunitas dan tautan tempat nonton resmi.',
      'Terhubung dengan ruang tontonan dan pencatat progres episode pribadi.',
    ],
  },
  {
    route: 'schedule',
    title: 'Jadwal Tayang Anime Mingguan & Simulcast Terbaru | Animexx',
    description:
      'Cek jadwal rilis episode anime terbaru hari ini dan sepanjang minggu secara otomatis sesuai zona waktu perangkat kamu.',
    heading: 'Jadwal Tayang Anime Mingguan',
    paragraphs: [
      'Pantau jadwal simulcast episode anime terbaru setiap hari mulai dari Hari Ini, Besok, hingga tujuh hari ke depan. Seluruh jam tayang dikonversi secara otomatis mengikuti zona waktu lokal perangkat kamu (WIB, WITA, WIT, atau zona waktu global lainnya).',
      'Setiap kartu jadwal menampilkan nomor episode yang akan segera rilis, hitung mundur waktu tayang, skor komunitas, dan tautan cepat ke halaman detail serta tempat nonton resmi.',
    ],
    bullets: [
      'Kalender 7 hari lengkap dengan hitung mundur perilisan episode baru.',
      'Konversi jam tayang otomatis tanpa perlu menghitung selisih waktu Jepang secara manual.',
      'Akses satu klik menuju daftar episode dan platform streaming legal.',
    ],
  },
  {
    route: 'movie',
    title: 'Rekomendasi Anime Movie Terbaik & Terbaru | Animexx',
    description:
      'Daftar film layar lebar anime rating tertinggi, terpopuler, dan rilis terbaru lengkap dengan sinopsis serta link nonton resmi.',
    heading: 'Koleksi Anime Movie Pilihan',
    paragraphs: [
      'Jelajahi daftar film layar lebar anime terbaik dari berbagai studio ternama, mulai dari film terpopuler, rating tertinggi komunitas global, film yang sedang trending, hingga rilis layar lebar terbaru.',
      'Setiap film dilengkapi sinopsis ringkas, genre, tahun rilis, trailer resmi HD, serta panduan platform resmi untuk menontonnya secara legal dan aman.',
    ],
    bullets: [
      'Urutkan anime movie berdasarkan Terpopuler, Rating Tertinggi, Trending, dan Terbaru.',
      'Dilengkapi preview trailer HD dan rekomendasi film serupa.',
      'Tautan langsung menuju layanan streaming resmi yang menayangkan film terkait.',
    ],
  },
  {
    route: 'manga',
    title: 'Katalog Manga & Light Novel Populer Resmi | Animexx',
    description:
      'Jelajahi manga dan light novel terbaik lengkap dengan rating, jumlah chapter, dan tautan baca resmi seperti MANGA Plus.',
    heading: 'Perpustakaan Manga & Light Novel Resmi',
    paragraphs: [
      'Temukan manga dan light novel paling populer serta berperingkat tinggi lengkap dengan informasi jumlah chapter, status penerbitan, genre, sinopsis, dan adaptasi anime terkait.',
      'Seluruh tautan baca diarahkan ke penerbit dan aplikasi baca resmi seperti MANGA Plus by SHUEISHA, VIZ Media, dan sumber berlisensi lainnya demi mendukung kreator asli.',
    ],
    bullets: [
      'Pencarian cepat judul manga dan light novel berdasarkan popularitas, skor, dan favorit.',
      'Informasi chapter, volume, karakter, serta relasi adaptasi serial anime.',
      'Tautan baca legal ke MANGA Plus dan penyedia resmi.',
    ],
  },
  {
    route: 'about',
    title: 'Tentang Animexx - Portal Anime & Manga Resmi',
    description:
      'Kenali Animexx, portal eksplorasi anime, jadwal tayang, manga populer, dan tempat nonton resmi serta legal di Indonesia.',
    heading: 'Tentang Animexx',
    paragraphs: [
      'Animexx hadir untuk membantu penggemar anime dan manga di Indonesia menemukan tontonan berkualitas, memantau jadwal tayang mingguan, serta menonton secara gratis dan resmi melalui tampilan yang cepat, ringan, dan nyaman di HP maupun desktop.',
      'Demi keamanan pengunjung dan dukungan terhadap industri anime, Animexx tidak pernah menghosting atau membagikan video bajakan. Seluruh tontonan dan bacaan diarahkan langsung ke platform berlisensi resmi seperti YouTube (Muse Asia, Muse Indonesia, Ani-One), Bstation (Bilibili), iQIYI, Netflix, Crunchyroll, dan MANGA Plus.',
      'Animexx dikembangkan secara independen oleh Squizyiinxx. Kamu dapat menjelajah dan menonton gratis tanpa akun, atau membuat akun opsional untuk menyimpan Watchlist dan catatan episode lintas perangkat.',
    ],
    bullets: [
      'Katalog anime, movie, manga, dan jadwal simulcast lengkap dalam satu tempat.',
      'Pemutar langsung untuk serial YouTube berlisensi gratis tanpa iklan berbahaya.',
      'Kontak pengelola resmi melalui email wowmr51@gmail.com dan GitHub @Squizyiinxx.',
    ],
  },
  {
    route: 'contact',
    title: 'Kontak & Bantuan | Animexx',
    description:
      'Hubungi pengelola Animexx untuk laporan tautan streaming rusak, saran fitur, pertanyaan akun, atau permintaan penghapusan tautan resmi.',
    heading: 'Kontak & Bantuan Animexx',
    paragraphs: [
      'Jika kamu menemukan tautan episode yang tidak aktif, memiliki masukan pengembangan fitur, mengalami kendala akun Watchlist, atau merupakan perwakilan pemegang lisensi yang ingin berkomunikasi dengan kami, silakan hubungi pengelola Animexx melalui email resmi wowmr51@gmail.com.',
      'Laporan bug teknis dan usulan fitur juga dapat dikirim secara terbuka melalui halaman GitHub Issues di github.com/Squizyiinxx/anime-website. Sertakan judul anime atau URL halaman terkait agar kami dapat menindaklanjuti dengan cepat.',
    ],
    bullets: [
      'Email dukungan & legal: wowmr51@gmail.com',
      'Pelaporan bug terbuka: https://github.com/Squizyiinxx/anime-website/issues',
      'Animexx tidak menghosting video bajakan; seluruh tautan merujuk ke distributor resmi.',
    ],
  },
  {
    route: 'privacy',
    title: 'Kebijakan Privasi | Animexx',
    description:
      'Penjelasan lengkap mengenai data yang dikumpulkan, hak pengguna, akses tanpa login, dan keamanan akun di Animexx.',
    heading: 'Kebijakan Privasi Animexx',
    paragraphs: [
      'Animexx menghormati privasi seluruh pengunjung. Kamu dapat mengakses katalog anime, jadwal tayang mingguan, film anime, manga, serta menonton koleksi YouTube resmi secara gratis tanpa perlu membuat akun atau menyerahkan data pribadi.',
      'Apabila kamu memilih mendaftar akun melalui Email atau Google untuk menyimpan Watchlist dan progres episode, data yang disimpan terbatas pada nama tampilan, alamat email, catatan profil opsional, foto profil opsional, dan daftar tontonan pribadi. Data terisolasi per akun, tidak dijual ke pihak ketiga, dan dapat dihapus kapan saja melalui menu Profil/Watchlist atau email ke wowmr51@gmail.com.',
    ],
    bullets: [
      'Menjelajah dan menonton anime gratis tidak memerlukan login.',
      'Data akun Watchlist dan profil terisolasi per pengguna dengan autentikasi aman.',
      'Pengguna memegang kendali penuh untuk mengubah atau menghapus data pribadinya.',
    ],
  },
];

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildPrerenderedPageHtml(baseDistHtml: string, siteUrl: string, meta: StaticRouteMeta): string {
  const canonical = `${siteUrl}/${meta.route}`;
  const mainHtml = `
      <main style="max-width:860px;margin:0 auto;padding:48px 20px;font-family:system-ui,-apple-system,sans-serif;color:#e2e8f0;line-height:1.65">
        <h1 style="font-size:32px;font-weight:800;color:#ffffff;margin-bottom:14px">${escapeHtml(meta.heading)}</h1>
        ${meta.paragraphs.map((p) => `<p style="margin-bottom:14px;color:#cbd5e1">${escapeHtml(p)}</p>`).join('\n        ')}
        <h2 style="font-size:20px;font-weight:700;color:#f5b731;margin:22px 0 10px">Ringkasan Informasi</h2>
        <ul style="padding-left:20px;margin-bottom:20px;color:#cbd5e1">
          ${meta.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('\n          ')}
        </ul>
        <nav aria-label="Navigasi Animexx">
          <a href="/" style="color:#f5b731;margin-right:14px">Beranda</a>
          <a href="/free" style="color:#f5b731;margin-right:14px">Gratis di Web</a>
          <a href="/explore" style="color:#f5b731;margin-right:14px">Jelajah</a>
          <a href="/schedule" style="color:#f5b731;margin-right:14px">Jadwal</a>
          <a href="/about" style="color:#f5b731;margin-right:14px">Tentang</a>
          <a href="/contact" style="color:#f5b731;margin-right:14px">Kontak</a>
          <a href="/privacy" style="color:#f5b731">Privasi</a>
        </nav>
      </main>`;

  return baseDistHtml
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(meta.title)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/>/,
      `<meta name="description" content="${escapeHtml(meta.description)}" />`
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
      `<link rel="canonical" href="${escapeHtml(canonical)}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:url" content="${escapeHtml(canonical)}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:title" content="${escapeHtml(meta.title)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/>/,
      `<meta property="og:description" content="${escapeHtml(meta.description)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
      `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[\s\S]*?"\s*\/>/,
      `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`
    )
    .replace(/<div id="root">[\s\S]*?<\/div>\s*<script/, `<div id="root">${mainHtml}\n    </div>\n    <script`);
}

async function toWebRequest(req: IncomingMessage): Promise<Request> {
  const host = req.headers.host || 'localhost:5173';
  const url = new URL(req.url || '/', `http://${host}`);
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (typeof v === 'string') headers.set(k, v);
    else if (Array.isArray(v)) headers.set(k, v.join(', '));
  }

  const method = (req.method || 'GET').toUpperCase();
  let body: Buffer | undefined;
  if (method !== 'GET' && method !== 'HEAD') {
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    if (chunks.length > 0) body = Buffer.concat(chunks);
  }

  return new Request(url.toString(), {
    method,
    headers,
    body: body ? new Uint8Array(body) : undefined,
  });
}

async function sendWebResponse(webRes: Response, res: ServerResponse): Promise<void> {
  res.statusCode = webRes.status;
  webRes.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });
  const buf = Buffer.from(await webRes.arrayBuffer());
  res.end(buf);
}

function localApiPlugin(): Plugin {
  const middleware = async (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void
  ) => {
    const reqUrl = req.url || '';

    if (reqUrl.startsWith('/api/youtube-playlist')) {
      const parsed = new URL(reqUrl, 'http://localhost');
      const listId = parsed.searchParams.get('list')?.trim() ?? '';
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      if (!isValidYouTubeListId(listId)) {
        res.statusCode = 400;
        res.end(JSON.stringify({ items: [], error: 'Invalid playlist id' }));
        return;
      }
      try {
        const items = await fetchYouTubePlaylistFeed(listId);
        res.statusCode = 200;
        res.end(JSON.stringify({ items }));
      } catch {
        res.statusCode = 200;
        res.end(JSON.stringify({ items: [] }));
      }
      return;
    }

    if (reqUrl.startsWith('/api/auth/capabilities')) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.statusCode = 200;
      res.end(JSON.stringify(getAuthCapabilities()));
      return;
    }

    if (reqUrl.startsWith('/api/watchlist')) {
      const webReq = await toWebRequest(req);
      const webRes = await handleWatchlistRequest(webReq);
      await sendWebResponse(webRes, res);
      return;
    }

    if (reqUrl.startsWith('/api/profile')) {
      const webReq = await toWebRequest(req);
      const webRes = await handleProfileRequest(webReq);
      await sendWebResponse(webRes, res);
      return;
    }

    if (reqUrl.startsWith('/api/realtime/watchlist')) {
      const webReq = await toWebRequest(req);
      const webRes = await handleRealtimeWatchlistRequest(webReq);
      await sendWebResponse(webRes, res);
      return;
    }

    next();
  };

  return {
    name: 'animexx-local-api',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        void middleware(req, res, next);
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        void middleware(req, res, next);
      });
    },
  };
}

function seoSiteUrlPlugin(): Plugin {
  const getSiteUrl = () =>
    (process.env.VITE_SITE_URL || DEFAULT_SITE_URL).trim().replace(/\/+$/, '');
  const replaceOrigin = (raw: string, siteUrl: string) =>
    raw.split('__SITE_URL__').join(siteUrl);

  return {
    name: 'animexx-seo-site-url',
    transformIndexHtml(html) {
      return replaceOrigin(html, getSiteUrl());
    },
    closeBundle() {
      const siteUrl = getSiteUrl();
      const distDir = path.resolve(import.meta.dirname, './dist');
      for (const file of ['robots.txt', 'sitemap.xml', 'llms.txt']) {
        const target = path.join(distDir, file);
        if (fs.existsSync(target)) {
          const content = fs.readFileSync(target, 'utf8');
          fs.writeFileSync(target, replaceOrigin(content, siteUrl), 'utf8');
        }
      }

      const distIndexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(distIndexPath)) {
        const baseHtml = fs.readFileSync(distIndexPath, 'utf8');
        for (const meta of STATIC_SEO_ROUTES) {
          const outDir = path.join(distDir, meta.route);
          fs.mkdirSync(outDir, { recursive: true });
          fs.writeFileSync(
            path.join(outDir, 'index.html'),
            buildPrerenderedPageHtml(baseHtml, siteUrl, meta),
            'utf8'
          );
        }
      }
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  for (const [k, v] of Object.entries(env)) {
    if (process.env[k] === undefined) {
      process.env[k] = v;
    }
  }

  const rawViteAuth = (process.env.VITE_NEON_AUTH_URL || '').trim();
  const resolvedAuthUrl = /^https?:\/\//.test(rawViteAuth)
    ? rawViteAuth
    : (process.env.NEON_AUTH_BASE_URL || '').trim();
  const rawViteRt = (process.env.VITE_NEON_REALTIME_URL || '').trim();
  const resolvedRtUrl = /^wss?:\/\//.test(rawViteRt)
    ? rawViteRt
    : (process.env.NEON_REALTIME_URL || '').trim();

  return {
    define: {
      ...(resolvedAuthUrl
        ? { 'import.meta.env.VITE_NEON_AUTH_URL': JSON.stringify(resolvedAuthUrl) }
        : {}),
      ...(resolvedRtUrl
        ? { 'import.meta.env.VITE_NEON_REALTIME_URL': JSON.stringify(resolvedRtUrl) }
        : {}),
    },
    plugins: [react(), tailwindcss(), localApiPlugin(), seoSiteUrlPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            const normalized = id.replace(/\\/g, '/');
            if (normalized.includes('/node_modules/')) {
              if (
                normalized.includes('/@neon/') ||
                normalized.includes('/better-auth/') ||
                normalized.includes('/@better-fetch/') ||
                normalized.includes('/jose/')
              ) {
                return 'vendor-neon';
              }
              if (normalized.includes('/sweetalert2/')) {
                return 'vendor-alerts';
              }
              if (
                normalized.includes('/node_modules/react/') ||
                normalized.includes('/node_modules/react-dom/') ||
                normalized.includes('/node_modules/react-router') ||
                normalized.includes('/node_modules/scheduler/')
              ) {
                return 'vendor-react';
              }
              if (normalized.includes('/@tanstack/')) {
                return 'vendor-query';
              }
              if (normalized.includes('/lucide-react/')) {
                return 'vendor-icons';
              }
            }
            return undefined;
          },
        },
      },
    },
  };
});
