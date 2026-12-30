import type { Metadata } from "next";
import type { ReactNode } from "react";
import { IconClock, IconMail, IconPhone, IconPin } from "@/components/Icons";
import { PageHero } from "@/components/PageHero";
import { ContactForm } from "@/components/forms/ContactForm";
import { enquiryCategories, siteConfig } from "@/data/site";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Contact Us",
  description: `Contact ${siteConfig.name} about buying a car, selling a car, automotive services, dealer partnership or a general enquiry. Send a message and our team will get back to you.`,
  path: "/contact",
});

type ContactPageProps = {
  searchParams: Promise<{ category?: string | string[] }>;
};

export default async function ContactPage({ searchParams }: ContactPageProps) {
  const resolved = await searchParams;
  const rawCategory = Array.isArray(resolved.category) ? resolved.category[0] : resolved.category;
  const defaultCategory = enquiryCategories.some((item) => item.value === rawCategory) ? (rawCategory as string) : "";

  const { contact } = siteConfig;

  const details: { label: string; value: string; href: string | null; icon: ReactNode }[] = [
    { label: "Phone", value: contact.phone, href: contact.phoneHref, icon: <IconPhone /> },
    ...(contact.whatsappHref
      ? [{ label: "WhatsApp", value: contact.whatsapp, href: contact.whatsappHref, icon: <IconPhone /> }]
      : []),
    { label: "Email", value: contact.email, href: contact.emailHref, icon: <IconMail /> },
    { label: "Working hours", value: contact.hours, href: null, icon: <IconClock /> },
    { label: "Office", value: contact.address, href: null, icon: <IconPin /> },
  ];

  return (
    <>
      <PageHero
        eyebrow="Contact Us"
        title={`Talk to the ${siteConfig.name} team.`}
        lead="Have a question about buying, selling or a service? Send us a message and we will get back to you on the phone number or email you share."
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Contact Us" }]}
      />

      <section className="section" aria-labelledby="contact-form-title">
        <div className="container form-layout">
          <div className="form-card">
            <h2 id="contact-form-title">Send an enquiry</h2>
            <p className="form-card__intro">
              Fields marked with * are required. Choose the category that fits your question best.
            </p>
            <ContactForm defaultCategory={defaultCategory} />
          </div>

          <aside className="side-panel" aria-labelledby="contact-details-title">
            <h2 id="contact-details-title">Contact details</h2>
            <ul className="contact-list">
              {details.map((item) => (
                <li key={item.label}>
                  <span className="contact-list__icon" aria-hidden="true">
                    {item.icon}
                  </span>
                  <div>
                    <span className="contact-list__label">{item.label}</span>
                    {item.href ? (
                      <a className="contact-list__value" href={item.href}>
                        {item.value}
                      </a>
                    ) : (
                      <span className="contact-list__value">{item.value}</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            {contact.hasPlaceholders ? (
              <div className="notice">
                <IconPin />
                <p>
                  <strong>Placeholder details.</strong> {contact.placeholderNote}
                </p>
              </div>
            ) : null}

            <h3>Find us</h3>
            {contact.mapEmbedUrl ? (
              <div className="map-embed">
                <iframe
                  src={contact.mapEmbedUrl}
                  title={`${siteConfig.name} office location on Google Maps`}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="map-placeholder">
                <IconPin />
                <p>
                  <strong>Map coming soon</strong>
                  Google Maps will be embedded here once {siteConfig.name}&apos;s business location is confirmed.
                </p>
              </div>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}
