import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import postgres, { type Sql } from "postgres";
import { clientIp, isSameOrigin, noStore, rateLimitKey } from "@/lib/leads/server";
import { postgresStorage } from "@/lib/leads/storage";
import { verifyTurnstile } from "@/lib/leads/turnstile";
import { ReviewSubmission } from "@/lib/reviews/schema";

// POST /api/reviews: saves a traveler review as "pending". It uses the same limited database role as the
// trip planner, which may add reviews but not read them.

const globalForSql = globalThis as unknown as { __elzoraReviewSql?: Sql };

function getSql(): Sql {
  const url = process.env.DATABASE_URL_LEADS || process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  globalForSql.__elzoraReviewSql ??= postgres(url, { max: 1, idle_timeout: 20, prepare: false });
  return globalForSql.__elzoraReviewSql;
}

const reply = (ok: boolean, status: number) =>
  NextResponse.json({ ok }, { status, headers: noStore });

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return reply(false, 403);
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))
    return reply(false, 415);

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > 8 * 1024) return reply(false, 413);
    body = JSON.parse(text);
  } catch {
    return reply(false, 400);
  }

  try {
    const ip = clientIp(request.headers);
    const limit = await postgresStorage.hit(rateLimitKey("reviews", ip), 5, 3600);
    if (!limit.allowed) return reply(false, 429);

    const parsed = ReviewSubmission.safeParse(body);
    if (!parsed.success) return reply(false, 400);
    const r = parsed.data;
    if (r.website) return reply(true, 200);

    const human = await verifyTurnstile(r.turnstileToken, ip);
    if (human === "failed") return reply(false, 403);
    if (human === "unavailable") return reply(false, 503);

    const hash = createHash("sha256").update(`${r.email}|${r.body}`).digest("hex");
    await getSql()`
      INSERT INTO site_reviews (author, email, country, rating, body, locale, dedupe_hash)
      VALUES (${r.author}, ${r.email}, ${r.country}, ${r.rating}, ${r.body}, ${r.locale}, ${hash})`;
    return reply(true, 201);
  } catch (error) {
    // The same review sent twice is already saved.
    if ((error as { code?: string }).code === "23505") return reply(true, 200);
    console.error("[reviews] save failed", error instanceof Error ? error.message : error);
    return reply(false, 503);
  }
}
