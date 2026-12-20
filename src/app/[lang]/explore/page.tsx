import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { routeAlternates } from "@/lib/seo";
import { whatsappNumber } from "@/lib/site";
import { ExploreJourney } from "@/components/explore/ExploreJourney";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/explore">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return {
    title: dict.explore.meta.title,
    description: dict.explore.meta.description,
    alternates: routeAlternates(lang, "explore"),
  };
}

export default async function ExplorePage({ params }: PageProps<"/[lang]/explore">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const whatsappUrl = whatsappNumber ? `https://wa.me/${whatsappNumber}` : null;
  return <ExploreJourney lang={lang} dict={dict} whatsappUrl={whatsappUrl} />;
}
