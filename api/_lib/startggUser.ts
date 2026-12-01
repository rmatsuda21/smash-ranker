import { createHash } from "node:crypto";

const STARTGG_GQL = "https://api.start.gg/gql/alpha";
const TIMEOUT_MS = 2000;
// How long an answer is kept, and how many: a token is asked about once per
// instance in that time, not once per request.
const TTL_MS = 10 * 60 * 1000;
const MAX_ENTRIES = 500;

type Entry = { discriminator: string | null; expiresAt: number };

// Keyed by a hash of the token, so the tokens themselves are not held.
const known = new Map<string, Entry>();

const keyOf = (token: string) =>
  createHash("sha256").update(token).digest("hex");

// A start.gg access token, as an `Authorization: Bearer` header carries it.
export const bearerToken = (header: string | undefined): string | null => {
  const match = header?.match(/^Bearer\s+([A-Za-z0-9._~+/=-]{8,512})$/);
  return match ? match[1] : null;
};

// Whose token this is, asked of start.gg itself: the user's discriminator
// (the code in their profile address, start.gg/user/<discriminator>, and
// beside their name on that page), or null when the token is not a valid
// one. It is what the flags identify someone by, since anyone can read it
// off a profile, unlike the numeric user id. Never take it from the
// browser's word: anyone could name someone else's.
//
// Throws when start.gg cannot be reached, so the caller can tell "nobody"
// from "could not find out".
export const fetchStartggDiscriminator = async (
  token: string,
): Promise<string | null> => {
  const key = keyOf(token);
  const cached = known.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.discriminator;

  const response = await fetch(STARTGG_GQL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ query: "query FlagsUser { currentUser { slug } }" }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  let discriminator: string | null = null;
  if (response.ok) {
    const body = (await response.json()) as {
      data?: { currentUser?: { slug?: string | null } | null };
    };
    // The slug is "user/<discriminator>".
    const match = body.data?.currentUser?.slug?.match(/^user\/([a-z0-9]+)$/i);
    discriminator = match ? match[1].toLowerCase() : null;
  } else if (response.status !== 400 && response.status !== 401) {
    // start.gg answers 400 to a token it does not accept; anything else is
    // start.gg having trouble, which says nothing about the token.
    throw new Error(`start.gg answered ${response.status}`);
  }

  if (known.size >= MAX_ENTRIES) {
    const oldest = known.keys().next().value;
    if (oldest !== undefined) known.delete(oldest);
  }
  known.set(key, { discriminator, expiresAt: Date.now() + TTL_MS });
  return discriminator;
};
