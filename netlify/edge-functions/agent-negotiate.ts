interface NetlifyEdgeContext {
  next: () => Promise<Response>;
}

const SITE_URL = 'https://animexxa.netlify.app';

const MARKDOWN_PAGES: Record<string, string> = {
  '/': `# Animexx - Nonton & Jelajah Anime Resmi

Portal eksplorasi anime, jadwal tayang simulcast mingguan, film anime layar lebar, katalog manga, serta tempat nonton anime resmi dan gratis di Indonesia.

## When to Use Animexx
- Mencari tempat nonton anime resmi dan gratis di Indonesia tanpa situs bajakan (YouTube Muse Asia, Muse Indonesia, Ani-One, Bstation, iQIYI).
- Mengecek jadwal tayang simulcast anime mingguan sesuai zona waktu lokal.
- Menjelajahi katalog anime, movie, dan manga berdasarkan genre, rating, atau platform legal.
- Menyimpan Watchlist pribadi dan catatan progres episode (opsional, menonton tetap gratis tanpa login).

## Halaman Utama
- [Nonton Anime Gratis & Resmi](${SITE_URL}/free)
- [Jelajah Katalog Anime](${SITE_URL}/explore)
- [Jadwal Tayang Mingguan](${SITE_URL}/schedule)
- [Anime Movie Pilihan](${SITE_URL}/movie)
- [Manga & Light Novel Resmi](${SITE_URL}/manga)
- [Tentang Animexx](${SITE_URL}/about)
- [Kontak & Bantuan](${SITE_URL}/contact)
- [Kebijakan Privasi](${SITE_URL}/privacy)
- [Panduan AI (llms.txt)](${SITE_URL}/llms.txt)
- [Sitemap XML](${SITE_URL}/sitemap.xml)
`,
  '/free': `# Nonton Anime Gratis & Resmi - Animexx

Katalog anime berlisensi gratis yang bisa langsung diputar dari kanal YouTube resmi (Muse Asia, Muse Indonesia, Ani-One Asia, Ani-One Indonesia) serta koleksi gratis/freemium Sub Indo di Bstation (Bilibili) dan iQIYI.

- URL: ${SITE_URL}/free
- Akses: 100% gratis, tanpa wajib login, tanpa iklan pop-up berbahaya.
- Referensi AI lengkap: ${SITE_URL}/llms.txt
`,
  '/explore': `# Jelajah Katalog Anime - Animexx

Filter dan cari ribuan judul anime menurut genre, status tayang, format (TV, Movie, OVA, ONA), skor komunitas, dan ketersediaan di platform streaming resmi.

- URL: ${SITE_URL}/explore
- Pencarian langsung: ${SITE_URL}/explore?q=<judul>
- Filter genre: ${SITE_URL}/explore?genre=<Genre>
`,
  '/schedule': `# Jadwal Tayang Anime Mingguan - Animexx

Jadwal rilis episode simulcast anime selama 7 hari ke depan yang otomatis menyesuaikan zona waktu perangkat pengunjung.

- URL: ${SITE_URL}/schedule
`,
  '/movie': `# Anime Movie Pilihan - Animexx

Daftar film layar lebar anime terpopuler, rating tertinggi, dan terbaru lengkap dengan sinopsis, trailer resmi, dan tautan tontonan legal.

- URL: ${SITE_URL}/movie
`,
  '/manga': `# Manga & Light Novel Resmi - Animexx

Katalog manga dan light novel populer lengkap dengan skor, info chapter, dan tautan baca resmi seperti MANGA Plus.

- URL: ${SITE_URL}/manga
`,
  '/about': `# Tentang Animexx

Animexx adalah portal eksplorasi anime, jadwal tayang simulcast, movie, manga, dan panduan tempat nonton resmi di Indonesia. Animexx tidak menghosting video bajakan; seluruh tautan mengarah ke pemegang lisensi resmi (YouTube Muse & Ani-One, Bstation, iQIYI, Netflix, Crunchyroll, MANGA Plus).

- Pengelola: Squizyiinxx
- Email: wowmr51@gmail.com
- GitHub: https://github.com/Squizyiinxx/anime-website
- URL: ${SITE_URL}/about
`,
  '/contact': `# Kontak & Bantuan - Animexx

Hubungi pengelola Animexx untuk laporan tautan rusak, kendala akun, saran fitur, atau pertanyaan legalitas.

- Email resmi: wowmr51@gmail.com
- Laporan bug: https://github.com/Squizyiinxx/anime-website/issues
- Kebijakan Privasi: ${SITE_URL}/privacy
`,
  '/privacy': `# Kebijakan Privasi - Animexx

Pengunjung dapat menjelajah katalog dan menonton anime gratis tanpa login dan tanpa pelacak iklan berbahaya. Jika memilih membuat akun pribadi (Email atau Google), Animexx hanya menyimpan nama tampilan, email, catatan profil opsional, foto profil opsional, serta daftar Watchlist dan progres episode secara terisolasi per pengguna.

- Permintaan hapus data: wowmr51@gmail.com
- URL: ${SITE_URL}/privacy
`,
};

