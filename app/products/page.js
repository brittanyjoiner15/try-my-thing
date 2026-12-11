import Link from "next/link";
import { requireProfile } from "@/lib/session";
import { getMyProducts, getProductHuntProfile } from "@/lib/data";
import { createProduct, toggleMyProduct } from "@/app/actions";
import ProductForm from "@/app/components/ProductForm";
import { Logo } from "@/app/components/ProductProfile";
import SubmitButton from "@/app/components/SubmitButton";
import ConnectAccounts from "@/app/components/ConnectAccounts";
import ProductHuntLaunches from "@/app/components/ProductHuntLaunches";
import { producthuntConfigured } from "@/lib/producthunt";

export default async function ProductsPage({ searchParams }) {
  const { user } = await requireProfile();
  const { import: importSlug, producthunt: producthuntStatus } = await searchParams;
  const [products, producthunt] = await Promise.all([getMyProducts(user.id), getProductHuntProfile(user.id)]);
  // ?import=<slug> prefills the form below from one of their own launches.
  const launch = producthunt?.launches.find((l) => l.slug === importSlug) ?? null;
  const imported = new Set(products?.map((p) => p.producthunt_slug).filter(Boolean));

  return (
    <div className="space-y-8">
      {products?.length > 0 && (
        <section className="space-y-3">
          <h1 className="text-2xl font-bold">My products</h1>
          {products.map((p) => {
            return (
              <div key={p.id} className="panel flex flex-wrap items-center justify-between gap-4">
                <Link href={`/products/${p.id}`} className="flex min-w-0 items-center gap-3">
                  <Logo product={p} size="h-12 w-12 text-xl" />
                  <div className="min-w-0">
                    <p className="font-bold">
                      {p.name} {p.hidden && <span className="text-sm font-normal text-muted">(paused)</span>}
                    </p>
                    <p className="text-sm text-muted">
                      {p.matches} / {p.max_testers} testers matched · {p.views} people saw it
                    </p>
                  </div>
                </Link>
                <div className="flex gap-2">
                  <Link href={`/products/${p.id}/edit`} className="btn-ghost text-sm">
                    Edit
                  </Link>
                  <form action={toggleMyProduct.bind(null, p.id, !p.hidden)}>
                    <SubmitButton className="btn-ghost text-sm">{p.hidden ? "Unpause" : "Pause"}</SubmitButton>
                  </form>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {producthuntConfigured() &&
        (producthunt ? (
          <ProductHuntLaunches producthunt={producthunt} imported={[...imported]} selected={launch?.slug} status={producthuntStatus} />
        ) : (
          <ConnectAccounts
            title="Launched on Product Hunt?"
            className=""
            intro="Import a launch instead of typing it all out."
            returnTo="/products"
            showGitHub={false}
            producthuntStatus={producthuntStatus}
            producthuntHint="Connect, then pick a launch. We fill in the name, link, tagline and logo, and you add the rest."
          />
        ))}

      {/* key: a new launch picked means fresh defaultValues, so remount the form. The id is the import links' scroll target. */}
      <div id="post-product" className="scroll-mt-4">
        <ProductForm
          key={launch?.slug ?? "new"}
          action={createProduct}
          launch={launch}
          title={launch ? `Post ${launch.name}` : "Post a product"}
          intro={
            launch
              ? "We filled this in from Product Hunt. Swap the Product Hunt link for your real site, then add prompts and who should try it."
              : "This is the profile testers swipe on. Be specific about who should try it."
          }
          submitLabel="Post it"
        />
      </div>
    </div>
  );
}
