import "server-only";
import { cookies } from "next/headers";
import { ADMIN_LANG_COOKIE, parseLang, type AdminLang } from "./lang";
import { makeT, type T } from "./translate";

export async function getAdminLang(): Promise<AdminLang> {
  return parseLang((await cookies()).get(ADMIN_LANG_COOKIE)?.value);
}

export async function getT(): Promise<T> {
  return makeT(await getAdminLang());
}
