// Demo data for showing the app: fake builders, their products, and matches waiting on your account.
// Optionally adds today's top Product Hunt launches as cards.
//
//   node --env-file=.env.local scripts/seed-demo.mjs seed --me you@gmail.com [--producthunt]
//   node --env-file=.env.local scripts/seed-demo.mjs reset
//
// Writes to the real database (dev and prod share one), so real users see this data until you reset.
// Every demo account is an auth user with user_metadata.demo_seed = true; `reset` deletes them, and
// their profiles, products, likes, chats and messages go with them (on delete cascade).
//
// Demo emails are plus addresses on --me (you+tmt-demo-maya@gmail.com), so any match email
// lands in your own inbox, and you can sign in as a demo builder to accept a request live.
//
// --producthunt needs PRODUCT_HUNT_TOKEN (developer token from producthunt.com/v2/oauth/applications).
// Those cards are owned by one demo account named "Product Hunt", not by fake makers.

import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) exit("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY. Run with --env-file=.env.local.");
const db = createClient(url, key, { auth: { persistSession: false } });

const args = process.argv.slice(2);
const cmd = args[0];
const flag = (name) => args.includes(`--${name}`);
const opt = (name) => args[args.indexOf(`--${name}`) + 1];

// --- Demo builders (fictional people, fictional products) ---

