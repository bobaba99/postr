/**
 * Single source of truth for per-route metadata.
 *
 * The data itself lives in `routes.json`, not in this file, for one
 * reason: the build-time prerender script (`scripts/prerender.mjs`)
 * runs in plain Node, which cannot import TypeScript. JSON is the only
 * artifact both this module and that script can read without a
 * compile step or an extra dependency, so crawler-visible head tags
 * and the tags React sets at runtime cannot drift apart. If you move
 * this data into TS, you reintroduce that drift — and a prerendered
 * copy that has silently diverged from the live app is how honest
 * prerendering turns into an accidental cloaking violation.
 *
 * This module adds types, canonical-URL rules, and builders for the
 * dynamic routes (gallery entries, share links) that have no fixed
 * entry in the JSON.
 *
 * Fix 26: each public page has a French twin at its path + /fr (/fr for
 * the landing page), with its own record (language fr-CA, locale fr_CA).
 * A prerendered page whose twin is prerendered too names both in hreflang
 * alternates, x-default English (`alternatesFor`; the build script's copy
 * is scripts/lib/headTags.mjs, held equal by headTagParity.test.ts).
 */
import routes from './routes.json';

export const SITE_ORIGIN = routes.siteOrigin;
export const SITE_NAME = routes.siteName;
export const SITE_LANGUAGE = routes.language;
export const SITE_LOCALE = routes.locale;
export const THEME_COLOR = routes.themeColor;
/**
 * Site-wide fallback social card, or null when none exists.
 *
 * The value must be a root-relative path to a real file in `public/`
 * (today the 1200x630 card written by `scripts/rasterize-brand.mjs`).
 * Because of the catch-all rewrite, a URL for an image that does not
 * exist returns 200 with the HTML shell rather than a 404 — so pointing
 * og:image at a missing file gives unfurlers an HTML document and they
 * drop the card. No card beats a broken one: if the asset ever goes
 * away, set this back to null rather than leaving a dangling path.
 */
export const DEFAULT_OG_IMAGE: string | null = routes.defaultOgImage;

export const INDEXABLE = 'index,follow';
export const NOINDEX = 'noindex,nofollow';

/**
 * Appended to every indexable route. Without `max-snippet:-1` Google
 * truncates snippets on longer pages, and `max-image-preview:large`
 * is what makes a gallery poster show as a large thumbnail rather
 * than a favicon-sized one.
 */
export const PREVIEW_DIRECTIVES =
  'max-image-preview:large,max-snippet:-1,max-video-preview:-1';

/** One hreflang alternate: the language and the page in it. */
export interface Alternate {
  hreflang: string;
  href: string;
}

export interface PageMeta {
  title: string;
  description: string;
  /** Full robots directive, already including preview hints when indexable. */
  robots: string;
  /**
   * Absolute preferred URL, or null for dynamic records with no stable URL.
   * Private app pages use a self-canonical while robots remains noindex.
   */
  canonical: string | null;
  /** BCP 47 language for the document's <html lang> attribute. */
  language: string;
  /** Open Graph locale for this route. */
  locale: string;
  ogType: string;
  ogImage: string | null;
  ogImageAlt: string | null;
  /**
   * The page and its twin in the other language (en, fr-CA, x-default),
   * or null when it has none: only prerendered pairs carry them.
   */
  alternates: Alternate[] | null;
}

interface StaticRouteRecord {
  title: string;
  description: string;
  robots: string;
  language?: string;
  locale?: string;
  shareImage?: boolean;
  h1: string;
  copy: string[];
}

interface AppRouteRecord {
  title: string;
  description: string;
  robots: string;
  language?: string;
  locale?: string;
  shareImage?: boolean;
  prerender?: boolean;
  h1?: string;
  copy?: string[];
}

const STATIC_RECORDS = routes.static as Record<string, StaticRouteRecord>;
const APP_RECORDS = routes.app as Record<string, AppRouteRecord>;

/** The records the build writes a file for: the static ones, and app ones marked prerender. */
const PRERENDERED: Record<string, { language?: string }> = {
  ...STATIC_RECORDS,
  ...Object.fromEntries(Object.entries(APP_RECORDS).filter(([, record]) => record.prerender === true)),
};

/** A path's twin in the other language: `/about` ↔ `/about/fr`, `/` ↔ `/fr`. */
export function twinPath(path: string): string {
  if (path === '/fr') return '/';
  if (path.endsWith('/fr')) return path.slice(0, -'/fr'.length);
  return path === '/' ? '/fr' : `${path}/fr`;
}

/**
 * hreflang alternates for a prerendered page whose twin is prerendered
 * too: English, French, and x-default English. Null otherwise (the
 * billing pages, the 404, the editor).
 */
