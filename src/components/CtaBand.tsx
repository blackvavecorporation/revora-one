import Link from "next/link";

type CtaBandProps = {
  title?: string;
  text?: string;
  primary?: { href: string; label: string };
  secondary?: { href: string; label: string };
};

export function CtaBand({
  title = "Ready to Find Your Next Car?",
  text = "Browse the listings, take your time and send an enquiry when a car feels right. Our team is here to answer your questions.",
  primary = { href: "/buy-cars", label: "Explore Cars" },
  secondary = { href: "/sell-your-car", label: "Sell Your Car" },
}: CtaBandProps) {
  return (
    <section className="cta-band" aria-labelledby="cta-band-title">
      <div className="container cta-band__inner">
        <div className="cta-band__text">
          <h2 id="cta-band-title">{title}</h2>
          <p>{text}</p>
        </div>
        <div className="cta-band__actions">
          <Link href={primary.href} className="btn btn--primary btn--lg">
            {primary.label} <span className="arrow" aria-hidden="true">→</span>
          </Link>
          <Link href={secondary.href} className="btn btn--light btn--lg">
            {secondary.label}
          </Link>
        </div>
      </div>
    </section>
  );
}
