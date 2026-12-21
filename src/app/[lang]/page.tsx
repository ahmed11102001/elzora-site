import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFaqs, getReviews, getTripStyles, getTrips } from "@/content";
import { localize } from "@/content/schema";
import { getDestinationViews, getPublicTrips } from "@/content/public";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { localizedAlternates } from "@/lib/seo";
import { whatsappNumber } from "@/lib/site";
import { FAQSection } from "@/components/home/FAQSection";
import { FeaturedTrips } from "@/components/home/FeaturedTrips";
import { FinalCTA } from "@/components/home/FinalCTA";
import { Hero } from "@/components/home/Hero";
import { HowItWorks } from "@/components/home/HowItWorks";
import { ReviewsSection } from "@/components/home/ReviewsSection";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return { alternates: localizedAlternates(lang) };
}

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  // Content is read once here and handed to the sections. Each section hides itself when it has
  // nothing publishable, so the page stays intact with empty or unpublished content.
  const [trips, places, siteTrips, faqs, reviews, styles] = await Promise.all([
    getPublicTrips(lang),
    getDestinationViews(lang),
    getTrips(),
    getFaqs(),
    getReviews(),
    getTripStyles(),
  ]);
  // Styles that at least one visible trip has: each one is a shortcut into the filtered trips page.
  const styleLinks = styles.flatMap((style) =>
    style.title[lang] && trips.some((trip) => trip.styleIds.includes(style.id))
      ? [{ id: style.id, name: localize(style.title, lang) }]
      : [],
  );
  const whatsappUrl = whatsappNumber ? `https://wa.me/${whatsappNumber}` : null;

  return (
    <>
      <Hero lang={lang} dict={dict} />
      <HowItWorks lang={lang} dict={dict} />
      <FeaturedTrips lang={lang} dict={dict} trips={trips} places={places} styles={styleLinks} />
      <ReviewsSection lang={lang} dict={dict} reviews={reviews} trips={siteTrips} />
      <FAQSection lang={lang} dict={dict} faqs={faqs} whatsappUrl={whatsappUrl} />
      <FinalCTA lang={lang} dict={dict} whatsappUrl={whatsappUrl} />
    </>
  );
}
