"use client";

import { createClient } from "@supabase/supabase-js";
import { useRef, useState } from "react";
import { UPLOAD_LIMITS, checkImageSize, checkUploadCandidate } from "@/lib/media/uploaded";
import { buttonClass } from "../ui/primitives";
import { CheckField, InputField } from "../ui/fields";
import type { PhotoOption } from "../trips/taxonomy";
import { finishUpload, prepareUpload } from "./actions";

// Upload one photo from the trip editor. The browser checks the file, asks the server for a one-time
// upload address, sends the original straight to Supabase Storage, then asks the server to make the sizes.
// This is not a <form> (it sits inside the trip form): Enter is blocked so it cannot save the trip.

export type SupabasePublic = { url: string; anonKey: string };

type Props = {
  /** Public Supabase settings, or null when the dashboard has none. */
  supabase: SupabasePublic | null;
  /** False when the server has no service key or database: the panel explains what is missing. */
  enabled: boolean;
  onUploaded: (photo: PhotoOption, updatedTrips: number) => void;
  /** Replacing: the id of the photo whose trips switch to the new file. */
  replaces?: string;
  /** Starting values for the texts (the photo being replaced). */
  initial?: { altEn: string; altDe: string; credit: string; source: string };
  title?: string;
  buttonLabel?: string;
};

/** Reads the pixel size in the browser, so a too-small image is refused before it is uploaded. */
function readSize(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      reject(new Error("This file is not an image the browser can read."));
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

const noEnter = (e: React.KeyboardEvent) => {
  if (e.key === "Enter") e.preventDefault();
};

export function PhotoUploader({
  supabase,
  enabled,
  onUploaded,
  replaces,
  initial,
  title = "Upload a new photo",
  buttonLabel = "Upload photo",
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [altEn, setAltEn] = useState(initial?.altEn ?? "");
  const [altDe, setAltDe] = useState(initial?.altDe ?? "");
  const [credit, setCredit] = useState(initial?.credit ?? "");
  const [source, setSource] = useState(initial?.source ?? "");
  const [rights, setRights] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  if (!enabled || !supabase) {
    return (
      <p className="rounded-lg border border-ink/15 bg-ink/[0.03] p-3 text-sm text-ink/70">
        Photo upload is not set up yet. Add <code>SUPABASE_SERVICE_ROLE_KEY</code> and the database
        connection to the dashboard, then run <code>npm run media:setup</code>. Until then you can
        choose from the library below.
      </p>
    );
  }

  const reset = () => {
    setFile(null);
    setAltEn(initial?.altEn ?? "");
    setAltDe(initial?.altDe ?? "");
    setCredit(initial?.credit ?? "");
    setSource(initial?.source ?? "");
    setRights(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  async function upload() {
    setError("");
    setDone("");
    if (!file || !supabase) return setError("Choose a photo first.");
    const early = checkUploadCandidate(file);
    if (early) return setError(early);
    if (!altEn.trim() || !altDe.trim())
      return setError("Write the alt text in English and German.");
    if (!credit.trim()) return setError("Write who took the photo or where it comes from.");
    if (!rights) return setError("Confirm that you may use this photo on the website.");

    setBusy(true);
    try {
      const size = await readSize(file);
      const tooSmall = checkImageSize(size.width, size.height);
      if (tooSmall) throw new Error(tooSmall);

      const prepared = await prepareUpload({ type: file.type, size: file.size });
      if (!prepared.ok) throw new Error(prepared.error);

      const client = createClient(supabase.url, supabase.anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { error: sendError } = await client.storage
        .from(prepared.bucket)
        .uploadToSignedUrl(prepared.path, prepared.token, file, { contentType: file.type });
      if (sendError) throw new Error("The upload to storage failed. Try again.");

      const finished = await finishUpload({
        id: prepared.id,
        extension: prepared.extension,
        originalName: file.name,
        mimeType: file.type,
        altEn,
        altDe,
        credit,
        source,
        rights,
        ...(replaces ? { replaces } : {}),
      });
      if (!finished.ok) throw new Error(finished.error);

      onUploaded(finished.photo, finished.updatedTrips);
      setDone(
        replaces
          ? `Photo uploaded. ${finished.updatedTrips} trip${finished.updatedTrips === 1 ? "" : "s"} now show the new photo.`
          : "Photo uploaded and added to the library. Choose it below.",
      );
      reset();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The upload failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <fieldset
      className="grid gap-4 rounded-xl border border-ink/15 p-4"
      onKeyDown={noEnter}
      disabled={busy}
    >
      <legend className="px-2 text-sm font-semibold">{title}</legend>
      <div className="grid gap-1">
        <label htmlFor="photo-file" className="text-sm font-semibold text-ink">
          Photo file
        </label>
        <input
          ref={fileRef}
          id="photo-file"
          type="file"
          accept={UPLOAD_LIMITS.mimeTypes.join(",")}
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="text-sm"
        />
        <p className="text-xs text-ink/60">
          JPEG, PNG, WebP or AVIF, at least {UPLOAD_LIMITS.minWidth} px wide, up to{" "}
          {UPLOAD_LIMITS.maxBytes / 1024 / 1024} MB. Sizes are made automatically.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <InputField
          id="photo-alt-en"
          label="Alt text (English)"
          hint="Describe what is in the photo."
          value={altEn}
          maxLength={300}
          onChange={(e) => setAltEn(e.target.value)}
        />
        <InputField
          id="photo-alt-de"
          label="Alt text (German)"
          value={altDe}
          maxLength={300}
          onChange={(e) => setAltDe(e.target.value)}
        />
        <InputField
          id="photo-credit"
          label="Credit"
          hint="Photographer or owner."
          value={credit}
          maxLength={200}
          onChange={(e) => setCredit(e.target.value)}
        />
        <InputField
          id="photo-source"
          label="Source (optional)"
          hint="Where it comes from, for your own records."
          value={source}
          maxLength={300}
          onChange={(e) => setSource(e.target.value)}
        />
      </div>
      <CheckField
        id="photo-rights"
        label="I own this photo or have the licence to use it on the website"
        checked={rights}
        onChange={(e) => setRights(e.target.checked)}
      />
      {error && (
        <p role="alert" className="text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
      {done && (
        <p role="status" className="text-sm font-semibold text-green-800">
          {done}
        </p>
      )}
      <div>
        <button type="button" className={buttonClass("primary")} onClick={upload}>
          {busy ? "Uploading…" : buttonLabel}
        </button>
      </div>
    </fieldset>
  );
}
