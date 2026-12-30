import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CtaBand } from "@/components/CtaBand";
import { PageHero } from "@/components/PageHero";
import { about, siteConfig, whyChoose } from "@/data/site";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "About Us",
  description: `Learn about ${siteConfig.name}, a pre-owned car marketplace in India built on clear listings, straight answers and a simple process for buying and selling used cars.`,
  path: "/about",
});

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About Us"
        title={
          <>
            We make pre-owned car decisions feel <em>clear.</em>
          </>
        }
        lead={`${siteConfig.name} is a pre-owned car marketplace built on clear listings, straight answers and a simple process for buyers and sellers across India.`}
        breadcrumb={[{ label: "Home", href: "/" }, { label: "About Us" }]}
      />

      {/* About the business */}
      <section className="section" aria-labelledby="about-intro-title">
        <div className="container about-intro">
          <div className="about-intro__text">
            <p className="eyebrow">About {siteConfig.name}</p>
            <h2 id="about-intro-title">
              A simpler way to buy and sell <span className="nowrap">pre-owned</span> cars.
            </h2>
            {about.intro.map((paragraph) => (
              <p key={paragraph.slice(0, 32)}>{paragraph}</p>
            ))}
          </div>
          <div className="about-intro__media">
            <Image
              src="/images/about-handover.jpg"
              alt={`A ${siteConfig.name} consultant handing car keys to a customer beside a car in a showroom`}
              width={1400}
              height={756}
              sizes="(max-width: 1080px) 100vw, 560px"
            />
          </div>
        </div>
      </section>

      {/* Story, mission, vision */}
      <section className="section section--alt" aria-labelledby="story-title">
        <div className="container">
          <div className="section-head">
            <div className="section-head__text">
              <p className="eyebrow">Who We Are</p>
              <h2 id="story-title">Our story, mission and vision</h2>
            </div>
          </div>

          <div className="statement-grid">
            <div className="statement">
              <p className="statement__label">Our Story</p>
              <h2>Built around clear information.</h2>
              {about.story.map((paragraph) => (
                <p key={paragraph.slice(0, 32)}>{paragraph}</p>
              ))}
            </div>
            <div className="statement">
              <p className="statement__label">Our Mission</p>
              <h2>Simple and transparent, by design.</h2>
              <p>{about.mission}</p>
            </div>
            <div className="statement">
              <p className="statement__label">Our Vision</p>
              <h2>Informed and in control.</h2>
              <p>{about.vision}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Core values */}
      <section className="section" aria-labelledby="values-title">
        <div className="container">
          <div className="section-head">
            <div className="section-head__text">
              <p className="eyebrow">Our Core Values</p>
              <h2 id="values-title">The principles behind every decision</h2>
              <p>These values guide how we present cars, answer questions and handle every enquiry.</p>
            </div>
          </div>

          <div className="values-grid">
            {about.values.map((value, index) => (
              <div className="value-card" key={value.title}>
                <span className="value-card__num">{String(index + 1).padStart(2, "0")}</span>
                <h3>{value.title}</h3>
                <p>{value.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Approach */}
      <section className="section section--alt" aria-labelledby="approach-title">
        <div className="container why">
          <div className="why__intro">
            <p className="eyebrow">Our Approach</p>
            <h2 id="approach-title">
              How we present every <span className="nowrap">pre-owned</span> car.
            </h2>
            <p>
              A pre-owned car is only a good buy when you understand what you are getting. Our approach puts the facts
              first and keeps the decision with you.
            </p>
            <Link href="/buy-cars" className="text-link">
              Explore demo listings <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="why__list">
            {about.approach.map((item, index) => (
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

      {/* Why choose the business */}
      <section className="section" aria-labelledby="choose-title">
        <div className="container">
          <div className="section-head">
            <div className="section-head__text">
              <p className="eyebrow">Why Choose {siteConfig.name}?</p>
              <h2 id="choose-title">Five reasons customers choose to work with us</h2>
            </div>
          </div>

          <div className="values-grid">
            {whyChoose.map((item, index) => (
              <div className="value-card" key={item.title}>
                <span className="value-card__num">{String(index + 1).padStart(2, "0")}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CtaBand
        title="Let's find your next chapter."
        text="Browse the demo inventory to see how listings look, or send us a few details about the car you want to sell."
      />
    </>
  );
}
