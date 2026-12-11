import { db } from "@/lib/supabase/server";

// Keeps Supabase's error code (e.g. "23505", "PGRST301") so PostHog Error tracking can group by it.
const fail = (error) => {
  if (error) throw Object.assign(new Error(error.message), { code: error.code });
};
const rightCount = (swipes) => swipes.filter((s) => s.direction === "right").length;

export async function getProfile(userId) {
  const { data } = await db().from("profiles").select("*").eq("id", userId).maybeSingle();
  return data;
}

export async function saveProfile(profile) {
  const { error } = await db().from("profiles").upsert(profile);
  fail(error);
}

// --- GitHub (see lib/github.js) ---

export async function getGitHubProfile(userId) {
  const { data } = await db().from("github_profiles").select("*").eq("id", userId).maybeSingle();
  return data;
}

export async function saveGitHubProfile(row) {
  const { error } = await db().from("github_profiles").upsert(row);
  fail(error);
}

export async function deleteGitHubProfile(userId) {
  const { error } = await db().from("github_profiles").delete().eq("id", userId);
  fail(error);
}

// --- Product Hunt (see lib/producthunt.js) ---

export async function getProductHuntProfile(userId) {
  const { data } = await db().from("producthunt_profiles").select("*").eq("id", userId).maybeSingle();
  return data;
}

export async function saveProductHuntProfile(row) {
  const { error } = await db().from("producthunt_profiles").upsert(row);
  fail(error);
}

export async function deleteProductHuntProfile(userId) {
  const { error } = await db().from("producthunt_profiles").delete().eq("id", userId);
  fail(error);
}

// Products the user hasn't swiped on, that aren't theirs and still need testers.
// Fine at pilot scale. TODO: move into a Postgres function if this grows.
export async function getDeck(userId) {
  const [{ data: products, error: e1 }, { data: mine, error: e2 }, { data: taken, error: e3 }] = await Promise.all([
    db()
      .from("products")
      .select(
        "id, name, url, tagline, wants, feedback_on, stage, perk, featured, max_testers, logo_url, screenshot_url, platforms, prompts, owner:profiles!owner_id(name)",
      )
      .eq("hidden", false)
      .not("owner_id", "is", null) // unclaimed (see claim links) never show up
      .neq("owner_id", userId)
      .order("featured", { ascending: false })
      .order("created_at", { ascending: false }),
    db().from("swipes").select("product_id").eq("tester_id", userId),
    db().from("product_requests").select("product_id").neq("status", "declined"), // passed testers free up a spot
  ]);
  fail(e1 || e2 || e3);
  const seen = new Set(mine.map((s) => s.product_id));
  const matches = {};
  taken.forEach((r) => (matches[r.product_id] = (matches[r.product_id] ?? 0) + 1));

  return products
    .filter((p) => !seen.has(p.id) && (matches[p.id] ?? 0) < p.max_testers)
    .map(({ max_testers, owner, ...p }) => ({ ...p, builder: owner.name.split(" ")[0] }));
}

export async function getMyProducts(userId) {
  const { data, error } = await db()
    .from("products")
    .select("*, swipes(direction), product_requests(status)")
    .eq("owner_id", userId)
    .order("created_at", { ascending: false });
  fail(error);
  return data.map(({ swipes, product_requests, ...p }) => ({
    ...p,
    matches: product_requests.filter((r) => r.status !== "declined").length, // same count as the deck's max_testers check
    views: swipes.length,
  }));
}

export async function createProduct(product) {
  const { error } = await db().from("products").insert(product);
  fail(error);
}

// Only the owner can update their product. ownerId null = an unclaimed product (admin edits it).
export async function updateProduct(productId, ownerId, fields) {
  let q = db().from("products").update(fields).eq("id", productId);
  q = ownerId ? q.eq("owner_id", ownerId) : q.is("owner_id", null);
  const { error } = await q;
  fail(error);
}

// Public product images (logo, screenshot). Returns the public URL.
export async function uploadImage(path, file) {
  const bucket = db().storage.from("product-images");
  const { error } = await bucket.upload(path, file, { contentType: file.type, upsert: true });
  fail(error);
  return bucket.getPublicUrl(path).data.publicUrl;
}

// ownerId set = only the owner may change it; null = admin.
export async function setProductHidden(productId, hidden, ownerId = null) {
  let q = db().from("products").update({ hidden }).eq("id", productId);
  if (ownerId) q = q.eq("owner_id", ownerId);
  const { error } = await q;
  fail(error);
}

