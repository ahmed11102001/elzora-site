// Notices shown after a trip action. Actions redirect with a short code, never with free text, so a
// crafted link cannot put arbitrary words on the page.
export const NOTICES: Record<string, string> = {
  saved: "Saved.",
  created: "Saved as a draft. Nothing is public until you publish it.",
  duplicated: "Copy created. Give each language its own slug before submitting it.",
  review: "Submitted for review.",
  draft: "Moved back to draft.",
  archived: "Trip archived.",
  restored: "Trip restored.",
  deleted: "Trip deleted.",
  published: "Published. The public page is updated; no redeploy needed.",
  unpublished: "Unpublished and moved back to draft. It is no longer on the public site.",
};

export const ERRORS: Record<string, string> = {
  "not-ready":
    "Saved, but not published yet: something is still missing. The bar at the bottom lists it.",
  "no-permission": "Saved. Your role cannot publish, so ask an owner to publish it.",
  "not-found": "That trip no longer exists.",
  "no-translation": "That language has no translation yet.",
  "wrong-status": "That action is not available for the current status.",
  "has-published": "A language of this trip is published. Unpublish it first.",
  archived: "Restore the trip before publishing it.",
  "slug-conflict": "Another trip took that slug a moment ago. Change the slug and try again.",
  "no-slug": "Add a URL slug first: the preview needs a page address.",
  "preview-off":
    "Preview is not set up: set PREVIEW_SECRET (16+ characters) on the server and the public site.",
  failed: "Something went wrong. Please try again.",
};
