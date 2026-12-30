import type { Metadata } from "next";
import { IconInfo } from "@/components/Icons";
import { PageHero } from "@/components/PageHero";
import { SellCarForm } from "@/components/forms/SellCarForm";
import { processSteps, siteConfig } from "@/data/site";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Sell Your Car",
  description: `Sell your used car through ${siteConfig.name}. Share your car details and photos in a short form and our team will contact you to discuss the next step. No automatic valuation and no obligation.`,
  path: "/sell-your-car",
});

const readyList = [
  "Registration certificate (RC) details",
  "Insurance details, if available",
  "Service records, if available",
  "A few clear photographs of your car",
];

export default function SellYourCarPage() {
  return (
    <>
      <PageHero
        eyebrow="Sell Your Car"
        title="Sell your car without the runaround."
        lead="Share a few details about your car and our team will contact you to discuss the next step. No automatic valuation, no pressure and no obligation to sell."
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Sell Your Car" }]}
      />

      <section className="section" aria-labelledby="sell-form-title">
        <div className="container form-layout">
          <div className="form-card">
            <h2 id="sell-form-title">Tell us about your car</h2>
            <p className="form-card__intro">
              Fields marked with * are required. It takes about two minutes. You can add photos if you have them.
            </p>
            <SellCarForm />
          </div>

          <aside className="side-panel" aria-labelledby="what-next-title">
            <h2 id="what-next-title">What happens next</h2>
            <ol className="side-list">
              {processSteps.selling.steps.map((step, index) => (
                <li key={step.title}>
                  <span className="num" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span>
                    <strong>{step.title}.</strong> {step.text}
                  </span>
                </li>
              ))}
            </ol>

            <h3>What to keep ready</h3>
            <ul className="side-list">
              {readyList.map((item) => (
                <li key={item}>
                  <span className="num" aria-hidden="true">
                    ·
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="notice">
              <IconInfo />
              <p>
                <strong>No automatic valuation.</strong> {siteConfig.name} does not offer an instant online price. Our
                team reviews your details and discusses a realistic price range with you.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
