import { useEffect } from 'react';

export interface PageSeoOptions {
  title: string;
  description: string;
  path?: string;
  image?: string | null;
  type?: 'website' | 'video.tv_show' | 'video.movie' | 'book' | 'article';
  noIndex?: boolean;
  jsonLd?: Record<string, unknown> | null;
}

const DEFAULT_TITLE = 'Animexx - Nonton & Jelajah Anime Resmi';
const DEFAULT_DESC =
  'Temukan anime terbaru, jadwal tayang mingguan, film anime, manga populer, serta tempat nonton resmi dan gratis di Animexx.';
const DYNAMIC_LD_ID = 'animexx-page-jsonld';

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function usePageSeo({
  title,
  description,
  path,
  image,
  type = 'website',
  noIndex = false,
  jsonLd = null,
}: PageSeoOptions): void {
  const jsonLdSerialized = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    const cleanTitle = title.trim() || DEFAULT_TITLE;
    const rawDesc = (description.trim() || DEFAULT_DESC).replace(/\s+/g, ' ');
    const cleanDesc =
      rawDesc.length > 155 ? `${rawDesc.slice(0, 152).replace(/\s+\S*$/, '')}...` : rawDesc;
    const origin = window.location.origin;
    const canonicalPath = path ?? window.location.pathname;
    const canonicalUrl = `${origin}${canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`}`;
    const resolvedImage = image
      ? image.startsWith('http')
        ? image
        : `${origin}${image.startsWith('/') ? image : `/${image}`}`
      : `${origin}/og-cover.png`;

    document.title = cleanTitle;
    upsertCanonical(canonicalUrl);
    upsertMeta('name', 'description', cleanDesc);
    upsertMeta(
      'name',
      'robots',
      noIndex
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    );

    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:title', cleanTitle);
    upsertMeta('property', 'og:description', cleanDesc);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', resolvedImage);

    upsertMeta('name', 'twitter:title', cleanTitle);
    upsertMeta('name', 'twitter:description', cleanDesc);
    upsertMeta('name', 'twitter:image', resolvedImage);

    const existingScript = document.getElementById(DYNAMIC_LD_ID);
    if (jsonLdSerialized) {
      let script = existingScript as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement('script');
        script.id = DYNAMIC_LD_ID;
        script.type = 'application/ld+json';
        document.head.appendChild(script);
      }
      script.textContent = jsonLdSerialized;
    } else if (existingScript) {
      existingScript.remove();
    }

    return () => {
      const el = document.getElementById(DYNAMIC_LD_ID);
      if (el) el.remove();
    };
  }, [title, description, path, image, type, noIndex, jsonLdSerialized]);
}