// Hard delete. ownerId set = only the owner may delete it; null = admin.
// Swipes, product requests and their "wants to try" chat lines go with it (on delete cascade).
// Returns false when nothing was deleted (not found, or not the owner).
export async function deleteProduct(productId, ownerId = null) {
  // Chats that held a request for this product. Read before the delete, since the cascade removes the link.
  const { data: requests, error: e1 } = await db().from("product_requests").select("chat_id").eq("product_id", productId);
  fail(e1);

  let q = db().from("products").delete().eq("id", productId);
  if (ownerId) q = q.eq("owner_id", ownerId);
  const { data: deleted, error: e2 } = await q.select("id");
  fail(e2);
  if (!deleted.length) return false;

  // A chat that only held this product's request is now empty. Remove it so it doesn't sit in the inbox.
  // Chats with typed messages or other requests stay.
  for (const chatId of new Set(requests.map((r) => r.chat_id))) {
    const [{ count: msgs }, { count: reqs }] = await Promise.all([
      db().from("messages").select("id", { count: "exact", head: true }).eq("chat_id", chatId),
      db().from("product_requests").select("id", { count: "exact", head: true }).eq("chat_id", chatId),
    ]);
    if (msgs === 0 && reqs === 0) await db().from("chats").delete().eq("id", chatId);
  }

  // Images live under <product id>/ in the bucket. Best effort: a leftover file is harmless.
  const bucket = db().storage.from("product-images");
  const { data: files } = await bucket.list(productId);
  if (files?.length) await bucket.remove(files.map((f) => `${productId}/${f.name}`));
  return true;
}

export async function countRecentRightSwipes(userId, sinceIso) {
  const { count } = await db()
    .from("swipes")
    .select("*", { count: "exact", head: true })
    .eq("tester_id", userId)
    .eq("direction", "right")
    .gte("created_at", sinceIso);
  return count ?? 0;
}

export async function getProductWithOwner(productId) {
  const { data } = await db().from("products").select("*, owner:profiles!owner_id(*)").eq("id", productId).maybeSingle();
  return data;
}

export async function insertSwipe(swipe) {
  const { error } = await db().from("swipes").insert(swipe);
  if (error?.code === "23505") return { duplicate: true };
  fail(error);
  return {};
}

export async function getAdminData() {
  const [{ data: matches }, { data: products }, { count: people }, { count: openChats }] = await Promise.all([
    db()
      .from("swipes")
      .select("created_at, tester:profiles(name, email), product:products(name, owner:profiles!owner_id(name, email))")
      .eq("direction", "right")
      .order("created_at", { ascending: false }),
    db()
      .from("products")
      .select("id, name, url, hidden, owner_id, claim_code, created_at, owner:profiles!owner_id(name, email), swipes(direction)")
      .order("created_at", { ascending: false }),
    db().from("profiles").select("*", { count: "exact", head: true }),
    // An open chat = both sides connected (accepted request, builder match or in-person connect).
    db().from("chats").select("*", { count: "exact", head: true }).eq("status", "open"),
  ]);
  return {
    people,
    openChats,
    matches: matches.map((m) => ({ created_at: m.created_at, product: m.product, builder: m.product.owner, tester: m.tester })),
    products: products.map(({ swipes, ...p }) => ({ ...p, matches: rightCount(swipes), views: swipes.length })),
  };
}

// --- Builder ↔ builder matching ---

const BUILDER_CARD_FIELDS = "id, name, avatar_url, role, stack, building, topics, looking_for, location, lat, lng, featured_repos";

// Opted-in builders the user hasn't swiped on yet. Ranking happens in lib/builder-match.js.
// Fine at pilot scale. TODO: move into a Postgres function if this grows.
export async function getBuilderCandidates(userId) {
  const [{ data: people, error: e1 }, { data: seen, error: e2 }] = await Promise.all([
    db().from("profiles").select(BUILDER_CARD_FIELDS).eq("open_to_builders", true).neq("id", userId),
    db().from("builder_likes").select("to_id").eq("from_id", userId),
  ]);
  fail(e1 || e2);
  const seenIds = new Set(seen.map((l) => l.to_id));
  const fresh = people.filter((p) => !seenIds.has(p.id));
  if (!fresh.length) return [];

  // Second query, not a join: github_profiles points at auth.users, so PostgREST can't see a link to profiles.
  const { data: github, error: e3 } = await db()
    .from("github_profiles")
    .select("id, languages, repos")
    .in("id", fresh.map((p) => p.id));
  fail(e3);
  const byId = new Map(github.map((g) => [g.id, g]));
  return fresh.map((p) => ({ ...p, github: byId.get(p.id) ?? null }));
}

export async function insertBuilderLike(like) {
  const { error } = await db().from("builder_likes").insert(like);
  if (error?.code === "23505") return { duplicate: true };
  fail(error);
  return {};
}

