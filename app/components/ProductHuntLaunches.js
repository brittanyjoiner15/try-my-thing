/* eslint-disable @next/next/no-img-element -- Product Hunt thumbnail URLs */
import Link from "next/link";

// Their Product Hunt launches on /products. Picking one reloads the page with ?import=<slug>, which
// prefills "Post a product" below. Launches they already posted are marked instead of linked.
export default function ProductHuntLaunches({ producthunt, imported, selected, status }) {
  const { launches } = producthunt;

  return (
    <section className="panel space-y-3">
      <div>
        <h2 className="text-xl font-bold">Import from Product Hunt</h2>
        <p className="text-sm text-muted">
          {launches.length > 0
            ? "Pick a launch and we'll fill in the form below. You add the prompts and who should try it."
            : `We didn't find any launches on @${producthunt.username}. Only products you're listed as a maker on show up here.`}{" "}
          <Link href="/profile" className="underline">
            Manage on your profile
          </Link>
        </p>
        {status === "error" && <p className="mt-1 text-sm text-red-600">We couldn&apos;t reach Product Hunt just now. Try again in a bit.</p>}
      </div>

      {launches.length > 0 && (
        <ul className="max-h-80 space-y-2 overflow-y-auto">
          {launches.map((l) => {
            const added = imported.includes(l.slug);
            const body = (
              <>
                {l.thumbnail_url ? (
                  <img src={l.thumbnail_url} alt="" className="h-10 w-10 shrink-0 rounded-lg border border-border object-cover" />
                ) : (
                  <span className="h-10 w-10 shrink-0 rounded-lg border border-border" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold wrap-anywhere">{l.name}</span>
                  {l.tagline && <span className="line-clamp-1 text-sm text-muted">{l.tagline}</span>}
                </span>
                <span className="shrink-0 text-sm text-muted">{added ? "Added" : l.slug === selected ? "Selected" : "Import"}</span>
              </>
            );
            return (
              <li key={l.slug}>
                {added ? (
                  <div className="flex items-center gap-3 rounded-xl border border-border p-3 opacity-60">{body}</div>
                ) : (
                  <Link
                    href={`/products?import=${encodeURIComponent(l.slug)}#post-product`}
                    className={`flex items-center gap-3 rounded-xl border p-3 ${l.slug === selected ? "border-accent" : "border-border"}`}
                  >
                    {body}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
