import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IconInfo } from "@/components/Icons";
import { PageHero } from "@/components/PageHero";
import { legalDocs } from "@/data/legal";
import { LEGAL_TOKEN_LABELS, legalNoticeForDeployment, resolveLegalDoc, resolveLegalDocs } from "@/lib/legal";
import { pageMeta } from "@/lib/seo";

type LegalPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return legalDocs.map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({ params }: LegalPageProps): Promise<Metadata> {
  const { slug } = await params;
  const doc = legalDocs.find((item) => item.slug === slug);
  if (!doc) return { title: "Policy Not Found" };
  const resolved = resolveLegalDoc(doc);
  return pageMeta({
    title: resolved.title,
    description: resolved.description,
    path: `/legal/${doc.slug}`,
  });
}

export default async function LegalDocPage({ params }: LegalPageProps) {
  const { slug } = await params;
  const source = legalDocs.find((item) => item.slug === slug);
  if (!source) notFound();

  const doc = resolveLegalDoc(source);
  const allDocs = resolveLegalDocs();
  const related = allDocs.filter((item) => item.slug !== doc.slug);
  const pendingItems = doc.pendingPlaceholders.map((token) => ({
    token,
    label: LEGAL_TOKEN_LABELS[token] ?? `Bracketed item: ${token}`,
  }));

  return (
    <>
      <PageHero
        eyebrow="Legal"
        title={doc.title}
        lead={doc.summary}
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Legal", href: "/legal" }, { label: doc.navLabel }]}
      />

      <section className="section section--tight">
        <div className="container legal-layout">
          <nav className="legal-nav" aria-label="Legal policies">
            <p className="legal-nav__title">Policies</p>
            <ul>
              {allDocs.map((item) => (
                <li key={item.slug}>
                  <Link
                    href={`/legal/${item.slug}`}
                    aria-current={item.slug === doc.slug ? "page" : undefined}
                  >
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <article className="legal-doc">
            <p className="legal-doc__meta">Effective date: {doc.effectiveDate}</p>

            <div className="notice legal-doc__notice">
              <IconInfo />
              <p>
                <strong>Requires legal review before publication.</strong> {legalNoticeForDeployment()}
              </p>
            </div>

            {pendingItems.length > 0 ? (
              <div className="notice legal-doc__notice">
                <IconInfo />
                <div>
                  <p>
                    <strong>Still to be confirmed by the business ({pendingItems.length}):</strong> these items are shown
                    in [square brackets] in the text below and need a decision before this policy is final.
                  </p>
                  <ul>
                    {pendingItems.map((item) => (
                      <li key={item.token}>{item.label}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}

            {doc.sections.map((section, index) => (
              <section key={section.heading}>
                <h2>
                  <span className="legal-doc__num" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {section.heading}
                </h2>
                {section.body.map((paragraph) => (
                  <p key={paragraph.slice(0, 48)}>{paragraph}</p>
                ))}
                {section.bullets ? (
                  <ul>
                    {section.bullets.map((bullet) => (
                      <li key={bullet.slice(0, 48)}>{bullet}</li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ))}

            <div className="legal-doc__related">
              <span>Other policies:</span>
              {related.map((item) => (
                <Link key={item.slug} href={`/legal/${item.slug}`}>
                  {item.navLabel}
                </Link>
              ))}
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
