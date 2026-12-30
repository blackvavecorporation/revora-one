import Link from "next/link";
import type { ReactNode } from "react";

export type Crumb = { label: string; href?: string };

type PageHeroProps = {
  eyebrow: string;
  title: ReactNode;
  lead?: string;
  breadcrumb: Crumb[];
  overlap?: boolean;
};

export function PageHero({ eyebrow, title, lead, breadcrumb, overlap = false }: PageHeroProps) {
  return (
    <section className={`page-hero${overlap ? " page-hero--overlap" : ""}`}>
      <div className="container page-hero__inner">
        <nav aria-label="Breadcrumb">
          <ol className="breadcrumb">
            {breadcrumb.map((crumb, index) => {
              const isLast = index === breadcrumb.length - 1;
              return (
                <li key={`${crumb.label}-${index}`} aria-current={isLast ? "page" : undefined}>
                  {isLast || !crumb.href ? crumb.label : <Link href={crumb.href}>{crumb.label}</Link>}
                </li>
              );
            })}
          </ol>
        </nav>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {lead ? <p className="page-hero__lead">{lead}</p> : null}
      </div>
    </section>
  );
}
