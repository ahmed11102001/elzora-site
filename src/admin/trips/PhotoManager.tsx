"use client";

import { createClient } from "@supabase/supabase-js";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { UPLOAD_LIMITS, checkImageSize, checkUploadCandidate } from "@/lib/media/uploaded";
import { buttonClass } from "../ui/primitives";
import { InputField } from "../ui/fields";
import { finishUpload, prepareUpload } from "../media/actions";
import { readSize, type SupabasePublic } from "../media/PhotoUploader";
import { LIMITS } from "./constants";
import { moveItem } from "./editor-helpers";
import type { MediaRef } from "./model";
import { photoThumb, type PhotoOption } from "./taxonomy";

// The photos of one trip, in one place (replaces the Media page for everyday work): drop or choose several
// files at once, drag to reorder (the first photo is the main image), pick from earlier uploads. Alt texts
// start from the trip title; "Details" changes them. This is not a <form>: it sits next to the trip form.

type Props = {
  library: PhotoOption[];
  onLibraryAdd: (photo: PhotoOption) => void;
  list: MediaRef[];
  onChange: (next: MediaRef[]) => void;
  /** Trip titles, used as the starting alt text of new photos. */
  titles: { en: string; de: string };
  upload: { supabase: SupabasePublic | null; enabled: boolean };
};

const MAX = LIMITS.gallery + 1;
const noEnter = (e: React.KeyboardEvent) => {
  if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") e.preventDefault();
};

