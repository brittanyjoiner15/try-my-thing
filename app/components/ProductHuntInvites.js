"use client";

// "Invite people from Product Hunt", inside the Product Hunt row on /profile. Product Hunt's API hides
// followers and voters and can't send messages, so this hands people copy-ready text with their connect
// link (?ref=producthunt, counted as signup_ref on user_signed_up) to post themselves, plus their co-makers
// (the only other people the API shows) with an invite to send each one.
// TODO: let a co-maker who joins co-own the imported product. Needs product owners beyond owner_id.
import { useState } from "react";
import posthog from "posthog-js";

export default function ProductHuntInvites({ producthunt, inviteUrl }) {
  const [open, setOpen] = useState(false);
  const coMakers = coMakersOf(producthunt.launches);

  const posts = [
    {
      kind: "comment",
      label: "For your Product Hunt profile or a maker comment",
      text: `I'm on try my thing, where builders try each other's products and trade honest feedback. Want to try one of mine, or have me try yours? Connect with me: ${inviteUrl}`,
    },
    {
      kind: "x",
      label: "For X",
      text: `Builders: want someone to actually try your product? I'm swapping real feedback on try my thing. Connect with me: ${inviteUrl}`,
    },
  ];

  return (
    <div className="mt-2">
      <button
        type="button"
        className="text-sm font-semibold text-accent underline"
        aria-expanded={open}
        onClick={() => {
          if (!open) posthog.capture("producthunt_invites_opened", { co_makers: coMakers.length });
          setOpen(!open);
        }}
      >
        {open ? "Hide invites" : "Invite people from Product Hunt"}
      </button>

      {open && (
        <div className="mt-2 space-y-4">
          <div className="space-y-2">
            <p className="text-sm text-muted">
              Product Hunt doesn&apos;t let apps message your followers, so post your link where they&apos;ll see it.
            </p>
            {posts.map((p) => (
              <Copyable key={p.kind} kind={p.kind} label={p.label} text={p.text} />
            ))}
          </div>

          {coMakers.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-semibold">Your co-makers</p>
              {coMakers.map((m) => (
                <Copyable
                  key={m.username}
                  kind="co_maker"
                  label={
                    <>
                      <a href={`https://www.producthunt.com/@${m.username}`} target="_blank" rel="noreferrer" className="underline">
                        {m.name}
                      </a>{" "}
                      · {m.products.join(", ")}
                    </>
                  }
                  text={`Hey ${m.name.split(" ")[0]}! I'm putting ${m.products[0]} on try my thing so builders can try it and give feedback. Join me there: ${inviteUrl}`}
                  button="Copy invite"
                />
              ))}
              <p className="hint mt-0">Send it however you usually reach them. Their Product Hunt page opens from their name.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// One entry per co-maker, with the launches they share. Launches saved before co-makers were stored have no
// `makers`, so this is empty until they hit Refresh.
function coMakersOf(launches) {
  const byUsername = new Map();
  for (const l of launches) {
    for (const m of l.makers ?? []) {
      const entry = byUsername.get(m.username) ?? { ...m, products: [] };
      if (!entry.products.includes(l.name)) entry.products.push(l.name); // relaunches share a name
      byUsername.set(m.username, entry);
    }
  }
  return [...byUsername.values()];
}

function Copyable({ kind, label, text, button = "Copy" }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-xl border border-border p-3">
      <div className="flex items-baseline justify-between gap-2">
        <p className="min-w-0 text-xs text-muted wrap-anywhere">{label}</p>
        <button
          type="button"
          className="shrink-0 text-sm font-semibold text-accent underline"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
            } catch {
              return; // clipboard blocked: the text is still there to select by hand
            }
            setCopied(true);
            posthog.capture("producthunt_invite_copied", { kind });
          }}
        >
          {copied ? "Copied" : button}
        </button>
      </div>
      <p className="mt-1 text-sm wrap-anywhere select-all">{text}</p>
    </div>
  );
}