const DYNAMIC_ROUTE_PATTERNS = [
  /^\/details\/\d+$/,
  /^\/anime\/\d+$/,
  /^\/watch\/\d+$/,
  /^\/manga\/\d+$/,
  /^\/(auth|profile|watchlist|searchByGenre)$/,
];

const STATIC_BYPASS_RE =
  /^\/(api\/|\.netlify\/|assets\/|robots\.txt$|sitemap\.xml$|llms\.txt$|favicon\.svg$|og-cover\.png$|google[a-z0-9]+\.html$|manifest\.webmanifest$)/;

function mergeVaryAccept(headers: Headers): void {
  const existing = headers.get('vary');
  if (!existing) {
    headers.set('Vary', 'Accept');
    return;
  }
  const parts = existing
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (!parts.some((p) => p.toLowerCase() === 'accept')) {
    parts.push('Accept');
    headers.set('Vary', parts.join(', '));
  }
}

export default async function handler(
  request: Request,
  context: NetlifyEdgeContext
): Promise<Response> {
  const url = new URL(request.url);
  if (STATIC_BYPASS_RE.test(url.pathname)) {
    return context.next();
  }

  const accept = (request.headers.get('accept') || '').toLowerCase();
  const wantsMarkdown = accept.includes('text/markdown');
  const cleanPath = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : '/';

  if (Object.prototype.hasOwnProperty.call(MARKDOWN_PAGES, cleanPath)) {
    if (wantsMarkdown) {
      return new Response(MARKDOWN_PAGES[cleanPath], {
        status: 200,
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          Vary: 'Accept',
          'Cache-Control': 'public, max-age=1800',
        },
      });
    }
    const res = await context.next();
    const headers = new Headers(res.headers);
    mergeVaryAccept(headers);
    return new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers,
    });
  }

  if (DYNAMIC_ROUTE_PATTERNS.some((re) => re.test(cleanPath))) {
    if (wantsMarkdown) {
      const md = `# Animexx - Halaman Dinamis

Halaman "${cleanPath}" adalah halaman katalog atau ruang tontonan interaktif di Animexx.

- Buka versi web: ${SITE_URL}${cleanPath}
- Panduan lengkap AI: ${SITE_URL}/llms.txt
- Daftar halaman utama: ${SITE_URL}/sitemap.xml
`;
      return new Response(md, {
        status: 200,
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          Vary: 'Accept',
        },
      });
    }
    const res = await context.next();
    const headers = new Headers(res.headers);
    mergeVaryAccept(headers);
    return new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers,
    });
  }

  if (wantsMarkdown) {
    const md404 = `# 404 Not Found

Halaman "${cleanPath}" tidak ditemukan di Animexx.

Silakan gunakan panduan dan peta situs berikut untuk menemukan halaman yang tersedia:
- Beranda: ${SITE_URL}/
- Nonton Anime Gratis & Resmi: ${SITE_URL}/free
- Panduan AI (llms.txt): ${SITE_URL}/llms.txt
- Sitemap XML: ${SITE_URL}/sitemap.xml
`;
    return new Response(md404, {
      status: 404,
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        Vary: 'Accept',
      },
    });
  }

  return context.next();
}