const BUILDERS = [
  {
    slug: "maya",
    name: "Maya Okafor",
    role: "founder",
    stack: "Next.js, Supabase, Tailwind",
    building: "A calmer inbox for freelancers: invoices, contracts and client emails in one thread.",
    topics: ["Productivity", "B2B SaaS", "LLM apps"],
    looking_for: ["Feedback swaps", "Accountability buddy"],
    location: "Austin, United States", lat: 30.3, lng: -97.7,
    likesYou: true, chat: true,
    product: {
      name: "Threadline",
      tagline: "Every client, one tidy thread",
      url: "https://example.com/threadline",
      wants: "Freelancers juggling 3+ clients",
      feedback_on: "Onboarding: does connecting Gmail feel safe?",
      stage: "Private beta",
      perk: "Free for a year",
      platforms: ["Web app", "Chrome extension"],
      prompts: [
        ["I was built because…", "Maya lost a $4k invoice in a reply-all chain. Never again."],
        ["Don't swipe right if you…", "enjoy having 40 tabs of Gmail open."],
        ["The bug I've learned to live with…", "Threads from your mom sometimes get filed under 'Clients'."],
      ],
    },
  },
  {
    slug: "dev",
    name: "Dev Raman",
    role: "engineer",
    stack: "Rust, TypeScript, SQLite",
    building: "A local-first CLI that turns your shell history into runbooks.",
    topics: ["Dev tools", "Open source", "Infra & DevOps"],
    looking_for: ["Talking shop", "Collaborators"],
    location: "Toronto, Canada", lat: 43.7, lng: -79.4,
    likesYou: true, chat: false,
    product: {
      name: "Runbook.sh",
      tagline: "Your shell history, turned into docs",
      url: "https://example.com/runbook",
      wants: "Anyone who's on call",
      feedback_on: "Is the auto-grouping of commands right?",
      stage: "Open source, v0.4",
      perk: "Your name in the contributors list",
      platforms: ["CLI", "MCP server"],
      prompts: [
        ["My stack's love language is…", "Zero network calls. Your history never leaves your laptop."],
        ["My most controversial feature is…", "It deletes `ls` from your runbooks. Nobody needs that."],
        ["First date idea: try this flow…", "`runbook last 1h` after your next incident."],
      ],
    },
  },
  {
    slug: "priya",
    name: "Priya Shah",
    role: "designer",
    stack: "Figma, SwiftUI",
    building: "A habit app for people who hate habit apps.",
    topics: ["Consumer apps", "Health", "Mobile"],
    looking_for: ["Feedback swaps", "Coffee or co-working IRL"],
    location: "Brooklyn, United States", lat: 40.7, lng: -73.9,
    likesYou: true, chat: true,
    product: {
      name: "Meh Habits",
      tagline: "Streaks that forgive you",
      url: "https://example.com/meh",
      wants: "People who've quit 3+ habit apps",
      feedback_on: "Does the 'skip day' feel like cheating?",
      stage: "TestFlight",
      perk: "Lifetime premium",
      platforms: ["iPhone"],
      prompts: [
        ["Green flag: you'll love me if…", "you've ever felt judged by a streak counter."],
        ["Typical Sunday for me:", "Reminding you to drink one (1) glass of water. Gently."],
        ["2 truths and a lie about my roadmap", "Widgets. Apple Watch. A leaderboard."],
      ],
    },
  },
  {
    slug: "sam",
    name: "Sam Lindqvist",
    role: "PM",
    stack: "Python, Postgres, dbt",
    building: "Weekly metric digests that explain why a number moved, not just that it did.",
    topics: ["Analytics & data", "AI agents", "B2B SaaS"],
    looking_for: ["Feedback swaps", "Co-founder"],
    location: "Stockholm, Sweden", lat: 59.3, lng: 18.1,
    likesYou: true, chat: false,
    product: {
      name: "So What Digest",
      tagline: "Your dashboard, explained in 5 bullets",
      url: "https://example.com/sowhat",
      wants: "PMs and founders who check metrics on Monday",
      feedback_on: "Are the 'why it moved' guesses believable?",
      stage: "Paid pilot with 4 teams",
      perk: "3 months free",
      platforms: ["Web app", "Slack / Discord bot"],
      prompts: [
        ["I'm weirdly good at…", "noticing your signup drop was just a holiday in Brazil."],
        ["Looking for someone who…", "has a dashboard nobody on their team reads."],
        ["My changelog says I'm…", "now 40% less confident about causality. Growth."],
      ],
    },
  },
  {
    slug: "lena",
    name: "Lena Park",
    role: "engineer",
    stack: "Kotlin, Firebase",
    building: "Grocery lists that split themselves between roommates.",
    topics: ["Consumer apps", "Mobile", "Fintech & payments"],
    looking_for: ["Feedback swaps", "Talking shop"],
    location: "Seattle, United States", lat: 47.6, lng: -122.3,
    likesYou: false, chat: false,
    product: {
      name: "Splitcart",
      tagline: "Shared groceries, no awkward Venmo",
      url: "https://example.com/splitcart",
      wants: "People with roommates or partners",
      feedback_on: "Is splitting by item too fiddly?",
      stage: "Android beta",
      perk: "Free forever for testers",
      platforms: ["Android", "Web app"],
      prompts: [
        ["Don't swipe right if you…", "still owe your roommate for oat milk from March."],
        ["I was built because…", "a $3.49 bag of limes ended a friendship."],
      ],
    },
  },
  {
    slug: "omar",
    name: "Omar Haddad",
    role: "founder",
    stack: "Go, React, Claude API",
    building: "An agent that reads your support tickets and drafts the bug report for engineering.",
    topics: ["AI agents", "Dev tools", "B2B SaaS"],
    looking_for: ["Collaborators", "Feedback swaps"],
    location: "London, United Kingdom", lat: 51.5, lng: -0.1,
    likesYou: false, chat: false,
    product: {
      name: "Ticket2Bug",
      tagline: "Support tickets in, reproducible bugs out",
      url: "https://example.com/ticket2bug",
      wants: "Support leads and on-call engineers",
      feedback_on: "Would you trust its repro steps?",
      stage: "Design partners",
      perk: "Free during beta + a call with the founder",
      platforms: ["Web app", "AI agent skill"],
      prompts: [
        ["My most controversial feature is…", "It closes duplicate tickets without asking."],
        ["Green flag: you'll love me if…", "'can't reproduce' is your least favorite phrase."],
        ["Looking for someone who…", "has a Zendesk queue over 200."],
      ],
    },
  },
];

const PH_OWNER = {
  slug: "producthunt",
  name: "Product Hunt",
  role: "other",
  stack: "Today's launches",
  building: "Today's top Product Hunt launches, added for a demo.",
  topics: [],
  looking_for: [],
  open_to_builders: false,
};

// --- Commands ---

if (cmd === "seed") await seed();
else if (cmd === "reset") await reset();
else exit("Usage: seed --me you@gmail.com [--producthunt]  |  reset");