export function PhotoManager({ library, onLibraryAdd, list, onChange, titles, upload }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const listRef = useRef(list);
  useEffect(() => {
    listRef.current = list;
  }, [list]);
  const [rights, setRights] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [messages, setMessages] = useState<string[]>([]);
  const [showLibrary, setShowLibrary] = useState(false);
  const [openAlt, setOpenAlt] = useState<number | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState(false);

  const commit = (next: MediaRef[]) => {
    listRef.current = next;
    onChange(next);
  };
  const refOf = (photo: PhotoOption): MediaRef => ({
    photoId: photo.id as MediaRef["photoId"],
    alt: photo.alt ?? { en: "", de: "" },
  });
  const canUpload = upload.enabled && upload.supabase !== null;

  async function uploadFiles(files: File[]) {
    if (!upload.supabase || files.length === 0) return;
    const supabase = upload.supabase;
    setMessages([]);
    const notes: string[] = [];
    for (const file of files) {
      if (listRef.current.length >= MAX) {
        notes.push(`A trip holds up to ${MAX} photos. The rest were skipped.`);
        break;
      }
      setBusy(file.name);
      try {
        const early = checkUploadCandidate(file);
        if (early) throw new Error(early);
        const size = await readSize(file);
        const small = checkImageSize(size.width, size.height);
        if (small) throw new Error(small);
        const prepared = await prepareUpload({ type: file.type, size: file.size });
        if (!prepared.ok) throw new Error(prepared.error);
        const client = createClient(supabase.url, supabase.anonKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { error } = await client.storage
          .from(prepared.bucket)
          .uploadToSignedUrl(prepared.path, prepared.token, file, { contentType: file.type });
        if (error) throw new Error("The upload to storage failed. Try again.");
        const alt = titles.en.trim() || "Trip photo";
        const finished = await finishUpload({
          id: prepared.id,
          extension: prepared.extension,
          originalName: file.name,
          mimeType: file.type,
          altEn: alt,
          altDe: titles.de.trim() || alt,
          credit: "",
          source: "",
          licenseConfirmed: true,
        });
        if (!finished.ok) throw new Error(finished.error);
        onLibraryAdd(finished.photo);
        commit([...listRef.current, refOf(finished.photo)]);
      } catch (e) {
        notes.push(`${file.name}: ${e instanceof Error ? e.message : "the upload failed."}`);
      }
    }
    setBusy(null);
    setMessages(notes);
    if (fileRef.current) fileRef.current.value = "";
  }

  const addFromLibrary = (photo: PhotoOption) => {
    if (list.length >= MAX) return;
    commit([...list, refOf(photo)]);
  };
  const patchAlt = (index: number, locale: "en" | "de", value: string) =>
    commit(list.map((p, i) => (i === index ? { ...p, alt: { ...p.alt, [locale]: value } } : p)));
  const used = new Set(list.map((p) => p.photoId));
  const available = library.filter((p) => !used.has(p.id as MediaRef["photoId"]));

  return (
    <div className="grid gap-4" onKeyDown={noEnter}>
      {canUpload ? (
        <div
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes("Files")) {
              e.preventDefault();
              setOver(true);
            }
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            if (!e.dataTransfer.files.length) return;
            e.preventDefault();
            setOver(false);
            if (rights) void uploadFiles([...e.dataTransfer.files]);
            else setMessages(["Tick “I have the right to use these photos” first."]);
          }}
          className={cn(
            "grid gap-3 rounded-2xl border-2 border-dashed p-5 text-center transition-colors",
            over ? "border-gold bg-gold/10" : "border-ink/20 bg-ink/[0.02]",
          )}
        >
          <p className="font-semibold">Drop photos here, or choose several at once</p>
          <p className="text-xs text-ink/60">
            JPEG, PNG, WebP or AVIF, at least {UPLOAD_LIMITS.minWidth} px wide, up to{" "}
            {UPLOAD_LIMITS.maxBytes / 1024 / 1024} MB each. Sizes are made automatically.
          </p>
          <label className="mx-auto flex items-center gap-2 text-sm">
            <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} />
            I have the right to use these photos
          </label>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <input
              ref={fileRef}
              id="trip-photo-files"
              type="file"
              multiple
              accept={UPLOAD_LIMITS.mimeTypes.join(",")}
              className="sr-only"
              disabled={!rights || busy !== null}
              onChange={(e) => void uploadFiles([...(e.target.files ?? [])])}
            />
            <label
              htmlFor="trip-photo-files"
              className={cn(
                buttonClass("primary"),
                (!rights || busy !== null) && "pointer-events-none opacity-50",
              )}
            >
              {busy ? `Uploading ${busy}…` : "Choose photos"}
            </label>
            <button
              type="button"
              className={buttonClass("ghost")}
              onClick={() => setShowLibrary((v) => !v)}
              aria-expanded={showLibrary}
            >
              From earlier photos ({available.length})
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-2 rounded-xl border border-ink/15 bg-ink/[0.03] p-4 text-sm text-ink/70">
          <p>
            Uploading is not set up yet (it needs <code>SUPABASE_SERVICE_ROLE_KEY</code> and the
            database connection). You can still choose from the photos below.
          </p>
          <div>
            <button
              type="button"
              className={buttonClass("ghost")}
              onClick={() => setShowLibrary((v) => !v)}
              aria-expanded={showLibrary}
            >
              Choose from the library ({available.length})
            </button>
          </div>
        </div>
      )}

      {messages.length > 0 && (
        <ul role="alert" className="grid gap-1 text-sm font-semibold text-red-700">
          {messages.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}

      {showLibrary && (
        <div className="grid gap-3 rounded-xl border border-ink/15 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">Click a photo to add it to this trip</p>
            <Link href="/media" target="_blank" className="text-xs font-semibold underline">
              Manage the library (crop, replace, delete) ↗
            </Link>
          </div>
          {available.length === 0 ? (
            <p className="text-sm text-ink/60">
              Every photo in the library is already on this trip.
            </p>
          ) : (
            <ul className="grid max-h-80 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4 lg:grid-cols-6">
              {available.map((photo) => (
                <li key={photo.id}>
                  <button
                    type="button"
                    onClick={() => addFromLibrary(photo)}
                    disabled={list.length >= MAX}
                    title={photo.credit}
                    className="group relative block aspect-[4/3] w-full overflow-hidden rounded-lg bg-ink/10 focus-visible:ring-2 focus-visible:ring-gold/70 disabled:opacity-40"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
                    <img
                      src={photoThumb(photo.id)}
                      alt={photo.id}
                      loading="lazy"
                      className="size-full object-cover transition-transform group-hover:scale-105"
                    />
                    {!photo.licensed && (
                      <span className="absolute start-1 top-1 rounded bg-amber-100 px-1.5 text-[0.6rem] font-semibold text-amber-900">
                        licence?
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {list.length === 0 ? (
        <p className="text-sm text-ink/60">
          No photos yet. The first one you add becomes the main image.
        </p>
      ) : (
        <>
          <p className="text-xs text-ink/60">
            Drag to reorder. The first photo is the main image shown on the trip card.
          </p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {list.map((photo, index) => (
              <li
                key={photo.photoId}
                draggable
                onDragStart={(e) => {
                  setDrag(index);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", photo.photoId);
                }}
                onDragOver={(e) => {
                  if (drag !== null) e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (drag !== null) commit(moveItem(list, drag, index));
                  setDrag(null);
                }}
                onDragEnd={() => setDrag(null)}
                className={cn(
                  "grid gap-2 rounded-xl border border-ink/10 bg-white p-2",
                  drag === index && "opacity-40",
                  index === 0 && "ring-2 ring-gold",
                )}
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-ink/10">
                  {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
                  <img
                    src={photoThumb(photo.photoId)}
                    alt={photo.alt.en}
                    draggable={false}
                    className="size-full object-cover"
                  />
                  {index === 0 && (
                    <span className="absolute start-1.5 top-1.5 rounded bg-gold px-2 py-0.5 text-xs font-bold text-ink">
                      Main
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    className={cn(buttonClass("ghost"), "min-h-9 px-2 text-xs")}
                    disabled={index === 0}
                    aria-label={`Move photo ${index + 1} earlier`}
                    onClick={() => commit(moveItem(list, index, index - 1))}
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    className={cn(buttonClass("ghost"), "min-h-9 px-2 text-xs")}
                    disabled={index === list.length - 1}
                    aria-label={`Move photo ${index + 1} later`}
                    onClick={() => commit(moveItem(list, index, index + 1))}
                  >
                    →
                  </button>
                  {index > 0 && (
                    <button
                      type="button"
                      className={cn(buttonClass("ghost"), "min-h-9 px-2 text-xs")}
                      onClick={() => commit(moveItem(list, index, 0))}
                    >
                      Make main
                    </button>
                  )}
                  <button
                    type="button"
                    className={cn(buttonClass("ghost"), "min-h-9 px-2 text-xs")}
                    aria-expanded={openAlt === index}
                    onClick={() => setOpenAlt(openAlt === index ? null : index)}
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    className={cn(buttonClass("ghost"), "min-h-9 px-2 text-xs text-red-700")}
                    aria-label={`Remove photo ${index + 1}`}
                    onClick={() => {
                      setOpenAlt(null);
                      commit(list.filter((_, i) => i !== index));
                    }}
                  >
                    Remove
                  </button>
                </div>
                {openAlt === index && (
                  <div className="grid gap-2">
                    <InputField
                      id={`photo-${index}-alt-en`}
                      label="Alt text (English)"
                      hint="Describes the photo. Empty = the trip title."
                      value={photo.alt.en}
                      maxLength={LIMITS.alt}
                      onChange={(e) => patchAlt(index, "en", e.target.value)}
                    />
                    <InputField
                      id={`photo-${index}-alt-de`}
                      label="Alt text (German)"
                      value={photo.alt.de}
                      maxLength={LIMITS.alt}
                      onChange={(e) => patchAlt(index, "de", e.target.value)}
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
