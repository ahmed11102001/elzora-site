"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  CROP_SHAPES,
  MAX_ZOOM,
  MIN_ZOOM,
  cropRect,
  maxZoomFor,
  type CropShapeId,
} from "@/lib/media/crop";
import { photoFileUrl } from "@/lib/media/uploaded";
import { CheckField, InputField } from "../ui/fields";
import { Card, buttonClass } from "../ui/primitives";
import { cropPhotoAction, deletePhoto, updatePhotoDetails } from "./actions";
import { PhotoUploader, type SupabasePublic } from "./PhotoUploader";
import type { LibraryPhoto } from "./library";

// The interactive parts of the media library (7.9). The pages themselves are server components: these panels
// call the server actions in ./actions and then refresh the page. None of them is a <form>.

type UploadSettings = { supabase: SupabasePublic | null; enabled: boolean };

const noEnter = (e: React.KeyboardEvent) => {
  if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") e.preventDefault();
};

function Message({ error, ok }: { error?: string; ok?: string }) {
  if (error)
    return (
      <p role="alert" className="text-sm font-semibold text-red-700">
        {error}
      </p>
    );
  if (ok)
    return (
      <p role="status" className="text-sm font-semibold text-green-800">
        {ok}
      </p>
    );
  return null;
}

/** Upload at the top of the library page. */
export function LibraryUploadPanel({ upload }: { upload: UploadSettings }) {
  const router = useRouter();
  return (
    <PhotoUploader
      supabase={upload.supabase}
      enabled={upload.enabled}
      onUploaded={() => router.refresh()}
    />
  );
}

/** Alt texts, credit and source. Saving refreshes every trip page that shows the photo. */
export function DetailsPanel({ photo }: { photo: LibraryPhoto }) {
  const router = useRouter();
  const [altEn, setAltEn] = useState(photo.alt.en);
  const [altDe, setAltDe] = useState(photo.alt.de);
  const [credit, setCredit] = useState(photo.credit);
  const [source, setSource] = useState(photo.source);
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<{ error?: string; ok?: string }>({});

  async function save() {
    setBusy(true);
    setState({});
    const result = await updatePhotoDetails({ id: photo.id, altEn, altDe, credit, source });
    setBusy(false);
    if (result.ok) {
      setState({ ok: result.message });
      router.refresh();
    } else setState({ error: result.error });
  }

  return (
    <Card className="grid gap-4" onKeyDown={noEnter}>
      <h2 className="font-display text-xl font-semibold text-ink">Details</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <InputField
          id="meta-alt-en"
          label="Alt text (English)"
          value={altEn}
          maxLength={300}
          onChange={(e) => setAltEn(e.target.value)}
        />
        <InputField
          id="meta-alt-de"
          label="Alt text (German)"
          value={altDe}
          maxLength={300}
          onChange={(e) => setAltDe(e.target.value)}
        />
        <InputField
          id="meta-credit"
          label="Credit"
          value={credit}
          maxLength={200}
          onChange={(e) => setCredit(e.target.value)}
        />
        <InputField
          id="meta-source"
          label="Source (optional)"
          value={source}
          maxLength={300}
          onChange={(e) => setSource(e.target.value)}
        />
      </div>
      <Message {...state} />
      <div>
        <button type="button" className={buttonClass("primary")} disabled={busy} onClick={save}>
          {busy ? "Saving…" : "Save details"}
        </button>
      </div>
    </Card>
  );
}

/** Upload a different file: every trip that shows this photo switches to it. */
export function ReplacePanel({ photo, upload }: { photo: LibraryPhoto; upload: UploadSettings }) {
  const router = useRouter();
  const [next, setNext] = useState<string | null>(null);
  return (
    <Card className="grid gap-3">
      <h2 className="font-display text-xl font-semibold text-ink">Replace the file</h2>
      <p className="text-sm text-ink/70">
        Upload a better version. Every trip that shows this photo switches to the new one at once.
        This photo stays in the library, unused, until you delete it.
      </p>
      <PhotoUploader
        supabase={upload.supabase}
        enabled={upload.enabled}
        replaces={photo.id}
        initial={{
          altEn: photo.alt.en,
          altDe: photo.alt.de,
          credit: photo.credit,
          source: photo.source,
        }}
        title="New file"
        buttonLabel="Upload and replace"
        onUploaded={(created) => setNext(created.id)}
      />
      {next && (
        <p className="text-sm">
          <Link
            href={`/media/${next}`}
            className="font-semibold text-ink underline"
            onClick={() => router.refresh()}
          >
            Open the new photo
          </Link>
        </p>
      )}
    </Card>
  );
}

