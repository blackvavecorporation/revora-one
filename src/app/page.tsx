import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CtaBand } from "@/components/CtaBand";
import { IconCheckCircle } from "@/components/Icons";
import { JsonLd } from "@/components/JsonLd";
import { ProcessTabs } from "@/components/ProcessTabs";
import { VehicleCard } from "@/components/VehicleCard";
import { VehicleSearchForm } from "@/components/VehicleSearchForm";
import { activeServices, reviewNote, serviceApproach, siteConfig, whyChoose } from "@/data/site";
import { featuredVehicles } from "@/data/vehicles";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: `${siteConfig.name} | Buy & Sell Pre-Owned Cars in India`,
  description: `Buy used cars or sell your car with ${siteConfig.name}, a pre-owned car marketplace in India. Compare second-hand cars with clear listings and simple enquiries. Drive your next chapter.`,
  path: "/",
  absoluteTitle: true,
});

export default function HomePage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: siteConfig.name,
          url: siteConfig.url,
          logo: `${siteConfig.url}/icon.svg`,
          slogan: siteConfig.tagline,
          description: siteConfig.shortDescription,
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: siteConfig.name,
          url: siteConfig.url,
          inLanguage: "en-IN",
        }}
      />

      {/* Hero */}
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero__media">
          <Image
            src="/images/hero.jpg"
            alt="White Audi A7 Sportback parked on a mountain road at dusk"
            fill
            priority
            sizes="100vw"
          />
        </div>
        <div className="hero__overlay" aria-hidden="true" />
        <div className="container hero__inner">
          <div className="hero__content">
            <p className="eyebrow">Pre-Owned Cars · Buy &amp; Sell</p>
            <h1 id="hero-title">
              Find Your Perfect <em>Pre-Owned Car.</em>
            </h1>
            <p className="hero__text">
              {siteConfig.name} brings pre-owned car buyers and sellers together on one clear marketplace. Browse
              detailed listings, compare at your own pace and talk to our team when you are ready.
            </p>
            <div className="hero__actions">
              <Link href="/buy-cars" className="btn btn--primary btn--lg">
                Explore Cars <span className="arrow" aria-hidden="true">→</span>
              </Link>
              <Link href="/sell-your-car" className="btn btn--light btn--lg">
                Sell Your Car
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Vehicle search */}
      <section className="hero__search" aria-label="Search pre-owned cars">
        <div className="container">
          <VehicleSearchForm />
        </div>
      </section>

      {/* Featured cars */}
      <section className="section" aria-labelledby="featured-title">
        <div className="container">
          <div className="section-head">
            <div className="section-head__text">
              <p className="eyebrow">Featured Cars</p>
              <h2 id="featured-title">A first look at the {siteConfig.name} marketplace</h2>
              <p>
                Sample listings that show how a {siteConfig.name} car card is presented: clear photos, key facts and a
                displayed price.
              </p>
            </div>
            <Link href="/buy-cars" className="text-link">
              View all cars <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="car-grid">
            {featuredVehicles.map((vehicle) => (
              <VehicleCard key={vehicle.slug} vehicle={vehicle} />
            ))}
          </div>

          <div className="featured-foot">
            <Link href="/buy-cars" className="btn btn--outline">
              Browse all demo listings
            </Link>
            <p>{siteConfig.demoNotice}</p>
          </div>
        </div>
      </section>

      {/* Why choose REVORA */}
      <section className="section section--alt" aria-labelledby="why-title">
        <div className="container why">
          <div className="why__intro">
            <p className="eyebrow">Why Choose {siteConfig.name}?</p>
            <h2 id="why-title">A calmer way to buy and sell pre-owned cars.</h2>
            <p>
              Buying or selling a used car should not feel like a test of patience. {siteConfig.name} is built around
              clear information, honest conversations and simple next steps.
            </p>
            <Link href="/about" className="text-link">
              More about {siteConfig.name} <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="why__list">
            {whyChoose.map((item, index) => (
              <div className="why-item" key={item.title}>
                <span className="why-item__num" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="section" aria-labelledby="process-title">
        <div className="container">
          <div className="section-head">
            <div className="section-head__text">
              <p className="eyebrow">How It Works</p>
              <h2 id="process-title">From first look to final handover.</h2>
              <p>Two simple journeys: one for buying a pre-owned car and one for selling yours. Choose the path that fits you.</p>
            </div>
          </div>
          <ProcessTabs />
        </div>
      </section>

      {/* Services */}
      <section className="section services-band" aria-labelledby="services-title">
        <div className="container">
          <div className="section-head">
            <div className="section-head__text">
              <p className="eyebrow">Our Services</p>
              <h2 id="services-title">Support at every step of the journey.</h2>
              <p>
                From your first search to the final paperwork, {siteConfig.name} offers practical help built around your
                decision.
              </p>
            </div>
            <Link href="/services" className="btn btn--light">
              View all services <span className="arrow" aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="services-grid">
            {activeServices.map((service, index) => (
              <Link key={service.slug} href={`/services#${service.slug}`} className="service-tile">
                <span className="service-tile__num">{String(index + 1).padStart(2, "0")}</span>
                <h3>{service.title}</h3>
                <p>{service.summary}</p>
                <span className="service-tile__link">
                  Learn more <span aria-hidden="true">→</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Customer trust */}
      <section className="section" aria-labelledby="trust-title">
        <div className="container trust">
          <div className="trust__intro">
            <p className="eyebrow">Customer Trust</p>
            <h2 id="trust-title">Reviews you can rely on — only when they are real.</h2>
            <p>
              Trust is built by what happens after you send an enquiry. Here is the service approach every{" "}
              {siteConfig.name} customer can expect.
            </p>
          </div>

          <div>
            <ul className="trust__list">
              {serviceApproach.map((item) => (
                <li className="trust-item" key={item.title}>
                  <IconCheckCircle className="trust-item__mark" />
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="review-note">
              <strong>{reviewNote.title}</strong>
              {reviewNote.text}
            </p>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
