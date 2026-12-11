// Pulls a user's own Product Hunt profile and launches when they connect Product Hunt. Server only.
// Product Hunt isn't a Supabase sign-in provider, so this is our own OAuth flow: connectProductHunt in
// app/actions.js sends them to Product Hunt, and /auth/producthunt/callback swaps the code for a token,
// reads their data once, and drops the token (same model as GitHub). Reconnecting re-reads it.
// The API only returns full data for the signed-in user (other people are redacted), which is all we need.
// Product Hunt's API terms bar commercial use without asking them first (hello@producthunt.com).

const API = "https://api.producthunt.com/v2";

// Short-lived OAuth state, "<random state>:<path to return to>", read by /auth/producthunt/callback.
export const PRODUCTHUNT_STATE_COOKIE = "tmt_producthunt_state";
// Where the connect button can send people back to. Anything else falls back to /profile.
export const PRODUCTHUNT_RETURN_PATHS = ["/profile", "/onboarding", "/products"];

const LAUNCHES_MAX = 20;

// Has to match the redirect URI on the Product Hunt app exactly, so it's built from the site's own origin.
// Product Hunt only accepts https, so this works on trymything.app but not on http://localhost.
export const producthuntRedirectUri = (origin) => `${origin}/auth/producthunt/callback`;

export function producthuntAuthorizeUrl(origin, state) {
  const params = new URLSearchParams({
    client_id: process.env.PRODUCTHUNT_CLIENT_ID,
    redirect_uri: producthuntRedirectUri(origin),
    response_type: "code",
    scope: "public private", // "private" is what lets us read their own launches
    state,
  });
  return `${API}/oauth/authorize?${params}`;
}

export const producthuntConfigured = () => Boolean(process.env.PRODUCTHUNT_CLIENT_ID && process.env.PRODUCTHUNT_CLIENT_SECRET);

async function ph(path, init) {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Accept: "application/json", ...init.headers },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw Object.assign(new Error(`Product Hunt ${path} returned ${res.status}`), { code: `producthunt_${res.status}` });
  return res.json();
}

export async function exchangeProductHuntCode(origin, code) {
  const { access_token } = await ph("/oauth/token", {
    method: "POST",
    body: JSON.stringify({
      client_id: process.env.PRODUCTHUNT_CLIENT_ID,
      client_secret: process.env.PRODUCTHUNT_CLIENT_SECRET,
      redirect_uri: producthuntRedirectUri(origin),
      code,
      grant_type: "authorization_code",
    }),
  });
  if (!access_token) throw Object.assign(new Error("Product Hunt returned no access token"), { code: "producthunt_no_token" });
  return access_token;
}

const VIEWER_QUERY = `query {
  viewer {
    user {
      username name headline twitterUsername websiteUrl
      profileImage
      madePosts(first: ${LAUNCHES_MAX}) {
        edges { node { slug name tagline website url votesCount createdAt thumbnail { url(width: 400, height: 400) } makers { username name } } }
      }
    }
  }
}`;

// Returns a producthunt_profiles row (without id), or throws if Product Hunt is down or the token is bad.
export async function fetchProductHuntProfile(token) {
  const { data, errors } = await ph("/api/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ query: VIEWER_QUERY }),
  });
  const user = data?.viewer?.user;
  if (!user) throw Object.assign(new Error(`Product Hunt viewer query failed: ${errors?.[0]?.message ?? "no user"}`), { code: "producthunt_graphql" });

  const launches = user.madePosts.edges.map(({ node: p }) => ({
    slug: p.slug,
    name: p.name,
    tagline: p.tagline,
    website: stripUtm(p.website),
    url: stripUtm(p.url), // the Product Hunt page
    thumbnail_url: p.thumbnail?.url ?? null,
    votes: p.votesCount,
    launched_at: p.createdAt,
    // Co-makers for "Invite your co-makers". Product Hunt redacts some makers, and they're on the list too.
    makers: p.makers
      .filter((m) => m.username !== user.username && m.username !== "[REDACTED]")
      .map((m) => ({ username: m.username, name: m.name })),
  }));
  launches.sort((a, b) => b.launched_at.localeCompare(a.launched_at));

  return {
    username: user.username,
    name: user.name,
    headline: user.headline,
    avatar_url: sizedAvatar(user.profileImage),
    twitter_username: user.twitterUsername,
    website_url: user.websiteUrl,
    launches,
    fetched_at: new Date().toISOString(),
  };
}

// profileImage(size: 400) makes Product Hunt's API return a 500 (seen 2026-12-11), so ask for the plain
// field and resize with imgix's own w/h params. Its default is the full-size original.
function sizedAvatar(src) {
  if (!src) return null;
  try {
    const url = new URL(src);
    url.searchParams.set("w", "400");
    url.searchParams.set("h", "400");
    return url.toString();
  } catch {
    return src;
  }
}

// Product Hunt hands out producthunt.com/r/... tracking links instead of the real site. They sit behind a
// Cloudflare bot check, so a server can't follow them to the real URL (403, checked 2026-12-11). Keep the
// link (it works for people), minus the utm_* tags naming our app, and the builder fixes it on the form.
// Same for the Product Hunt page URL.
function stripUtm(link) {
  if (!link) return null;
  try {
    const url = new URL(link);
    for (const key of [...url.searchParams.keys()]) if (key.startsWith("utm_")) url.searchParams.delete(key);
    return url.toString();
  } catch {
    return link;
  }
}

// Product Hunt's image host. Logos are only ever copied from here (see productImages in app/actions.js).
export function isProductHuntImage(url) {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === "https:" && (hostname === "ph-files.imgix.net" || hostname.endsWith(".producthunt.com"));
  } catch {
    return false;
  }
}
