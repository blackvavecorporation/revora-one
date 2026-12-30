import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand } from "@/components/CtaBand";
import { ServiceGlyph } from "@/components/Icons";
import { PageHero } from "@/components/PageHero";
import { activeServices, serviceSteps, siteConfig } from "@/data/site";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Automotive Services",
  description: `Explore ${siteConfig.name} services for pre-owned cars: buying assistance, car selling support, valuation enquiries, test drive coordination, automotive consultation and dealer enquiries.`,
  path: "/services",
});

export default function ServicesPage() {
  return (
    <>
      <PageHero
        eyebrow="Services"
        title={
          <>
            Practical support for every <span className="nowrap">pre-owned</span> car journey.
          </>
        }
        lead={`From your first search to the final paperwork, ${siteConfig.name} offers clear, practical help. Every service starts with a conversation and a written scope before any work begins.`}
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Services" }]}
      />

      <section className="section" aria-labelledby="services-list-title">
        <div className="container">
          <div className="section-head">
            <div className="section-head__text">
              <p className="eyebrow">What We Help With</p>
              <h2 id="services-list-title">Services built around your decision</h2>
              <p>
                These are the services {siteConfig.name} currently offers. Any charges are explained in writing before
                work starts, and the final decision always stays with you.
              </p>
            </div>
          </div>

          <div className="service-list">
            {activeServices.map((service) => (
              <article className="service-card" id={service.slug} key={service.slug}>
                <div className="service-card__icon">
                  <ServiceGlyph name={service.icon} />
                </div>
                <div>
                  <h2>{service.title}</h2>
                  <p className="service-card__desc">{service.description}</p>
                  <ul className="service-card__bullets">
                    {service.covers.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="service-card__cta">
                  <Link
                    href="/contact?category=automotive-services"
                    className="btn btn--primary btn--sm"
                    aria-label={`Enquire about ${service.title}`}
                  >
                    Enquire Now
                  </Link>
                  <small>No obligation</small>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--alt" aria-labelledby="service-steps-title">
        <div className="container">
          <div className="section-head">
            <div className="section-head__text">
              <p className="eyebrow">How a Service Enquiry Works</p>
              <h2 id="service-steps-title">Three steps to get started</h2>
            </div>
          </div>

          <div className="process__grid">
            {serviceSteps.map((step, index) => (
              <div className="step" key={step.title}>
                <span className="step__num">{String(index + 1).padStart(2, "0")}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CtaBand
        title="Not sure which service fits?"
        text="Tell us what you need. We will point you to the right support, or tell you honestly if it is outside our scope."
        primary={{ href: "/contact", label: "Contact Us" }}
        secondary={{ href: "/sell-your-car", label: "Sell Your Car" }}
      />
    </>
  );
}