export async function hasRightLike(fromId, toId) {
  const { count } = await db()
    .from("builder_likes")
    .select("*", { count: "exact", head: true })
    .eq("from_id", fromId)
    .eq("to_id", toId)
    .eq("direction", "right");
  return Boolean(count);
}

// --- In-person connect (/c/<code>, see lib/connect.js) ---

export async function getProfileByConnectCode(code) {
  const { data } = await db().from("profiles").select("*").eq("connect_code", code).maybeSingle();
  return data;
}

export async function setConnectCode(userId, code) {
  const { error } = await db().from("profiles").update({ connect_code: code }).eq("id", userId);
  fail(error);
}

// --- Claim links (/claim/<code>, see lib/claim.js) ---

export async function getProductByClaimCode(code) {
  const { data } = await db().from("products").select("*").eq("claim_code", code).is("owner_id", null).maybeSingle();
  return data;
}

// One UPDATE that only matches while there's no owner, so two people claiming at once can't both win.
// Returns the product id, or null when the code is gone or already claimed.
export async function claimProduct(code, userId) {
  const { data, error } = await db()
    .from("products")
    .update({ owner_id: userId, claim_code: null })
    .eq("claim_code", code)
    .is("owner_id", null)
    .select("id")
    .maybeSingle();
  fail(error);
  return data?.id ?? null;
}

// --- Chat ---
// One chat per pair of people, user_a < user_b. The a_*/b_* read and notify columns belong to user_a/user_b.
// Product requests live in the pair's chat (product_requests), each with its own accept/pass.

// What the other person in a chat can see. No email: matches talk in the app now.
const CHAT_PERSON_FIELDS = "id, name, avatar_url, role, stack, building, location, discord_handle, github_url, linkedin_url";
const REQUEST_FIELDS = "id, chat_id, tester_id, status, created_at, product:products(id, name, url, feedback_on, owner_id)";
const CHAT_SELECT = `*, a:profiles!user_a(${CHAT_PERSON_FIELDS}), b:profiles!user_b(${CHAT_PERSON_FIELDS}), requests:product_requests(${REQUEST_FIELDS})`;
const MESSAGE_FIELDS = "id, sender_id, body, kind, request_id, created_at";

// Adds the fields every page uses: who "them" is, my side's read time, whether there's something unread,
// and which product requests wait on me (my product, still pending).
function withMyView(chat, userId) {
  const mine = chat.user_a === userId ? "a" : "b";
  const { a, b, ...rest } = chat;
  const readAt = rest[`${mine}_read_at`];
  const requests = (rest.requests ?? []).sort((x, y) => x.created_at.localeCompare(y.created_at));
  return {
    ...rest,
    requests,
    me: mine,
    them: mine === "a" ? b : a,
    waitingOnMe: requests.filter((r) => r.status === "pending" && r.product.owner_id === userId),
    unread: Boolean(rest.last_message_at && rest.last_sender_id !== userId && (!readAt || rest.last_message_at > readAt)),
  };
}

// The pair's chat, made if there isn't one yet. user_a/user_b get sorted here.
// Returns { id, status, created }. created is false when the pair already had a chat.
export async function createChat({ user_a, user_b, status }) {
  const [lo, hi] = [user_a, user_b].sort();
  const { data, error } = await db().from("chats").insert({ user_a: lo, user_b: hi, status }).select("id, status").single();
  if (error?.code !== "23505") {
    fail(error);
    return { ...data, created: true };
  }
  const { data: existing, error: e2 } = await db().from("chats").select("id, status").eq("user_a", lo).eq("user_b", hi).single();
  fail(e2);
  return { ...existing, created: false };
}

export async function getChats(userId) {
  const { data, error } = await db()
    .from("chats")
    .select(CHAT_SELECT)
    .or(`user_a.eq.${userId},user_b.eq.${userId}`)
    .order("created_at", { ascending: false });
  fail(error);
  return data.map((c) => withMyView(c, userId));
}

// Null unless userId is in the chat, so callers can use it as the access check.
export async function getChat(chatId, userId) {
  const { data } = await db().from("chats").select(CHAT_SELECT).eq("id", chatId).maybeSingle();
  if (!data || (data.user_a !== userId && data.user_b !== userId)) return null;
  return withMyView(data, userId);
}

// Returns the new request, or { duplicate: true } if this tester already asked for this product.
export async function createProductRequest(request) {
  const { data, error } = await db().from("product_requests").insert(request).select(REQUEST_FIELDS).single();
  if (error?.code === "23505") return { duplicate: true };
  fail(error);
  return data;
}

