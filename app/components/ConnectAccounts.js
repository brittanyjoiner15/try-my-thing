"use client";

// One "Connect your accounts" panel with a row per service (GitHub, Product Hunt), shown above the profile
// form on /onboarding and /profile, and with only the Product Hunt row on /products.
// It sits outside ProfileForm because forms can't be nested.
import Link from "next/link";
import posthog from "posthog-js";
import SubmitButton from "@/app/components/SubmitButton";
import ProductHuntInvites from "@/app/components/ProductHuntInvites";
import {
  connectGitHub,
  disconnectGitHub,
  refreshGitHub,
  connectProductHunt,
  disconnectProductHunt,
} from "@/app/actions";

// Small text buttons for Refresh/Disconnect. inline-flex keeps SubmitButton's spinner next to the label.
const LINK_ACCENT = "inline-flex items-center gap-1 font-semibold text-accent underline disabled:no-underline disabled:opacity-60";
const LINK_MUTED = "inline-flex items-center gap-1 text-muted underline disabled:opacity-60";

// `manage`: show Refresh/Disconnect. Off on /onboarding, where those actions need a saved profile.
// `canDisconnectGitHub`: Supabase won't unlink someone's only way to sign in, so GitHub-only accounts can't.
export default function ConnectAccounts({
  title = "Connect your accounts",
  intro = "Fill in your profile faster. You check everything before saving.",
  returnTo,
  showGitHub = true,
  github,
  githubStatus,
  canDisconnectGitHub = false,
  showProductHunt = true,
  producthunt,
  producthuntStatus,
  producthuntHint,
  inviteUrl,
  manage = true,
  className = "mx-auto max-w-xl",
}) {
  return (
    <section className={`panel ${className}`}>
      <h2 className="font-bold">{title}</h2>
      <p className="text-sm text-muted">{intro}</p>
      <ul className="mt-2 divide-y divide-border">
        {showGitHub && (
          <GitHubRow github={github} status={githubStatus} manage={manage} canDisconnect={canDisconnectGitHub} />
        )}
        {showProductHunt && (
          <ProductHuntRow producthunt={producthunt} status={producthuntStatus} returnTo={returnTo} manage={manage} hint={producthuntHint} inviteUrl={inviteUrl} />
        )}
      </ul>
    </section>
  );
}

function GitHubRow({ github, status, manage, canDisconnect }) {
  return (
    <Row
      logo={<GitHubLogo />}
      name="GitHub"
      username={github?.username}
      action={
        !github && (
          <form action={connectGitHub} onSubmit={() => posthog.capture("github_connect_clicked")}>
            <SubmitButton className="btn-primary inline-flex items-center gap-1 text-sm" pendingLabel="Connecting…" leavesSite>
              Connect
            </SubmitButton>
          </form>
        )
      }
    >
      {status === "connected" && <Note>We filled in the empty fields below and added GitHub suggestions under the rest. Nothing saves until you hit Save.</Note>}
      {status === "refreshed" && <Note tone="good">Updated from GitHub.</Note>}
      {status === "error" && (
        <Note tone="bad">
          {github
            ? "We couldn't reach GitHub just now. Try again in a bit."
            : "That didn't work. If that GitHub account already has its own try my thing account, sign in with it instead."}
        </Note>
      )}
      {github && manage && (
        <Links>
          <form action={refreshGitHub} onSubmit={() => posthog.capture("github_refreshed")}>
            <SubmitButton className={LINK_ACCENT} pendingLabel="Refreshing…">Refresh</SubmitButton>
          </form>
          {canDisconnect && (
            <form action={disconnectGitHub} onSubmit={() => posthog.capture("github_disconnected")}>
              <SubmitButton className={LINK_MUTED} pendingLabel="Disconnecting…">Disconnect</SubmitButton>
            </form>
          )}
        </Links>
      )}
    </Row>
  );
}

