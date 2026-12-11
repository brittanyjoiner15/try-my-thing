"use client";

// Connect / disconnect Product Hunt, shown on /onboarding, /profile and /products.
// `returnTo` is the page it's on, so the OAuth round trip lands back there.
import posthog from "posthog-js";
import SubmitButton from "@/app/components/SubmitButton";
import { connectProductHunt, disconnectProductHunt } from "@/app/actions";

export default function ProductHuntConnect({ producthunt, status, returnTo, intro, canDisconnect = true }) {
  const connect = connectProductHunt.bind(null, returnTo);

  if (!producthunt) {
    return (
      <div className="panel mx-auto flex max-w-xl flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-bold">Launched on Product Hunt?</p>
          <p className="text-sm text-muted">
            {intro ?? "We read your Product Hunt profile and launches. You check everything before saving, and can import a launch as a product."}
          </p>
          <Status status={status} />
        </div>
        <form action={connect} onSubmit={() => posthog.capture("producthunt_connect_clicked", { from: returnTo })}>
          <SubmitButton className="btn-primary" pendingLabel="Connecting to Product Hunt…" leavesSite>
            Connect Product Hunt
          </SubmitButton>
        </form>
      </div>
    );
  }

  return (
    <div className="panel mx-auto max-w-xl space-y-1">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 flex-1 basis-48 font-bold wrap-anywhere">Product Hunt connected: @{producthunt.username}</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {/* No stored token, so "refresh" is another trip through Product Hunt's approve screen. */}
          <form action={connect} onSubmit={() => posthog.capture("producthunt_connect_clicked", { from: returnTo, reconnect: true })}>
            <SubmitButton className="text-sm font-semibold text-accent underline" pendingLabel="Opening Product Hunt…" leavesSite>
              Refresh from Product Hunt
            </SubmitButton>
          </form>
          {canDisconnect && (
            <form action={disconnectProductHunt.bind(null, returnTo)} onSubmit={() => posthog.capture("producthunt_disconnected")}>
              <SubmitButton className="text-sm text-muted underline" pendingLabel="Disconnecting…">Disconnect</SubmitButton>
            </form>
          )}
        </div>
      </div>
      {status === "connected" && returnTo !== "/products" && (
        <p className="text-sm text-muted">
          We filled in the empty fields below and added Product Hunt suggestions under the rest. Nothing is saved until you hit Save.
        </p>
      )}
      <Status status={status} />
    </div>
  );
}

function Status({ status }) {
  if (status === "error") return <p className="mt-1 text-sm text-red-600">We couldn&apos;t reach Product Hunt just now. Try again in a bit.</p>;
  if (status === "denied") return <p className="mt-1 text-sm text-muted">No problem, nothing was connected.</p>;
  return null;
}
