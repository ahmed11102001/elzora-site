import { z } from "zod";

export const ReviewSubmission = z.object({
  author: z.string().trim().min(2).max(60),
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  country: z.string().regex(/^[A-Z]{2}$/),
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().min(20).max(600),
  locale: z.enum(["en", "de", "es"]),
  consent: z.literal(true),
  /** Honeypot: people never see this field. */
  website: z.string().max(200).optional(),
  turnstileToken: z.string().max(4096).optional(),
});