function ProductHuntRow({ producthunt, status, returnTo, manage, hint, inviteUrl }) {
  const connect = connectProductHunt.bind(null, returnTo);
  const launches = producthunt?.launches.length ?? 0;
  const onProducts = returnTo === "/products";

  return (
    <Row
      logo={<ProductHuntLogo />}
      name="Product Hunt"
      username={producthunt?.username}
      hint={hint}
      action={
        !producthunt && (
          <form action={connect} onSubmit={() => posthog.capture("producthunt_connect_clicked", { from: returnTo })}>
            <SubmitButton className="btn-primary inline-flex items-center gap-1 text-sm" pendingLabel="Connecting…" leavesSite>
              Connect
            </SubmitButton>
          </form>
        )
      }
    >
      {status === "connected" && !onProducts && (
        <Note>
          We filled in your empty name, photo and &ldquo;What are you building&rdquo; below, and added suggestions where you&apos;d
          already written something. Nothing saves until you hit Save.
        </Note>
      )}
      {status === "error" && <Note tone="bad">We couldn&apos;t reach Product Hunt just now. Try again in a bit.</Note>}
      {status === "denied" && <Note>No problem, nothing was connected.</Note>}

      {/* Products need a saved profile, so onboarding only mentions them. */}
      {launches > 0 && !onProducts && (
        manage ? (
          <Link href="/products" className="mt-2 inline-block text-sm font-semibold text-accent underline">
            Add your {launches === 1 ? "launch" : `${launches} launches`} as products →
          </Link>
        ) : (
          <Note>After you save, you can add your {launches === 1 ? "launch" : `${launches} launches`} as products.</Note>
        )
      )}

      {/* inviteUrl is their connect link, only passed on /profile. */}
      {producthunt && manage && inviteUrl && <ProductHuntInvites producthunt={producthunt} inviteUrl={inviteUrl} />}

      {producthunt && manage && (
        <Links>
          {/* No stored token, so a refresh is another trip through Product Hunt (it skips the approve screen). */}
          <form action={connect} onSubmit={() => posthog.capture("producthunt_connect_clicked", { from: returnTo, reconnect: true })}>
            <SubmitButton className={LINK_ACCENT} pendingLabel="Refreshing…" leavesSite>Refresh</SubmitButton>
          </form>
          <form action={disconnectProductHunt.bind(null, returnTo)} onSubmit={() => posthog.capture("producthunt_disconnected")}>
            <SubmitButton className={LINK_MUTED} pendingLabel="Disconnecting…">Disconnect</SubmitButton>
          </form>
        </Links>
      )}
    </Row>
  );
}

// Logo, name, what it adds, then any notes and links. The Connect button sits on the right until connected.
function Row({ logo, name, username, hint, action, children }) {
  return (
    <li className="flex items-start gap-3 py-3">
      <span className="mt-0.5 shrink-0">{logo}</span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold wrap-anywhere">
          {name}
          {username && <span className="ml-2 text-sm font-normal text-green-700">✓ @{username}</span>}
        </p>
        {hint && <p className="text-sm text-muted">{hint}</p>}
        {children}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </li>
  );
}

function Note({ tone, children }) {
  const color = tone === "bad" ? "text-red-600" : tone === "good" ? "text-green-700" : "text-foreground";
  return <p className={`mt-1 text-sm ${color}`}>{children}</p>;
}

function Links({ children }) {
  return <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">{children}</div>;
}

// Brand marks from Simple Icons (CC0).
function GitHubLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7 text-foreground" fill="currentColor" aria-hidden="true">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3.985.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

function ProductHuntLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="#DA552F" aria-hidden="true">
      <path d="M13.604 8.4h-3.405V12h3.405c.995 0 1.801-.806 1.801-1.801 0-.993-.805-1.799-1.801-1.799zM12 0C5.372 0 0 5.372 0 12s5.372 12 12 12 12-5.372 12-12S18.628 0 12 0zm1.604 14.4h-3.405V18H7.801V6h5.804c2.319 0 4.2 1.88 4.2 4.199 0 2.321-1.881 4.201-4.201 4.201z" />
    </svg>
  );
}