async function seed() {
  const me = opt("me");
  if (!me || !me.includes("@")) exit("Pass --me with the email you sign in with.");
  const { data: myProfile } = await db.from("profiles").select("id, name").eq("email", me).maybeSingle();
  if (!myProfile) exit(`No profile for ${me}. Sign in and finish onboarding first.`);
  console.log(`Seeding for ${myProfile.name}`);

  const builders = [];
  for (const b of BUILDERS) {
    const id = await demoUser(me, b.slug);
    await upsertProfile(id, me, b, { open_to_builders: true });
    await upsertProduct(id, b.product);
    builders.push({ ...b, id });
    console.log(`  builder ${b.name}`);
  }

  // Builders who already swiped right on you: swipe right on them and it's an instant match.
  for (const b of builders.filter((b) => b.likesYou && !b.chat)) {
    await db.from("builder_likes").upsert({ from_id: b.id, to_id: myProfile.id, direction: "right" });
  }

  // Two open chats so /matches isn't empty, with a short back-and-forth.
  for (const b of builders.filter((b) => b.chat)) {
    await db.from("builder_likes").upsert([
      { from_id: b.id, to_id: myProfile.id, direction: "right" },
      { from_id: myProfile.id, to_id: b.id, direction: "right" },
    ]);
    const chatId = await openChat(myProfile.id, b.id, "open");
    await seedMessages(chatId, [
      [b.id, `Hey ${myProfile.name.split(" ")[0]}! Saw you're into ${b.topics[0].toLowerCase()} too. What are you building right now?`],
      [myProfile.id, `Hi ${b.name.split(" ")[0]}! Would love to swap feedback. I'll try ${b.product.name} this week.`],
      [b.id, "Amazing, I'll send you a beta invite. Happy to try yours too."],
    ]);
  }

  // Requests to try your own products, so "Waiting on you" has something to accept live.
  const { data: mine } = await db.from("products").select("id, name").eq("owner_id", myProfile.id).eq("hidden", false);
  const testers = builders.filter((b) => !b.chat).slice(0, 2);
  for (const [i, t] of testers.entries()) {
    const product = mine?.[i % (mine?.length || 1)];
    if (!product) break;
    const chatId = await openChat(t.id, myProfile.id, "pending");
    const { data: req, error } = await db
      .from("product_requests")
      .upsert({ chat_id: chatId, tester_id: t.id, product_id: product.id }, { onConflict: "tester_id,product_id" })
      .select("id")
      .single();
    check(error);
    const { data: line } = await db.from("messages").select("id").eq("request_id", req.id).maybeSingle();
    if (!line) {
      check((await db.from("messages").insert({ chat_id: chatId, sender_id: t.id, kind: "request", request_id: req.id, body: `wants to try ${product.name}` })).error);
    }
    console.log(`  ${t.name} wants to try ${product.name}`);
  }
  if (!mine?.length) console.log("  (You have no live products, so no incoming requests were added.)");

  if (flag("producthunt")) await seedProductHunt(me);
  console.log("Done. Run `reset` after the demo to remove all of it.");
}

