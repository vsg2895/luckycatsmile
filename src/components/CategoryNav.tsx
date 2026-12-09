import Link from 'next/link'
import { resolveImageUrl } from '@/lib/images'
import type { Category } from '@shared/types/category'

/**
 * LuckyCatSmile category tabs, from sites/luckycatsmile.html (`.filters` /
 * `.tab`): a wrapping row of cream pills on a hairline, each carrying its
 * casino count in a small disc. The current one fills INK and puts its count
 * on a GOLD disc — the one place in the row where gold appears.
 *
 * The resting border is `line-strong`, not the mockup's `--line`: a tab is a
 * CONTROL, and that hairline is 1.30:1 where a control boundary needs 3:1.
 *
 * THE MOCKUP'S COUNTRY SELECT IS NOT HERE. Its filter row opens with an "All
 * Countries" dropdown driven by a hard-coded `geo` field on each casino in its
 * demo data. The API has countries, but nothing scopes a casino LIST by one —
 * /countries/<slug> is its own page with its own rules — so a select here
 * would either do nothing or quietly filter on a field that does not mean what
 * its label says.
 *
 * The tabs NAVIGATE rather than filter in place: always the canonical
 * /categories/<slug> route. The query forms (`/?category=`,
 * `/casinos?category=`) are 301'd to it at the edge (lib/seo/redirects.ts), so
 * linking either would spend a redirect per visitor and crawl budget on URLs
 * that resolve elsewhere.
 */
export default function CategoryNav({
  categories,
  selected,
}: {
  categories: Category[]
  selected: string
}) {
  return (
    <nav aria-label="Casino categories" className="no-scrollbar -mx-4 mb-6 overflow-x-auto px-4">
      {/* ONE ROW of EQUAL chips from `sm`, like winpalack.

          The grid is `w-max` with `1fr` tracks, so every track resolves to the
          WIDEST label's width and no chip is narrower than its neighbour —
          content-sized chips read as a row of unequal buttons rather than one
          set of filters, and that is what this used to be. The row scrolls
          sideways inside its own track when it is wider than the page.

          Below `sm` the chips stack one per row at the column's full width: a
          half-width track at phone width cannot hold the longest label. */}
      <ul className="grid grid-cols-1 gap-2 sm:w-max sm:auto-cols-[1fr] sm:grid-flow-col sm:grid-cols-none" role="list">
        {categories.map((c) => {
          const active = c.slug === selected
          return (
            <li key={c.id} className="min-w-0">
              <Link
                href={`/categories/${c.slug}`}
                aria-current={active ? 'page' : undefined}
                className={`tab flex min-h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-full px-[18px] text-[14.5px] font-medium ${
                  active ? 'border-ink bg-ink text-cream hover:border-ink' : 'text-ink'
                }`}
              >
                {/* The category's own icon, as in the Casinos menu. A plain <img>:
                    next/image refuses SVG. alt="" because the label names it. */}
                {c.logo_path && (
                  <img src={resolveImageUrl(c.logo_path)!} alt="" width={18} height={18} className="h-[18px] w-[18px] shrink-0" />
                )}
                <span>{c.name}</span>
                {typeof c.casinos_count === 'number' && (
                  <span
                    className={`grid h-[22px] min-w-[22px] place-items-center rounded-full px-1 text-[12px] font-bold tabular-nums ${
                      active ? 'bg-accent text-accent-ink' : 'bg-surface text-ink-soft'
                    }`}
                  >
                    {c.casinos_count}
                  </span>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
