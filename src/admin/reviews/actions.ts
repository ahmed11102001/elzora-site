"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { REVIEWS_TAG } from "@/content/db/public-reviews";
import { recordAudit } from "../audit";
import { requireSession } from "../auth/session";
import { adminSql } from "../db/sql";

const Input = z.object({ id: z.uuid(), status: z.enum(["approved", "rejected", "pending"]) });

export async function setReviewStatus(formData: FormData): Promise<void> {
  const { user } = await requireSession("trips.manage");
  const parsed = Input.safeParse({ id: formData.get("id"), status: formData.get("status") });
  if (!parsed.success) return;
  const { id, status } = parsed.data;
  await adminSql()`UPDATE site_reviews SET status = ${status} WHERE id = ${id}`;
  recordAudit({ action: "review.status", userId: user.id, detail: { reviewId: id, to: status } });
  updateTag(REVIEWS_TAG);
}
