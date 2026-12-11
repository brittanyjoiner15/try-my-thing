import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getUser } from "@/lib/session";
import { getProductHuntProfile, saveProductHuntProfile } from "@/lib/data";
import {
  PRODUCTHUNT_STATE_COOKIE,
  PRODUCTHUNT_RETURN_PATHS,
  exchangeProductHuntCode,
  fetchProductHuntProfile,
} from "@/lib/producthunt";
import { captureServerError } from "@/lib/posthog-server";
import { flushPostHogLogs, logPostHogAction } from "@/lib/posthog-logs";

// Product Hunt sends people back here after "Connect Product Hunt" (connectProductHunt in app/actions.js).
// Check the state cookie, swap the code for a token, save their profile and launches, then drop the token.
export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const cookieStore = await cookies();
  const [state, returnTo] = (cookieStore.get(PRODUCTHUNT_STATE_COOKIE)?.value ?? "").split(":");
  cookieStore.delete(PRODUCTHUNT_STATE_COOKIE);
  const back = PRODUCTHUNT_RETURN_PATHS.includes(returnTo) ? returnTo : "/profile";
  const done = (status) => NextResponse.redirect(`${origin}${back}?producthunt=${status}`);

  const user = await getUser();
  if (!user) return NextResponse.redirect(`${origin}/login`);
  // They pressed Cancel on Product Hunt, which sends ?error=access_denied.
  if (searchParams.get("error")) return done("denied");
  // Missing or wrong state: the link didn't start from our button (or the 10 minute cookie ran out).
  const code = searchParams.get("code");
  if (!code || !state || searchParams.get("state") !== state) return done("error");

  const before = await getProductHuntProfile(user.id);
  let row = null;
  try {
    const token = await exchangeProductHuntCode(origin, code);
    row = await fetchProductHuntProfile(token);
    await saveProductHuntProfile({ id: user.id, ...row });
  } catch (e) {
    await captureServerError(e, { area: "producthunt_fetch", limit: e.code === "producthunt_429" ? "producthunt" : undefined });
  }
  logPostHogAction("product hunt data fetched", {
    event: "producthunt_data_fetched",
    ok: Boolean(row),
    first_time: !before,
    launches: row?.launches.length ?? 0,
    from: back,
  });
  await flushPostHogLogs();

  return done(row ? "connected" : "error");
}
