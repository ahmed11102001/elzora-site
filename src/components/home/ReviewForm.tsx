"use client";

import { useState } from "react";
import { TurnstileWidget } from "@/components/planner/TurnstileWidget";
import { Modal } from "@/components/ui/Modal";
import { Star } from "@/components/ui/icons";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/utils";

type Props = {
  lang: Locale;
  t: Dictionary["home"]["reviews"]["form"];
  starsLabel: string;
  closeLabel: string;
  siteKey?: string;
};

const COUNTRIES = [
  "DE",
  "AT",
  "CH",
  "GB",
  "NL",
  "BE",
  "FR",
  "IT",
  "ES",
  "PL",
  "SE",
  "DK",
  "NO",
  "IE",
  "US",
];
const field = "mt-1 w-full rounded-lg border border-fg/30 bg-card px-3 py-2 text-base";

export function ReviewForm({ lang, t, starsLabel, closeLabel, siteKey }: Props) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error" | "rating">("idle");
  const [token, setToken] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  const regions = new Intl.DisplayNames([lang], { type: "region" });

  async function submit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rating) return setState("rating");
    const data = new FormData(event.currentTarget);
    setState("sending");
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author: data.get("author"),
          email: data.get("email"),
          country: data.get("country"),
          body: data.get("body"),
          website: data.get("website"),
          consent: data.get("consent") === "on",
          rating,
          locale: lang,
          turnstileToken: token ?? undefined,
        }),
      });
      setState(response.ok ? "sent" : "error");
    } catch {
      setState("error");
    }
    setNonce((n) => n + 1);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setState("idle");
          setOpen(true);
        }}
        className="rounded-full bg-accent px-6 py-3 font-semibold text-on-accent hover:bg-accent-strong"
      >
        {t.open}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={t.title} closeLabel={closeLabel}>
        {state === "sent" ? (
          <p role="status">{t.thanks}</p>
        ) : (
          <form onSubmit={submit} className="space-y-4 text-sm">
            <fieldset>
              <legend className="font-semibold">{t.rating}</legend>
              <div className="mt-1 flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <label key={n} className="cursor-pointer rounded p-1 has-focus-visible:outline-2">
                    <input
                      type="radio"
                      name="rating"
                      className="sr-only"
                      checked={rating === n}
                      onChange={() => setRating(n)}
                    />
                    <span className="sr-only">{starsLabel.replace("{rating}", String(n))}</span>
                    <Star
                      className={cn(
                        "size-8",
                        n <= rating ? "fill-accent text-accent" : "text-fg/30",
                      )}
                    />
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="block">
              {t.name}
              <input
                name="author"
                required
                minLength={2}
                maxLength={60}
                autoComplete="name"
                className={field}
              />
            </label>
            <label className="block">
              {t.email}
              <input
                name="email"
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                className={field}
              />
            </label>
            <label className="block">
              {t.country}
              <select
                name="country"
                defaultValue={lang === "de" ? "DE" : lang === "es" ? "ES" : "GB"}
                className={field}
              >
                {COUNTRIES.map((code) => (
                  <option key={code} value={code}>
                    {regions.of(code)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              {t.body}
              <textarea
                name="body"
                required
                minLength={20}
                maxLength={600}
                rows={4}
                className={field}
              />
            </label>
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
            <label className="flex gap-2">
              <input type="checkbox" name="consent" required />
              <span>{t.consent}</span>
            </label>
            {open && siteKey && (
              <TurnstileWidget
                siteKey={siteKey}
                locale={lang}
                resetNonce={nonce}
                onToken={setToken}
                label={t.check}
                loadingLabel={t.check}
              />
            )}
            {(state === "error" || state === "rating") && (
              <p role="alert" className="font-semibold text-accent">
                {state === "rating" ? t.chooseRating : t.error}
              </p>
            )}
            <button
              type="submit"
              disabled={state === "sending"}
              className="rounded-full bg-accent px-6 py-3 text-base font-semibold text-on-accent disabled:opacity-60"
            >
              {t.send}
            </button>
          </form>
        )}
      </Modal>
    </>
  );
}
