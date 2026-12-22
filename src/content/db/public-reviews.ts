import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getContentSql } from "@/lib/db";
import { Review } from "../schema";

export const REVIEWS_TAG = "reviews";

/** Approved reviews, newest first. An empty list when there is no database or no table yet. */
export async function getApprovedReviews(): Promise<Review[]> {
  "use cache";
  cacheTag(REVIEWS_TAG);
  cacheLife("minutes");

  if (!process.env.DATABASE_URL_PUBLIC && !process.env.DATABASE_URL) return [];
  try {
    const rows = await getContentSql()`
      SELECT id, author, country, rating, body, created_at FROM site_reviews
      WHERE status = 'approved' ORDER BY created_at DESC LIMIT 12`;
    return rows.flatMap((row) => {
      const parsed = Review.safeParse({
        id: row.id,
        author: row.author,
        country: row.country,
        rating: Number(row.rating),
        text: { en: row.body, de: row.body }, // shown in the language it was written in
        date: new Date(row.created_at).toISOString().slice(0, 10),
        verified: true, // the owner approves real travelers only
        status: "published",
      });
      return parsed.success ? [parsed.data] : [];
    });
  } catch (error) {
    console.error("[reviews] read failed", error instanceof Error ? error.message : error);
    return [];
  }
}