export function alternatesFor(path: string): Alternate[] | null {
  const twin = twinPath(path);
  const self = PRERENDERED[path];
  const other = PRERENDERED[twin];
  if (!self || !other) return null;
  const french = path === '/fr' || path.endsWith('/fr');
  const [en, fr] = french ? [twin, path] : [path, twin];
  const [enRecord, frRecord] = french ? [other, self] : [self, other];
  return [
    { hreflang: enRecord.language ?? SITE_LANGUAGE, href: canonicalFor(en) },
    { hreflang: frRecord.language ?? SITE_LANGUAGE, href: canonicalFor(fr) },
    { hreflang: 'x-default', href: canonicalFor(en) },
  ];
}

/**
 * Canonical URL rule, applied uniformly: origin + lowercased path, no
 * trailing slash except root, no query string, no fragment.
 */
export function canonicalFor(path: string): string {
  const withLeadingSlash = path.startsWith('/') ? path : `/${path}`;
  const withoutQuery = withLeadingSlash.split(/[?#]/)[0] ?? '/';
  const lowered = withoutQuery.toLowerCase();
  const trimmed =
    lowered.length > 1 && lowered.endsWith('/') ? lowered.slice(0, -1) : lowered;
  return `${SITE_ORIGIN}${trimmed}`;
}

function withPreviewDirectives(robots: string): string {
  return robots === INDEXABLE ? `${INDEXABLE},${PREVIEW_DIRECTIVES}` : robots;
}

function toPageMeta(
  path: string,
  record: {
    title: string;
    description: string;
    robots: string;
    language?: string;
    locale?: string;
    shareImage?: boolean;
  },
): PageMeta {
  const hasShareImage = record.shareImage !== false && DEFAULT_OG_IMAGE;
  return {
    title: record.title,
    description: record.description,
    robots: withPreviewDirectives(record.robots),
    // A self-canonical identifies the preferred URL; robots remains the
    // authoritative indexing control for private app routes.
    canonical: canonicalFor(path),
    language: record.language ?? SITE_LANGUAGE,
    locale: record.locale ?? SITE_LOCALE,
    ogType: path === '/' ? 'website' : 'article',
    ogImage: hasShareImage ? `${SITE_ORIGIN}${DEFAULT_OG_IMAGE}` : null,
    ogImageAlt:
      hasShareImage ? `${SITE_NAME}: free conference poster maker` : null,
    alternates: alternatesFor(path),
  };
}

/** Prerenderable, indexable routes. Consumed by the app and the build script. */
export const STATIC_ROUTE_META: Record<string, PageMeta> = Object.fromEntries(
  Object.entries(STATIC_RECORDS).map(([path, record]) => [
    path,
    toPageMeta(path, record),
  ]),
);

/** Signed-in and utility routes. Titled for humans, hidden from crawlers. */
export const APP_ROUTE_META: Record<string, PageMeta> = Object.fromEntries(
  Object.entries(APP_RECORDS).map(([path, record]) => [
    path,
    toPageMeta(path, record),
  ]),
);

/** Crawler-visible body copy per static route, shared with the prerender script. */
export function staticCopyFor(path: string): { h1: string; copy: string[] } | null {
  const record = STATIC_RECORDS[path];
  return record ? { h1: record.h1, copy: record.copy } : null;
}

export function metaFor(path: string): PageMeta | null {
  return STATIC_ROUTE_META[path] ?? APP_ROUTE_META[path] ?? null;
}

export const NOT_FOUND_META: PageMeta =
  APP_ROUTE_META['/404'] ??
  toPageMeta('/404', {
    title: `Page not found | ${SITE_NAME}`,
    description: 'That page does not exist.',
    robots: NOINDEX,
  });

/** The not-found page's meta in a language: French for an address ending in /fr (fix 26). */
export function notFoundMeta(lang: 'en' | 'fr'): PageMeta {
  return lang === 'fr' ? (APP_ROUTE_META['/404/fr'] ?? NOT_FOUND_META) : NOT_FOUND_META;
}

/** Truncate on a word boundary so descriptions never end mid-word. */
export function clampDescription(text: string, max = 155): string {
  const collapsed = text.replace(/\s+/g, ' ').trim();
  if (collapsed.length <= max) return collapsed;
  const cut = collapsed.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

/**
 * Meta for a signed-in route whose title depends on loaded data.
 *
 * Every route must set meta, even the private ones. This hook has no
 * unmount cleanup by design (removing tags on unmount would blank the
 * head between route transitions), so a route that sets nothing simply
 * inherits whatever the previous route left behind — which after
 * visiting a gallery entry means `robots: index,follow` and a canonical
 * pointing at someone else's poster.
 */
export function noindexMeta(
  title: string,
  description: string,
  path = '/p',
): PageMeta {
  return {
    title,
    description,
    robots: NOINDEX,
    canonical: canonicalFor(path),
    language: SITE_LANGUAGE,
    locale: SITE_LOCALE,
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE ? `${SITE_ORIGIN}${DEFAULT_OG_IMAGE}` : null,
    ogImageAlt: DEFAULT_OG_IMAGE
      ? `${SITE_NAME}: free conference poster maker`
      : null,
    alternates: null,
  };
}

/**
 * Private editor metadata that remains useful in browser history and tab
 * switchers without allowing an arbitrary poster title to overflow the head.
 */
export function editorMeta(
  posterTitle: string | null,
  posterId: string | null | undefined,
): PageMeta {
  const base =
    APP_ROUTE_META['/p'] ??
    noindexMeta(
      'Conference Poster Editor | Postr',
      'Build and edit a conference poster with print sizing, structured authors, citations, readable figures, and a free plain PDF ready to print.',
    );
  const trimmed = posterTitle?.trim();
  const title = trimmed
    ? `${clampDescription(trimmed, 24)} — Conference Poster Editor | Postr`
    : base.title;

  return {
    ...base,
    title,
    canonical: canonicalFor(posterId ? `/p/${posterId}` : '/p'),
  };
}

export interface GalleryEntryMetaInput {
  id: string;
  title: string;
  fieldLabel: string;
  conference: string | null;
  year: number | null;
  notes: string | null;
  imageUrl: string | null;
}

/**
 * Gallery entries are indexable, so they get a real canonical and a
 * poster-image card. Used by the React page and by the edge shell
 * function that serves crawlers, which must agree.
 *
 * The public gallery is off (config/features.ts GALLERY_PUBLIC_ENABLED):
 * /gallery/:entryId redirects home and the gallery edge shell was
 * deleted, so nothing renders this today.
 */
export function galleryEntryMeta(entry: GalleryEntryMetaInput): PageMeta {
  const venue = [entry.conference, entry.year ? String(entry.year) : null]
    .filter(Boolean)
    .join(' ');
  const descriptionParts = [
    venue ? `${entry.title} (${venue})` : entry.title,
    `a ${entry.fieldLabel.toLowerCase()} conference poster in the ${SITE_NAME} gallery.`,
  ];
  if (entry.notes) descriptionParts.push(entry.notes);

  return {
    title: `${clampDescription(entry.title, 45)} — ${entry.fieldLabel} Poster | ${SITE_NAME}`,
    description: clampDescription(descriptionParts.join(' ')),
    robots: withPreviewDirectives(INDEXABLE),
    canonical: canonicalFor(`/gallery/${entry.id}`),
    language: SITE_LANGUAGE,
    locale: SITE_LOCALE,
    ogType: 'article',
    ogImage: entry.imageUrl,
    ogImageAlt: `Conference poster: ${entry.title}`,
    alternates: null,
  };
}

/**
 * Share links are users' in-progress research: never indexable, but
 * they should still unfurl richly, because pasting one into a lab Slack
 * is the core sharing loop. Holding those two together is the whole
 * point of this builder — it is easy to lump them and end up either
 * indexing private work or shipping blank cards.
 *
 * Caveat on what actually ships today: the only caller (Share.tsx)
 * passes imageUrl null, because that page renders a live canvas rather
 * than a stored image, so real cards await the Phase 1 edge shell.
 * This builder accepts an image so that shell can supply one without
 * renegotiating the noindex contract.
 *
 * Sharing is switched off (config/features.ts SHARING_ENABLED), so
 * /s/:slug redirects home and nothing renders this today. The copy
 * says only what a share link would do if it came back: show the
 * poster read-only. It does not promise privacy (any shared poster is
 * readable through the API until fix 23's database work lands) or
 * comments (the 2026-09-29 copy audit found a first-time visitor could
 * not post one).
 */
export function shareMeta(input: {
  slug: string;
  title: string | null;
  imageUrl: string | null;
}): PageMeta {
  const posterTitle = input.title?.trim();
  const title = posterTitle
    ? `${clampDescription(posterTitle, 28)} — Shared Poster | ${SITE_NAME}`
    : `Shared Research Poster | ${SITE_NAME}`;
  const image =
    input.imageUrl ??
    (DEFAULT_OG_IMAGE ? `${SITE_ORIGIN}${DEFAULT_OG_IMAGE}` : null);
  return {
    title,
    description: `A research poster shared through ${SITE_NAME} and shown read-only. Make your own conference poster in ${SITE_NAME} for free, then save it as a print-ready PDF.`,
    robots: NOINDEX,
    canonical: canonicalFor(`/s/${input.slug}`),
    language: SITE_LANGUAGE,
    locale: SITE_LOCALE,
    ogType: 'article',
    ogImage: image,
    ogImageAlt: image
      ? input.imageUrl && posterTitle
        ? `Research poster: ${posterTitle}`
        : `${SITE_NAME}: free conference poster maker`
      : null,
    alternates: null,
  };
}
