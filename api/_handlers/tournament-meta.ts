import "../_instrument.js";

import type { VercelRequest, VercelResponse } from "@vercel/node";

import { respondClientError } from "../_lib/errors.js";
import { assertSameOrigin } from "../_lib/origin.js";
import { withLogging } from "../_lib/withLogging.js";
import { decodeInvite, fetchTournamentMeta } from "../_lib/tournamentMeta.js";

const MAX_INVITE_LENGTH = 512;

const handler = async (req: VercelRequest, res: VercelResponse) => {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    assertSameOrigin(req);
  } catch (err) {
    if (respondClientError(res, err)) return;
    throw err;
  }

  const encoded = req.query.d;
  if (typeof encoded !== "string" || encoded.length === 0) {
    return res.status(400).json({ error: "Missing 'd' query parameter" });
  }
  if (encoded.length > MAX_INVITE_LENGTH) {
    return res.status(400).json({ error: "Invite too long" });
  }

  const invite = decodeInvite(encoded);
  if (!invite) {
    return res.status(400).json({ error: "Invalid invite" });
  }

  const result = await fetchTournamentMeta(invite.platform, invite.slug);
  if (result.status === "failed") {
    res.setHeader("Cache-Control", "no-store");
    return res.status(502).json({ error: "Tournament lookup failed" });
  }
  if (result.status === "not_found") {
    return res.status(404).json({ error: "Tournament not found" });
  }
  const meta = result.meta;

  // Tournament names rarely change. Cache aggressively at the CDN.
  res.setHeader(
    "Cache-Control",
    "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800",
  );
  return res.status(200).json(meta);
};

export default withLogging("tournament-meta", handler);
