import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page Not Found",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <section className="not-found" aria-labelledby="not-found-title">
      <div className="container">
        <p className="not-found__code" aria-hidden="true">
          404
        </p>
        <h1 id="not-found-title">This page could not be found</h1>
        <p>
          The page you are looking for may have moved, or the link may be incorrect. Use the buttons below to get back
          on the road.
        </p>
        <div className="not-found__actions">
          <Link href="/" className="btn btn--primary">
            Back to Home
          </Link>
          <Link href="/buy-cars" className="btn btn--outline">
            Explore Cars
          </Link>
          <Link href="/contact" className="btn btn--outline">
            Contact Us
          </Link>
        </div>
      </div>
    </section>
  );
}
