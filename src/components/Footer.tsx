import Link from "next/link";
import { footerCompanyLinks, footerExploreLinks, siteConfig } from "@/data/site";
import { legalDocs } from "@/data/legal";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand">
            <Logo light />
            <p>
              {siteConfig.shortDescription} {siteConfig.tagline}
            </p>
            {siteConfig.socials.length > 0 ? (
              <ul className="footer-links footer-social">
                {siteConfig.socials.map((social) => (
                  <li key={social.href}>
                    <a href={social.href} target="_blank" rel="noopener noreferrer">
                      {social.label}
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="footer-social-note">{siteConfig.socialNote}</p>
            )}
          </div>

          <nav aria-label="Company">
            <h2 className="footer-title">Company</h2>
            <ul className="footer-links">
              {footerCompanyLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Explore">
            <h2 className="footer-title">Explore</h2>
            <ul className="footer-links">
              {footerExploreLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Legal">
            <h2 className="footer-title">Legal</h2>
            <ul className="footer-links">
              {legalDocs.map((doc) => (
                <li key={doc.slug}>
                  <Link href={`/legal/${doc.slug}`}>{doc.navLabel}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="footer-bottom">
          <p>{siteConfig.copyright}</p>
          <p>{siteConfig.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
