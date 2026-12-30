import type { Metadata } from "next";
import { CarBrowser } from "@/components/CarBrowser";
import { PageHero } from "@/components/PageHero";
import { siteConfig } from "@/data/site";
import { pageMeta } from "@/lib/seo";
import { readFilters, readSort } from "@/lib/vehicle-filters";

export const metadata: Metadata = pageMeta({
  title: "Buy Pre-Owned Cars",
  description: `Buy pre-owned cars on ${siteConfig.name}. Filter second-hand cars by brand, budget, year, fuel type, transmission and location. The listings on this page are demonstration inventory, not vehicles for sale.`,
  path: "/buy-cars",
});

type BuyCarsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function BuyCarsPage({ searchParams }: BuyCarsPageProps) {
  const resolved = await searchParams;
  // Filters are read on the server so the first HTML response already contains the
  // matching vehicle cards and the filter panel (no loading fallback, no layout shift).
  const params = {
    get(key: string): string | null {
      const value = resolved[key];
      const first = Array.isArray(value) ? value[0] : value;
      return typeof first === "string" ? first : null;
    },
  };
  const initialFilters = readFilters(params);
  const initialSort = readSort(params);
  // Remount the client browser when the URL changes (for example, a search from the home page).
  const stateKey = JSON.stringify([initialFilters, initialSort]);

  return (
    <>
      <PageHero
        eyebrow="Buy Cars"
        title="Find a pre-owned car that fits your life."
        lead="Use the filters to shortlist cars by brand, budget, year, fuel, transmission and location. Every card shows the key facts upfront, so you can compare at your own pace."
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Buy Cars" }]}
        overlap
      />

      <section className="section section--tight buyers-section" aria-label="Pre-owned car listings">
        <div className="container">
          <CarBrowser key={stateKey} initialFilters={initialFilters} initialSort={initialSort} />
        </div>
      </section>
    </>
  );
}