async function seedProductHunt(me) {
  const token = process.env.PRODUCT_HUNT_TOKEN;
  if (!token) exit("Set PRODUCT_HUNT_TOKEN to use --producthunt.");
  const start = new Date();
  start.setUTCHours(start.getUTCHours() - 24); // PH's day runs on Pacific time, so take the last 24 hours
  const query = `query($after: DateTime!) {
    posts(first: 10, order: VOTES, postedAfter: $after) {
      edges { node { name tagline description url website votesCount
        thumbnail { url } media { url type } topics(first: 3) { edges { node { name } } } } }
    }
  }`;
  const res = await fetch("https://api.producthunt.com/v2/api/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ query, variables: { after: start.toISOString() } }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) exit(`Product Hunt API failed: ${JSON.stringify(json.errors ?? json)}`);

  const ownerId = await demoUser(me, PH_OWNER.slug);
  await upsertProfile(ownerId, me, PH_OWNER, {});
  for (const { node: p } of json.data.posts.edges) {
    const topics = p.topics.edges.map((e) => e.node.name);
    const shot = p.media.find((m) => m.type === "image")?.url ?? null;
    await upsertProduct(ownerId, {
      name: p.name.slice(0, 60),
      tagline: p.tagline,
      url: p.url, // the Product Hunt page, which links on to the product
      wants: topics.length ? `People into ${topics.join(", ")}` : "Early adopters",
      feedback_on: "First impressions",
      stage: "Launched on Product Hunt today",
      perk: `${p.votesCount} upvotes and counting`,
      platforms: ["Web app"],
      logo_url: p.thumbnail?.url ?? null,
      screenshot_url: shot,
      prompts: [
        ["I was built because…", clip(p.description || p.tagline)],
        ["My changelog says I'm…", `launching today on Product Hunt with ${p.votesCount} upvotes.`],
      ],
    });
    console.log(`  PH ${p.name} (${p.votesCount} votes)`);
  }
}

async function reset() {
  let removed = 0;
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    check(error);
    for (const u of data.users.filter((u) => u.user_metadata?.demo_seed)) {
      check((await db.auth.admin.deleteUser(u.id)).error);
      removed++;
    }
    if (data.users.length < 1000) break;
  }
  console.log(`Removed ${removed} demo accounts and everything they owned.`);
}

// --- Helpers ---

function demoEmail(me, slug) {
  const [local, domain] = me.split("@");
  return `${local.split("+")[0]}+tmt-demo-${slug}@${domain}`;
}

// Creates the auth user, or finds it if a previous run already did (so seed can run twice).
async function demoUser(me, slug) {
  const email = demoEmail(me, slug);
  const { data, error } = await db.auth.admin.createUser({ email, email_confirm: true, user_metadata: { demo_seed: true } });
  if (!error) return data.user.id;
  const { data: existing } = await db.from("profiles").select("id").eq("email", email).maybeSingle();
  if (existing) return existing.id;
  for (let page = 1; ; page++) {
    const { data: list, error: e2 } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    check(e2);
    const found = list.users.find((u) => u.email === email);
    if (found) return found.id;
    if (list.users.length < 1000) break;
  }
  exit(`Couldn't create ${email}: ${error.message}`);
}

async function upsertProfile(id, me, b, extra) {
  const { slug, product, likesYou, chat, ...fields } = b;
  check((await db.from("profiles").upsert({ id, email: demoEmail(me, slug), consent_at: new Date().toISOString(), ...fields, ...extra })).error);
}

// One product per name per owner, so re-running updates instead of duplicating.
async function upsertProduct(ownerId, p) {
  const row = { ...p, owner_id: ownerId, prompts: p.prompts.map(([prompt, answer]) => ({ prompt, answer: clip(answer) })) };
  const { data: existing } = await db.from("products").select("id").eq("owner_id", ownerId).eq("name", p.name).maybeSingle();
  const { error } = existing
    ? await db.from("products").update(row).eq("id", existing.id)
    : await db.from("products").insert(row);
  check(error);
}

async function openChat(a, b, status) {
  const [lo, hi] = [a, b].sort();
  const { data: existing } = await db.from("chats").select("id").eq("user_a", lo).eq("user_b", hi).maybeSingle();
  if (existing) return existing.id;
  const { data, error } = await db.from("chats").insert({ user_a: lo, user_b: hi, status }).select("id").single();
  check(error);
  return data.id;
}

async function seedMessages(chatId, lines) {
  const { count } = await db.from("messages").select("id", { count: "exact", head: true }).eq("chat_id", chatId).eq("kind", "text");
  if (count) return;
  const start = Date.now() - lines.length * 20 * 60_000; // 20 minutes apart, ending now
  const rows = lines.map(([sender_id, body], i) => ({ chat_id: chatId, sender_id, body, created_at: new Date(start + i * 20 * 60_000).toISOString() }));
  check((await db.from("messages").insert(rows)).error);
  const last = rows.at(-1);
  check((await db.from("chats").update({ last_message_at: last.created_at, last_sender_id: last.sender_id }).eq("id", chatId)).error);
}

function clip(text) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= 150 ? clean : clean.slice(0, 149).trimEnd() + "…";
}

function check(error) {
  if (error) exit(error.message);
}

function exit(message) {
  console.error(message);
  process.exit(1);
}
