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
  const replaceOrigin = (raw: string, siteUrl: string) =>
    raw.split('__SITE_URL__').join(siteUrl);

  return {
    name: 'animexx-seo-site-url',
    transformIndexHtml(html) {
      const siteUrl = (process.env.VITE_SITE_URL || '').trim().replace(/\/+$/, '');
      return replaceOrigin(html, siteUrl);
    },
    closeBundle() {
      const siteUrl = (process.env.VITE_SITE_URL || '').trim().replace(/\/+$/, '');
      const distDir = path.resolve(import.meta.dirname, './dist');
      for (const file of ['robots.txt', 'sitemap.xml', 'llms.txt']) {
        const target = path.join(distDir, file);
        if (fs.existsSync(target)) {
          const content = fs.readFileSync(target, 'utf8');
          fs.writeFileSync(target, replaceOrigin(content, siteUrl), 'utf8');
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

  return {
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
            if (id.includes('node_modules')) {
              if (id.includes('react-router') || id.includes('react-dom') || id.includes('/react/')) {
                return 'vendor-react';
              }
              if (id.includes('@tanstack')) {
                return 'vendor-query';
              }
              if (id.includes('lucide-react')) {
                return 'vendor-icons';
              }
              if (id.includes('sweetalert2')) {
                return 'vendor-alerts';
              }
              if (id.includes('@neon') || id.includes('better-auth') || id.includes('@better-fetch') || id.includes('jose')) {
                return 'vendor-neon';
              }
            }
            return undefined;
          },
        },
      },
    },
  };
});
