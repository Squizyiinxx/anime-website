# Animexx - Nonton & Jelajah Anime Resmi

Live Demo: https://animexxa.netlify.app/

Platform eksplorasi anime, film anime, jadwal tayang simulcast mingguan, manga populer, ruang nonton YouTube resmi (`Muse Asia`, `Muse Indonesia`, `Ani-One`), serta sistem akun pribadi berbasis **Neon**.

## Tech Stack (v2.0)

- **Frontend:** **React 19** + **TypeScript 5.9** + **Vite 8** + **Tailwind CSS v4** (`@tailwindcss/vite`) + **React Router v7** + **TanStack Query v5** + **Lucide React** + **SweetAlert2**
- **Neon Backend Services (via `neon.ts`):**
  - **Lakebase Postgres (`pg`)** — Connection pool (`DATABASE_URL`) untuk query aplikasi + koneksi langsung (`DATABASE_URL_UNPOOLED`) untuk DDL tabel `watchlist_items` & `user_profiles`
  - **Neon Auth (`@neon/auth` + `jose`)** — Managed Better Auth (Email/Password & Google OAuth) dengan verifikasi JWT melalui `NEON_AUTH_JWKS_URL`
  - **Neon Realtime (`@neon/realtime` + `@neon/realtime-react`)** — Live SQL queries terenkripsi (`NEON_REALTIME_SECRET` + `useLiveQuery`) dan sinkronisasi transaksi via `txid`
  - **Neon Object Storage (`files-sdk` + `files-sdk/neon`)** — Penyimpanan avatar pribadi di bucket `uploads` (`private`) lengkap dengan presigned URL
  - **Neon Functions (`functions/userhub.ts`, `hello.ts`)** — Serverless endpoint Node.js 24 (`@neon/functions` + `@neon/env`) untuk statistik aktivitas akun (`/me/activity`) dan tren komunitas (`/community-trending`)
- **Multi-API Anime Gratis:** AniList GraphQL API, Kitsu JSON:API, YouTube oEmbed & Atom RSS Feed (`/api/youtube-playlist`)

## Menjalankan & Verifikasi

```bash
npm install
neon deploy
npm run typecheck
npm run lint
npm run build
npm run preview
```
