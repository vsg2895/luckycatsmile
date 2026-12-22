import type { Metadata, Viewport } from 'next'
import { Young_Serif, Zen_Kaku_Gothic_New } from 'next/font/google'
import ScrollToTopOnNavigate from '@/components/ScrollToTopOnNavigate'
import CookieConsent from '@/components/CookieConsent'
import ToastProvider from '@/components/ToastProvider'
import { SiteCopyProvider } from '@/components/SiteCopy'
import { getSiteCopy } from '@/lib/api'
import { SHARE_IMAGES } from '@/lib/seo'
import { SITE_URL } from '@/lib/config'
import { COPY } from '@/constants/copy'
import './globals.css'

// The two faces of sites/luckycatsmile.html.
//
// Young Serif ships exactly ONE weight, 400, and that is why it is here: the
// mockup sets every heading to it, and a synthetic bold would thicken its slab
// serifs into mud. `.font-display` pins it, so no caller can ask for a weight
// the family does not have.
//
// Zen Kaku Gothic New carries everything read as text. 900 is loaded but
// unused — 700 is the heaviest the design goes, on buttons and eyebrow labels.
const youngSerif = Young_Serif({ variable: '--font-young-serif', subsets: ['latin'], weight: ['400'] })
/*
 * `preload: false` IS LOAD-BEARING, and it is the reason this site stopped
 * answering 502 in production on 2026-11-25.
 *
 * Zen Kaku Gothic New is a JAPANESE family. Even asked for `subsets: ['latin']`
 * Google serves it sliced into dozens of `unicode-range` files, and `next/font`
 * emits a `rel=preload` for every one of them — in the RESPONSE HEADER, not the
 * HTML. Measured on `GET /`: 48 preload entries, a `Link` header of 5,909 bytes
 * and 6,314 bytes of headers in total.
 *
 * nginx's default `proxy_buffer_size` is 4,096 bytes. Anything larger and it
 * refuses the response with
 *
 *     upstream sent too big header while reading response header from upstream
 *
 * and returns 502 — with the app perfectly healthy behind it, which is what
 * made it slow to find. Cloudflare then shows its own "Bad gateway" page and
 * the whole thing looks like a hosting problem.
 *
 * With this flag the same request carries 2 preload entries and 622 bytes of
 * headers: ten times smaller, and far inside the buffer. The cost is that the
 * body face is no longer preloaded, so it arrives one round trip later; with
 * next/font's default `display: swap` that is a brief fallback flash, which is
 * the right trade against a page that does not load at all. 46 of those 48
 * preloads were for glyph ranges an English-only site never renders.
 *
 * The buffer is ALSO raised in deploy/nginx-canonical-host.conf, because the
 * proxy should not be one font away from failing on any site. Both layers, on
 * purpose: this one keeps the header small, that one keeps a large header from
 * being fatal.
 */
const zen = Zen_Kaku_Gothic_New({
  variable: '--font-zen',
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  preload: false,
})

/**
 * Subscribe capture: every entry point on this site — the newsletter form and,
 * where the site has one, the timed subscribe modal.
 *
 * The components, the /api/newsletter route and the backend double-opt-in flow
 * are never touched by this; it only decides whether they are rendered. That is
 * the point of a flag rather than deleted markup: turning capture off and back
 * on is one edit, and nothing has to be rebuilt from memory.
 */
const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME ?? 'LuckyCatSmile'

// Both strings live in COPY so this site's wording is defined in exactly one
// place — the same place the page-level titles and descriptions come from.
// The previous SITE_DESCRIPTION here was byte-identical to a sibling domain's,
// which made this site's default meta/og/twitter description duplicate content
// on every page that falls back to it.
const SITE_TITLE = `${SITE_NAME} — ${COPY.site.titleTail}`
const SITE_DESCRIPTION = `${SITE_NAME} ${COPY.site.description}`