/** Cut a part out of the photo. Shape, zoom and position sliders: no dragging needed. */
export function CropPanel({ photo }: { photo: LibraryPhoto }) {
  const router = useRouter();
  const [shape, setShape] = useState<CropShapeId>("16:9");
  const [zoom, setZoom] = useState(1);
  const [px, setPx] = useState(0.5);
  const [py, setPy] = useState(0.5);
  const [everywhere, setEverywhere] = useState(true);
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<{ error?: string; ok?: string }>({});
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [created, setCreated] = useState<string | null>(null);

  const fullW = natural?.w ?? photo.width ?? 1920;
  const fullH = natural?.h ?? photo.height ?? 1080;
  // The server cuts from the 1920 px wide size, so the limits are worked out on that size.
  const imageWidth = Math.min(fullW, 1920);
  const imageHeight = Math.round((imageWidth * fullH) / fullW);
  const ratio = CROP_SHAPES.find((s) => s.id === shape)?.ratio ?? null;
  const maxZoom = maxZoomFor({ imageWidth, imageHeight, ratio });
  const safeZoom = Math.min(zoom, maxZoom);
  const rect = cropRect({ imageWidth, imageHeight, ratio, zoom: safeZoom, px, py });
  const outW = Math.round(rect.width * imageWidth);
  const outH = Math.round(rect.height * imageHeight);
  const pct = (n: number) => `${(n * 100).toFixed(3)}%`;
  const src = photoFileUrl(photo.id, 1280, "webp") ?? "";

  async function save() {
    setBusy(true);
    setState({});
    const result = await cropPhotoAction({ id: photo.id, rect, useEverywhere: everywhere });
    setBusy(false);
    if (result.ok) {
      setCreated(result.newId);
      setState({
        ok: everywhere
          ? `Cut-out saved. ${result.updatedTrips} trip${result.updatedTrips === 1 ? "" : "s"} now show it.`
          : "Cut-out saved to the library.",
      });
      router.refresh();
    } else setState({ error: result.error });
  }

  return (
    <Card className="grid gap-4" onKeyDown={noEnter}>
      <h2 className="font-display text-xl font-semibold text-ink">Crop</h2>
      <p className="text-sm text-ink/70">
        Choose a shape, then zoom and move the frame. The result is saved as a new photo, so the
        original is never lost.
      </p>

      <div
        className="relative mx-auto w-full max-w-xl overflow-hidden rounded-lg bg-ink/10"
        style={{ aspectRatio: `${fullW} / ${fullH}` }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          className="h-full w-full object-cover"
          onLoad={(e) => {
            const img = e.currentTarget;
            if (img.naturalWidth && img.naturalHeight)
              setNatural({ w: img.naturalWidth, h: img.naturalHeight });
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute border-2 border-white"
          style={{
            left: pct(rect.left),
            top: pct(rect.top),
            width: pct(rect.width),
            height: pct(rect.height),
            boxShadow: "0 0 0 9999px rgba(0,0,0,0.5)",
          }}
        />
      </div>

      <fieldset className="grid gap-2">
        <legend className="text-sm font-semibold text-ink">Shape</legend>
        <div className="flex flex-wrap gap-2">
          {CROP_SHAPES.map((s) => (
            <label
              key={s.id}
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-ink/20 px-3 text-sm has-[:checked]:border-ink has-[:checked]:bg-ink/5"
            >
              <input
                type="radio"
                name="crop-shape"
                value={s.id}
                checked={shape === s.id}
                onChange={() => {
                  setShape(s.id);
                  setZoom(1);
                }}
              />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="grid gap-1 text-sm font-semibold text-ink">
          Zoom ({safeZoom.toFixed(2)}×)
          <input
            type="range"
            min={MIN_ZOOM}
            max={Math.max(MIN_ZOOM, Math.min(maxZoom, MAX_ZOOM))}
            step={0.05}
            value={safeZoom}
            disabled={maxZoom <= MIN_ZOOM}
            onChange={(e) => setZoom(Number(e.target.value))}
          />
        </label>
        <label className="grid gap-1 text-sm font-semibold text-ink">
          Left / right
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={px}
            onChange={(e) => setPx(Number(e.target.value))}
          />
        </label>
        <label className="grid gap-1 text-sm font-semibold text-ink">
          Up / down
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={py}
            onChange={(e) => setPy(Number(e.target.value))}
          />
        </label>
      </div>
      <p className="text-xs text-ink/60">
        The cut-out will be about {outW} × {outH} px (it must stay at least 640 px wide).
      </p>

      <CheckField
        id="crop-everywhere"
        label={`Use the cut-out in all trips that show this photo (${photo.usedIn.length})`}
        checked={everywhere}
        onChange={(e) => setEverywhere(e.target.checked)}
      />
      <Message {...state} />
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" className={buttonClass("primary")} disabled={busy} onClick={save}>
          {busy ? "Cropping…" : "Save cut-out"}
        </button>
        {created && (
          <Link href={`/media/${created}`} className="text-sm font-semibold text-ink underline">
            Open the cut-out
          </Link>
        )}
      </div>
    </Card>
  );
}

/** Delete: only possible while no trip shows the photo. */
export function DeletePanel({ photo }: { photo: LibraryPhoto }) {
  const router = useRouter();
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inUse = photo.usedIn.length > 0;

  async function remove() {
    setBusy(true);
    setError("");
    const result = await deletePhoto(photo.id);
    setBusy(false);
    if (result.ok) router.push("/media");
    else setError(result.error);
  }

  return (
    <Card className="grid gap-3 border-red-200">
      <h2 className="font-display text-xl font-semibold text-red-800">Delete</h2>
      {inUse ? (
        <p className="text-sm text-ink/70">
          This photo is still shown by {photo.usedIn.length} trip
          {photo.usedIn.length === 1 ? "" : "s"}. Replace it in{" "}
          {photo.usedIn.length === 1 ? "that trip" : "those trips"} first (or use “Replace the file”
          above), then you can delete it.
        </p>
      ) : (
        <>
          <p className="text-sm text-ink/70">
            No trip uses this photo. Deleting removes it and all its files for good.
          </p>
          <CheckField
            id="delete-sure"
            label="I understand this cannot be undone"
            checked={sure}
            onChange={(e) => setSure(e.target.checked)}
          />
          <Message error={error} />
          <div>
            <button
              type="button"
              className={buttonClass("danger")}
              disabled={!sure || busy}
              onClick={remove}
            >
              {busy ? "Deleting…" : "Delete photo"}
            </button>
          </div>
        </>
      )}
    </Card>
  );
}
