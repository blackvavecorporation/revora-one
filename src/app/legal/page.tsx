import type { Metadata } from "next";
import Link from "next/link";
import { IconInfo } from "@/components/Icons";
import { PageHero } from "@/components/PageHero";
import { siteConfig } from "@/data/site";
import { legalDocs } from "@/data/legal";
import { legalNoticeForDeployment } from "@/lib/legal";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Legal & Policies",
  description: `Read ${siteConfig.name}'s terms and conditions, privacy policy, refund and cancellation policy, shipping and delivery policy, disclaimer and cookie policy.`,
  path: "/legal",
});

export default function LegalIndexPage() {
  return (
    <>
      <PageHero
        eyebrow="Legal"
        title="Policies and legal information."
        lead={`Clear rules for using ${siteConfig.name}, handling your information and buying or selling a pre-owned car through our marketplace.`}
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Legal" }]}
      />

      <section className="section" aria-labelledby="legal-list-title">
        <div className="container">
          <h2 id="legal-list-title" className="sr-only">
            Legal policies
          </h2>
          <div className="notice notice--spaced">
            <IconInfo />
            <p>
              <strong>Requires legal review before publication.</strong> {legalNoticeForDeployment()}
            </p>
          </div>

          <div className="legal-cards">
            {legalDocs.map((doc) => (
              <Link key={doc.slug} href={`/legal/${doc.slug}`} className="legal-card">
                <h2>{doc.title}</h2>
                <p>{doc.summary}</p>
                <span>Read policy →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
