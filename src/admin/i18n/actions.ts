"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { ADMIN_LANG_COOKIE, parseLang } from "./lang";

// Only a language code is stored, so this needs no sign-in: it changes nothing but how the page is worded.
export async function setAdminLang(value: string) {
  (await cookies()).set(ADMIN_LANG_COOKIE, parseLang(value), {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
  });
  revalidatePath("/", "layout");
}
