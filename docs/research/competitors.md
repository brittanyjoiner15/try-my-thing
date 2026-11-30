# Competitor research

Started 2026-11-30. Question: has anyone built "Tinder for trying software" before, and why hasn't Product Hunt?

## Summary
- Many small products have tried parts of this idea. None got big, and most of the closest ones are dead.
- They seem to fail after launch, not before. The likely cause is too few active users (testers especially) and people ghosting after a match. It is not that the app is hard to build.
- Product Hunt tried pre-launch tools (Ship, then "Coming Soon" pages) and wound both down. Its business is launch-day attention, not 1:1 matching.
- Even the best launch (producTinder, 164 followers) was switched off within about 4 months. A good launch day doesn't keep a matching app alive.
- The one exchange still running with real results (PeerPlay, 117 testing rounds) has the same two problems: ghosting, and demand that comes in bursts (zero active rounds right now).
- Our best advantages are events (they bring everyone in at the same time) and the PostHog community (it brings in testers).

## Products checked

| Product | What it does | Status (checked 2026-11-30) |
|---|---|---|
| [producTinder](https://www.producthunt.com/products/productinder-2/reviews) | Product Hunt makers swipe on each other's launches and match to support each other | Inactive. Maker: [Furkan Yilmaz](https://www.linkedin.com/in/ylmzfurkan/). Britt sent a connection request. |
| [ValidateSwipe](https://www.producthunt.com/products/validateswipe/launches) | People swipe on pitches and must leave written feedback to earn credits | Dead. No comments on its PH launch, maker's Twitter suspended, not found on LinkedIn. |
| [StartupSwipe](https://www.producthunt.com/products/startupswipe) | Swipe on startup ideas, top ideas get rewards or investor access | Closest idea. Site is up, but sign-up doesn't work. |
| [Swipy](https://www.producthunt.com/products/swipy) | Swipe app for founders and investors | Alive, but it's for investors, not testing. |
| [Swivly](https://www.producthunt.com/products/swivly/reviews) | "Tinder for founders, investors, builders" | Not checked yet. |

### Desk research (2026-11-30, no founder contact)
Sources: Product Hunt pages, live site checks, Wayback Machine, domain records (RDAP), web search for maker posts.

| Product | Launched | PH traction | Maker replied? | Site today | What it tells us |
|---|---|---|---|---|---|
| producTinder (`productinder.app`) | ~Aug 2026 (domain registered 2026-07-22) | 63 upvotes, 164 followers, 6 outside comments | Yes, all 5 | **Vercel "DEPLOYMENT_DISABLED" (402 Payment Required).** Domain paid to 2027-07. | Best launch of the group, still dead in about 4 months. The hosting was switched off, likely an unpaid bill or usage limit: the maker stopped paying for it. |
| ValidateSwipe (`vs-peach.vercel.app`) | 2025, built in a 10-day hackathon | 5 upvotes, 3 followers, 0 comments | n/a | Up, renamed "ValidateThis - 100 Honest Opinions in 48 Hours" | A hackathon project. A free Vercel site stays up forever, so "live" doesn't mean anyone runs it. |
| StartupSwipe (`startup-swipe.vercel.app`) | Nov 2024 | 5 upvotes, 11 followers, 1 comment | No | Up, sign-up broken (Britt tested) | Abandoned about 2 years ago and never got traction. |
| Swivly (`swivly.site`) | Jul 2025 | 3 upvotes, 3 followers, 6 comments | No | **Domain gone** (no DNS, no registration record). Last Wayback snapshot 2026-05. | Domain allowed to expire after about a year. |
| Swipy (`swipy.space`) | Jan 2026 | 7 upvotes, 23 followers, 1 comment | No | Up | Investor matching, not testing. Domain expires **2027-01-07**: if it isn't renewed, that's the signal. |

None of them has an iOS or Android app. All are web apps, most on free Vercel hosting. No maker posted a "shutting down" note or a post-mortem that we could find.

**What the desk research adds:**
- **Even producTinder's good launch didn't last.** 164 followers is a strong PH launch for a side project, and it still shut down within months. A good launch day doesn't keep a matching app going. People need a reason to come back.
- **producTinder had a lot of friction:** manual maker approval, credits held per match, and an AI check of screenshots. Every match needed proof. Likely too much work for a small reward.
- **producTinder's match = "upvote my launch."** Product Hunt discourages vote trading, so the product had a policy risk on top of the platform it depended on. (Our inference, not confirmed.)
- **Most makers stopped replying at launch.** 4 of 5 never answered a single comment. These were one-off launches, not products someone kept working on.
- **"Site is up" is a weak signal.** Free hosting keeps dead projects online. Broken sign-up or disabled deployments are the real signals.

### Beta-swap apps (builders only, "test mine and I'll test yours")
- [BetaTrade](https://www.producthunt.com/discussions/join-betatrade-a-free-community-for-founders-to-become-each-other-s-beta-users), [Indietests](https://betalist.com/startups/indietests), [TesterBuddy](https://www.producthunt.com/p/testerbuddy-beta-feedback-exchange): credits or karma for testing others.
- [BetaSwap](https://www.producthunt.com/products/betaswap), [BetaLobby](https://sourceforge.net/software/product/BetaLobby/), [BetaTribe](https://www.producthunt.com/products/betatribe/alternatives): Android only. They exist to meet Google Play's rule of 12 testers for 14 days, so people have a forced reason to join.

### PeerPlay: the best write-up we found
[PeerPlay](https://peerplay.vmcreate.rs) by Viktor Molnar is a free app where Android developers test each other's apps to meet Google Play's rule (12 testers for 14 days). He wrote up [117 completed campaigns](https://www.indiehackers.com/post/117-developers-have-shipped-through-my-reciprocal-testing-app-some-of-what-they-said-surprised-me-bf9c978eb0) (Indie Hackers, 2026-09-13).

What he learned:
- **Reciprocity works when it's immediate.** "Got testers very fast cause i also tested their apps." People who give first get help first. People who treat it as a one-way ask don't.
- **Ghosting is the default failure.** Testers don't show up and developers quit mid-campaign. He spent more engineering time on stopping ghosting than on almost anything else. His fix is a **quit counter that everyone can see but that carries no penalty**.
- **Meeting the headcount isn't real testing.** One developer had "only 4 consistent testers out of the 19." Google's rule counts people, not whether anyone actually used the app.
- **Real testing finds real bugs.** One team found an OAuth login bug through testers.
- **Word of mouth followed.** One user, unprompted, sent about 10 other people. Several said it beat paid tester services.
- **Big problem: demand comes in bursts.** He has **zero active campaigns right now**. The network is only worth something while campaigns are running, and he hasn't solved that. He says this, not the testing experience, is the actual problem.

## Lessons for try my thing
1. **Measure real use, not matches.** A match doesn't mean anyone tried the product. Track whether the tester actually opened it and replied in chat (see the funnel in Open questions).
2. **Make following through visible without punishing people.** For example, show "usually replies within a day" on a profile, or how many accepted matches someone followed through on. This is PeerPlay's quit-counter idea.
3. **Plan for bursts.** PeerPlay died down between bursts of demand. Events can create those bursts on purpose: a "try my thing night" or a batch of new builders after a meetup gives everyone something to swipe on at the same time.
4. **Give first.** Nudge builders to try someone else's product before or soon after they post their own.
5. **The forced reason matters.** PeerPlay gets demand from Google's rule. Our forced reasons have to be the community, events and a builder needing feedback before launch.

### Product Hunt
- [Ship](https://help.producthunt.com/en/articles/6802352-what-s-next-for-ship) (paid pre-launch pages for collecting early users) no longer takes new sign-ups.
- The ["Coming Soon" teaser pages that followed were also dropped](https://www.producthunt.com/p/general/product-hunt-discontinued-coming-soon-teaser-pages-did-they-work-for-you).
- Why they likely won't build this: they make money from launch-day traffic (votes, leaderboard, sponsored spots). 1:1 matching makes neither.

## What the evidence says about why they failed
1. **Not enough testers.** Builders always want testers. People who test without building anything are rare, so most competitors fell back on builders testing each other.
2. **Ghosting after a match.** People say yes, then never open the product ([example](https://www.indiehackers.com/post/2-weeks-of-helping-people-in-reddit-threads-2-people-said-yes-to-beta-testing-both-ghosted-heres-what-i-m-learning-9f0f402483)).
3. **No distribution.** Most launched on PH with 2 to 23 followers. They probably died before matching could be tested at all.
4. **The ones still running have a forced reason to exist** (Google Play's 12-tester rule). Without a rule like that, people need another reason to test.

Note: a dead side project doesn't prove the idea is bad. Most of these look like weekend builds that never got users. We can't yet tell "matching doesn't work" apart from "nobody showed up."

## How try my thing is different
- Testers don't have to be builders.
- A real chat after a match, with a pre-written first message.
- A cap on testers per product and 3 product right swipes per week, so each swipe counts.
- In-person connect by QR code (`/c/[code]`), so it can run at events.
- Distribution through the PostHog community and events, which none of the above had.

## Open questions
- Did producTinder users follow through after a match? Why was the deployment switched off: cost, no users, or Product Hunt pushback on vote trading? (Ask Furkan.)
- What does our own funnel look like? swipe right → request accepted → first message → reply.
- What gets a non-builder to test? Perks, credit, early access, being part of a community?

## Still to do
- Maybe talk to Viktor Molnar (PeerPlay). His post ends by asking people what worked for them, so he'd likely reply.
- Check on 2027-01-07 whether `swipy.space` was renewed.
- Our own funnel (swipe right → accepted → first message → reply) once there's enough data.
