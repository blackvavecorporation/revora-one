import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Gallery } from "@/components/Gallery";
import { IconInfo } from "@/components/Icons";
import { VehicleCard } from "@/components/VehicleCard";
import { VehicleEnquiryForm } from "@/components/forms/VehicleEnquiryForm";
import { siteConfig } from "@/data/site";
import { formatINR, formatKm, getVehicle, locationLabel, vehicles } from "@/data/vehicles";
import { pageMeta } from "@/lib/seo";

type VehiclePageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return vehicles.map((vehicle) => ({ slug: vehicle.slug }));
}

export async function generateMetadata({ params }: VehiclePageProps): Promise<Metadata> {
  const { slug } = await params;
  const vehicle = getVehicle(slug);
  if (!vehicle) return { title: "Vehicle Not Found" };

  const name = `${vehicle.year} ${vehicle.brand} ${vehicle.model} ${vehicle.variant}`;
  return pageMeta({
    title: `${name} — Demo Listing`,
    description: `Demonstration listing: ${name} in ${locationLabel(vehicle)}. ${formatKm(vehicle.km)}, ${vehicle.fuel}, ${vehicle.transmission}, ${formatINR(vehicle.price)}. Sample data only, not a vehicle for sale.`,
    path: `/buy-cars/${vehicle.slug}`,
    image: vehicle.images[0].src,
  });
}

export default async function VehiclePage({ params }: VehiclePageProps) {
  const { slug } = await params;
  const vehicle = getVehicle(slug);
  if (!vehicle) notFound();

  const title = `${vehicle.brand} ${vehicle.model}`;
  const fullName = `${vehicle.year} ${title}`;
  const related = vehicles
    .filter((item) => item.slug !== vehicle.slug)
    .sort((a, b) => Math.abs(a.price - vehicle.price) - Math.abs(b.price - vehicle.price))
    .slice(0, 3);

  const specs: { label: string; value: string }[] = [
    { label: "Manufacturing year", value: String(vehicle.year) },
    { label: "Kilometres driven", value: formatKm(vehicle.km) },
    { label: "Fuel type", value: vehicle.fuel },
    { label: "Transmission", value: vehicle.transmission },
    { label: "Registration", value: vehicle.registration ?? "Not provided" },
    { label: "Ownership", value: vehicle.ownership ?? "Not provided" },
    { label: "Location", value: locationLabel(vehicle) },
    { label: "Body type", value: vehicle.bodyType },
  ];

  return (
    <>
      <section className="vehicle-page" aria-labelledby="vehicle-title">
        <div className="container">
          <nav aria-label="Breadcrumb">
            <ol className="breadcrumb breadcrumb--light">
              <li>
                <Link href="/">Home</Link>
              </li>
              <li>
                <Link href="/buy-cars">Buy Cars</Link>
              </li>
              <li aria-current="page">{fullName}</li>
            </ol>
          </nav>

          <div className="vehicle-top">
            <div>
              <p className="eyebrow">
                {vehicle.bodyType} · Demo Listing
              </p>
              <h1 id="vehicle-title">{fullName}</h1>
              <p className="vehicle-top__sub">
                {vehicle.variant} · {vehicle.color} · {locationLabel(vehicle)}
              </p>
            </div>
            <div className="vehicle-price">
              <small>Displayed price (demo)</small>
              <strong>{formatINR(vehicle.price)}</strong>
            </div>
          </div>

          <div className="notice">
            <IconInfo />
            <p>
              <strong>Demonstration listing.</strong> {siteConfig.demoNotice}
            </p>
          </div>

          <div className="vehicle-layout">
            <div>
              <Gallery images={vehicle.images} label={fullName} />

              <div className="spec-grid">
                {specs.map((spec) => (
                  <div className="spec" key={spec.label}>
                    <span className="spec__label">{spec.label}</span>
                    <span className="spec__value">{spec.value}</span>
                  </div>
                ))}
              </div>

              <div className="vehicle-section">
                <h2>About this car</h2>
                <p>{vehicle.description}</p>
              </div>

              <div className="vehicle-section">
                <h2>Key features</h2>
                <ul className="feature-list">
                  {vehicle.features.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
              </div>

              <div className="vehicle-section">
                <h2>Next step</h2>
                <p>
                  Send an enquiry using the form. Our team will confirm the available details with you, answer your
                  questions and help you plan a visit or test drive. You can also{" "}
                  <Link href="/contact?category=buying-a-car">contact us directly</Link>.
                </p>
              </div>
            </div>

            <aside aria-label="Enquire about this car">
              <div className="enquiry-card" id="enquiry">
                <h2>Enquire about this car</h2>
                <p>
                  Share your details and our team will get back to you about this {fullName}. No obligation.
                </p>
                <VehicleEnquiryForm
                  vehicleSlug={vehicle.slug}
                  vehicleName={`${vehicle.year} ${title} ${vehicle.variant}`}
                />
                <p className="enquiry-card__alt">
                  Prefer to talk? <Link href="/contact">See all contact options</Link>
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className="section section--alt related" aria-labelledby="related-title">
        <div className="container">
          <div className="section-head">
            <div className="section-head__text">
              <p className="eyebrow">More Demo Listings</p>
              <h2 id="related-title">Other cars in the demonstration inventory</h2>
            </div>
            <Link href="/buy-cars" className="text-link">
              View all cars <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="car-grid">
            {related.map((item) => (
              <VehicleCard key={item.slug} vehicle={item} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