export const metadata: Metadata = {
  // THE origin every relative canonical and og:url in the app resolves
  // against. `SITE_URL` is validated at module load (see lib/config), so the
  // old `|| 'https://…'` literal is gone: a second hardcoded host here is
  // exactly how the canonical and the sitemap drifted onto different hosts.
  metadataBase: new URL(SITE_URL),
  // Root default. Every page overrides it with its own path, so each URL
  // gets a SELF-referencing canonical rather than inheriting the homepage's.
  alternates: { canonical: '/' },
  title: {
    // Home & inner pages set their own; this is the SEO-friendly fallback title.
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  // Terms that describe what THIS site publishes. The generic set that was
  // here was shared with a sibling domain and described neither in particular.
  keywords: [...COPY.site.keywords, SITE_NAME],
  // Tab icon.
  //
  // This used to offer ONLY icon.svg. Browsers that do not take an SVG favicon
  // — Safari most visibly — then had nothing to fall back to, because
  // /favicon.ico 404'd, so they showed a placeholder or a stale cached icon
  // instead of this site's own mark. app/favicon.ico now holds 16/32/48 rasters
  // cut from that same artwork, and Next links it automatically from the file
  // convention, so it is deliberately NOT repeated here.
  //
  // `apple` DOES have to be listed: an explicit icons object suppresses the
  // apple-icon file convention, so app/apple-icon.tsx was generating a 180x180
  // PNG at /apple-icon that no page ever linked to.
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: [{ url: '/apple-icon', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    // Relative on purpose: Next resolves it against metadataBase, so og:url
    // and the canonical can never disagree about the host.
    url: '/',
    images: SHARE_IMAGES,
  },
  // The card TYPE only. A title and description here were inherited by every
  // page that does not set `twitter` itself — nearly all of them — so a shared
  // /casinos or /about went out on X under the HOME page's title. With these
  // tags absent, X reads the page's own og:title, og:description and og:image.
  twitter: { card: 'summary_large_image' },
  robots: { index: true, follow: true },
  manifest: '/manifest.webmanifest',
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  // Search-engine ownership verification, supplied per environment. Absent env
  // vars simply produce no tag, so nothing has to be committed to the repo.
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
    yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION,
    other: {
      ...(process.env.NEXT_PUBLIC_BING_VERIFICATION
        ? { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_VERIFICATION }
        : {}),
      ...(process.env.NEXT_PUBLIC_PINTEREST_VERIFICATION
        ? { 'p:domain_verify': process.env.NEXT_PUBLIC_PINTEREST_VERIFICATION }
        : {}),
    },
  },
}

/**
 * Viewport + theme colour.
 *
 * Next 14 moved these out of `metadata` into their own export; leaving
 * themeColor in `metadata` is silently ignored, which is why the sites had no
 * theme-color at all. `viewport-fit=cover` is deliberately omitted — nothing
 * here draws into the notch area.
 */
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#f6efe3',
}

/*
 * Which admin field renames which menu item. Declared beside NAV_LINKS so the
 * two cannot drift: a link added above with no entry here simply keeps its
 * own label, which is the right failure.
 */
/** A header link — the mockup's `.hdr .nav a`: a pill that takes the deeper
 *  cream and turns RED on hover. */
/** A footer column head — the mockup's `.ftr h4`: the serif, in the page cream. */
// The 11 legal pages split into the footer's three columns, as in the mockup.
// Every page in LEGAL_PAGES lands in exactly one of them.
/**
 * Which admin field renames which footer link, keyed by the page's slug.
 *
 * The LABEL only. The slug stays whatever legalPages.ts says, so renaming a
 * link in the admin can never change its URL or break an existing link, and a
 * page with no entry here simply keeps the label the site ships.
 */
/** The header dropdown panel, in this site's own palette. */
/** The phone menu (below `lg`), in this site's own palette. The trigger takes
 *  `line-strong` rather than `line`: it is a CONTROL, and the mockup's
 *  hairline is 1.30:1 where a control boundary needs 3:1. */
export default async function RootLayout({
  children,
  header,
  footer,
}: Readonly<{
  children: React.ReactNode
  header: React.ReactNode
  footer: React.ReactNode
}>) {
  /*
   * The SITE's chrome wording, for the providers that wrap children.
   *
   * The header and footer come in as PARALLEL SLOTS, so each can resolve
   * its own scope: on /special-offers/[slug] the slot knows the offer and
   * asks for that casino's chrome, everywhere else it asks for the site's.
   * That is the whole reason the chrome left this file.
   */
  const siteCopy = await getSiteCopy()

  return (
    <html lang="en" className={`${zen.variable} ${youngSerif.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-cream text-ink">
        {/* Opens every page at its top — see the component. */}
        <ScrollToTopOnNavigate />
        <SiteCopyProvider copy={siteCopy}>
        <ToastProvider>
        {header}

        <div className="flex-1">{children}</div>

        {footer}

        <CookieConsent />
        </ToastProvider>
        </SiteCopyProvider>
      </body>
    </html>
  )
}
