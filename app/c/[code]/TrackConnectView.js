"use client";

import { useEffect } from "react";
import posthog from "posthog-js";

// connect_link_viewed → user_signed_up (signup_source "connect_link") → in_person_connect is the funnel
// for builders' shared links. Signed-out views are anonymous until identify() in BottomNav links them.
// `source` is where the link was shared (e.g. "producthunt"), from ?ref=.
export default function TrackConnectView({ ownerId, signedIn, source }) {
  useEffect(() => {
    posthog.capture("connect_link_viewed", { referrer_id: ownerId, signed_in: signedIn, ref: source });
  }, [ownerId, signedIn, source]);
  return null;
}