export async function getProductRequest(requestId) {
  const { data } = await db().from("product_requests").select(REQUEST_FIELDS).eq("id", requestId).maybeSingle();
  return data;
}

export async function setProductRequestStatus(requestId, status) {
  const { error } = await db()
    .from("product_requests")
    .update({ status, answered_at: new Date().toISOString() })
    .eq("id", requestId);
  fail(error);
}

// Oldest first. sinceIso = only messages newer than that (for polling).
export async function getMessages(chatId, sinceIso = null) {
  let q = db().from("messages").select(MESSAGE_FIELDS).eq("chat_id", chatId);
  if (sinceIso) q = q.gt("created_at", sinceIso);
  const { data, error } = await q.order("created_at").limit(500);
  fail(error);
  return data;
}

// message.kind defaults to "text". A "request" line needs request_id.
// last_message_at/last_sender_id only follow typed messages: they drive unread, "last message" dates and
// the first-message/reply stats. Pending requests get their own badge (waitingOnMe).
export async function insertMessage(message) {
  const { data, error } = await db().from("messages").insert(message).select(MESSAGE_FIELDS).single();
  fail(error);
  if (data.kind !== "text") return data;
  const { error: e2 } = await db()
    .from("chats")
    .update({ last_message_at: data.created_at, last_sender_id: message.sender_id })
    .eq("id", message.chat_id);
  fail(e2);
  return data;
}

export async function setChatStatus(chatId, status) {
  const { error } = await db().from("chats").update({ status }).eq("id", chatId);
  fail(error);
}

// side = "a" | "b" (chat.me). field = "read" | "notified".
export async function touchChat(chatId, side, field) {
  const { error } = await db().from("chats").update({ [`${side}_${field}_at`]: new Date().toISOString() }).eq("id", chatId);
  fail(error);
}

// { chatId: number of typed messages from them I haven't read } for the unread chats in `chats` (from getChats).
// One query for all of them; the per-chat read time is applied here since each chat has its own.
export async function getUnreadMessageCounts(userId, chats) {
  const unread = chats.filter((c) => c.unread);
  if (unread.length === 0) return {};
  const { data, error } = await db()
    .from("messages")
    .select("chat_id, created_at")
    .in("chat_id", unread.map((c) => c.id))
    .neq("sender_id", userId)
    .eq("kind", "text")
    .order("created_at", { ascending: false })
    .limit(1000);
  fail(error);
  const readAt = Object.fromEntries(unread.map((c) => [c.id, c[`${c.me}_read_at`]]));
  const counts = {};
  for (const m of data) {
    if (!readAt[m.chat_id] || m.created_at > readAt[m.chat_id]) counts[m.chat_id] = (counts[m.chat_id] ?? 0) + 1;
  }
  return counts;
}

// Typed messages only, for the rate limit. Request lines don't count.
export async function countRecentMessages(userId, sinceIso) {
  const { count } = await db()
    .from("messages")
    .select("*", { count: "exact", head: true })
    .eq("sender_id", userId)
    .eq("kind", "text")
    .gte("created_at", sinceIso);
  return count ?? 0;
}

// For the tab bar badge: chats with something I haven't read, or a product request waiting on me.
export async function countUnreadChats(userId) {
  // Lighter than getChats: this runs on every page load (layout).
  const { data, error } = await db()
    .from("chats")
    .select("user_a, user_b, status, last_message_at, last_sender_id, a_read_at, b_read_at, requests:product_requests(id, status, created_at, product:products(owner_id))")
    .or(`user_a.eq.${userId},user_b.eq.${userId}`)
    .neq("status", "declined");
  fail(error);
  return data.map((c) => withMyView(c, userId)).filter((c) => c.unread || c.waitingOnMe.length > 0).length;
}

// --- Web push (see lib/push.js) ---

export async function getPushSubscriptions(userId) {
  const { data, error } = await db().from("push_subscriptions").select("endpoint, p256dh, auth").eq("user_id", userId);
  fail(error);
  return data;
}

// Upsert on endpoint: re-enabling on the same device (or the browser rotating keys) replaces the old row.
export async function savePushSubscription({ userId, endpoint, p256dh, auth, userAgent }) {
  const { error } = await db()
    .from("push_subscriptions")
    .upsert({ endpoint, user_id: userId, p256dh, auth, user_agent: userAgent, created_at: new Date().toISOString() });
  fail(error);
}

// userId is optional: the sender deletes dead endpoints for anyone, the "turn off" button only its own.
export async function deletePushSubscription(endpoint, userId) {
  let q = db().from("push_subscriptions").delete().eq("endpoint", endpoint);
  if (userId) q = q.eq("user_id", userId);
  const { error } = await q;
  fail(error);
}
