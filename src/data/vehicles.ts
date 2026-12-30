// DEMONSTRATION INVENTORY
// Every vehicle below is sample data used to show how REVORA listings look.
// They are not real cars for sale. Replace this file with live inventory data
// when a listing source is connected.

export type FuelType = "Petrol" | "Diesel" | "CNG" | "Hybrid" | "Electric";
export type TransmissionType = "Manual" | "Automatic";

export const fuelOptions: FuelType[] = ["Petrol", "Diesel", "CNG", "Hybrid", "Electric"];
export const transmissionOptions: TransmissionType[] = ["Manual", "Automatic"];

export type BudgetRange = { value: string; label: string; min: number; max: number | null };

export const budgetRanges: BudgetRange[] = [
  { value: "0-1000000", label: "Under ₹10 Lakh", min: 0, max: 1000000 },
  { value: "1000000-2000000", label: "₹10 – 20 Lakh", min: 1000000, max: 2000000 },
  { value: "2000000-4000000", label: "₹20 – 40 Lakh", min: 2000000, max: 4000000 },
  { value: "4000000-", label: "₹40 Lakh and above", min: 4000000, max: null },
];

export type VehicleImage = { src: string; alt: string };

export type Vehicle = {
  slug: string;
  brand: string;
  model: string;
  variant: string;
  bodyType: string;
  year: number;
  price: number;
  km: number;
  fuel: FuelType;
  transmission: TransmissionType;
  color: string;
  location: { city: string; state: string };
  registration: string | null;
  ownership: string | null;
  description: string;
  features: string[];
  images: VehicleImage[];
  featured: boolean;
};

function carImages(slug: string, alt: string): VehicleImage[] {
  return [
    { src: `/images/cars/${slug}-1.jpg`, alt: `${alt} (demonstration listing photo)` },
    { src: `/images/cars/${slug}-2.jpg`, alt: `${alt}, close-up detail (demonstration listing photo)` },
    { src: `/images/cars/${slug}-3.jpg`, alt: `${alt}, second detail view (demonstration listing photo)` },
  ];
}

export const vehicles: Vehicle[] = [
  {
    slug: "maruti-suzuki-baleno-zeta",
    brand: "Maruti Suzuki",
    model: "Baleno",
    variant: "Zeta 1.2 Petrol",
    bodyType: "Hatchback",
    year: 2021,
    price: 715000,
    km: 31200,
    fuel: "Petrol",
    transmission: "Manual",
    color: "Silver",
    location: { city: "Nashik", state: "Maharashtra" },
    registration: "Nashik (RTO code to be confirmed)",
    ownership: null,
    description:
      "A practical premium hatchback with a light clutch and easy city manners. This sample listing shows how a single-owner hatchback is presented: clear photos, honest kilometre reading and a short description of how the car is used. Service history and inspection details would be added here once verified for a live listing.",
    features: ["Touchscreen infotainment with Android Auto and Apple CarPlay", "Automatic climate control", "Rear parking camera", "Dual front airbags"],
    images: carImages("maruti-suzuki-baleno-zeta", "Silver Maruti Suzuki Baleno Zeta hatchback, rear three-quarter view on a city street"),
    featured: false,
  },
  {
    slug: "hyundai-i20-sportz",
    brand: "Hyundai",
    model: "i20",
    variant: "Sportz 1.2 Petrol",
    bodyType: "Hatchback",
    year: 2021,
    price: 725000,
    km: 34000,
    fuel: "Petrol",
    transmission: "Manual",
    color: "Red",
    location: { city: "Pune", state: "Maharashtra" },
    registration: "MH 12, Pune",
    ownership: "First owner",
    description:
      "A well-kept premium hatchback suited to daily city driving and weekend highway trips. The sample listing describes a car with a complete service record, original paint on most panels and no accident history reported by the owner. These points would be checked and confirmed before a real sale.",
    features: ["8-inch touchscreen with wireless Android Auto", "Rear parking camera with sensors", "Projector headlamps", "Steering-mounted audio controls"],
    images: carImages("hyundai-i20-sportz", "Red Hyundai i20 Sportz hatchback, front three-quarter close-up"),
    featured: true,
  },
  {
    slug: "honda-wr-v-zx-cvt",
    brand: "Honda",
    model: "WR-V",
    variant: "ZX CVT Petrol",
    bodyType: "SUV",
    year: 2022,
    price: 1075000,
    km: 24000,
    fuel: "Petrol",
    transmission: "Automatic",
    color: "White",
    location: { city: "Pune", state: "Maharashtra" },
    registration: "MH 12, Pune",
    ownership: "First owner",
    description:
      "A compact crossover with a smooth automatic gearbox and a higher seating position for Indian roads. The sample listing represents a low-kilometre car with a single owner, full service history and clean interiors. Buyers would be invited to inspect the car in person and take a test drive before deciding.",
    features: ["CVT automatic gearbox", "Sunroof", "Cruise control", "Rear parking camera with sensors"],
    images: carImages("honda-wr-v-zx-cvt", "White Honda WR-V ZX CVT compact SUV, front three-quarter view on a driveway"),
    featured: true,
  },
  {
    slug: "bmw-5-series-530d",
    brand: "BMW",
    model: "5 Series",
    variant: "530d M Sport Diesel",
    bodyType: "Sedan",
    year: 2018,
    price: 3450000,
    km: 58000,
    fuel: "Diesel",
    transmission: "Automatic",
    color: "Black",
    location: { city: "Mumbai", state: "Maharashtra" },
    registration: "MH 02, Mumbai",
    ownership: "Second owner",
    description:
      "A full-size luxury sedan with a strong six-cylinder diesel engine and generous cabin space. This sample listing represents a chauffeur-driven car with scheduled service records and a clean interior. Any inspection or history report would be arranged through a third-party professional before purchase.",
    features: ["8-speed automatic gearbox", "Leather upholstery", "Four-zone climate control", "Head-up display"],
    images: carImages("bmw-5-series-530d", "Black BMW 5 Series 530d sedan parked in a showroom"),
    featured: true,
  },
  {
    slug: "bmw-4-series-430i",
    brand: "BMW",
    model: "4 Series",
    variant: "430i Coupe Petrol",
    bodyType: "Coupe",
    year: 2019,
    price: 3990000,
    km: 42000,
    fuel: "Petrol",
    transmission: "Automatic",
    color: "Blue",
    location: { city: "Bengaluru", state: "Karnataka" },
    registration: "KA 03, Bengaluru",
    ownership: "First owner",
    description:
      "A two-door sports coupe with a turbocharged petrol engine and rear-wheel drive. The sample listing represents a sparingly used car with a complete service history. Interior condition, tyres and paint would be documented in detail for a live listing.",
    features: ["8-speed automatic gearbox", "Sport seats", "LED headlamps", "Parking sensors with camera"],
    images: carImages("bmw-4-series-430i", "Blue BMW 4 Series 430i coupe, side profile"),
    featured: true,
  },
  {
    slug: "lexus-es-300h",
    brand: "Lexus",
    model: "ES",
    variant: "300h Luxury Hybrid",
    bodyType: "Sedan",
    year: 2019,
    price: 3950000,
    km: 39500,
    fuel: "Hybrid",
    transmission: "Automatic",
    color: "White",
    location: { city: "Gurugram", state: "Haryana" },
    registration: "HR 26, Gurugram",
    ownership: "First owner",
    description:
      "A comfort-focused luxury sedan with a self-charging hybrid system for quiet, efficient city driving. This sample listing represents a well-maintained car with a full service record. Buyers would be encouraged to review the hybrid system health report and take a test drive.",
    features: ["Hybrid petrol-electric drivetrain", "Ventilated front seats", "Mark Levinson audio", "Power rear sunshade"],
    images: carImages("lexus-es-300h", "White Lexus ES 300h Luxury sedan, front three-quarter view outside a glass office building"),
    featured: false,
  },
  {
    slug: "toyota-land-cruiser-prado",
    brand: "Toyota",
    model: "Land Cruiser Prado",
    variant: "VX 3.0 Diesel",
    bodyType: "SUV",
    year: 2018,
    price: 4950000,
    km: 64000,
    fuel: "Diesel",
    transmission: "Automatic",
    color: "Grey",
    location: { city: "Jaipur", state: "Rajasthan" },
    registration: "RJ 14, Jaipur",
    ownership: "Second owner",
    description:
      "A full-size seven-seat SUV built for long highway drives and rough roads. The sample listing represents a well-kept example with a full service history and four-wheel-drive capability. A live listing would include underbody photos and a mechanical inspection summary.",
    features: ["Four-wheel drive", "Seven seats", "Leather upholstery", "Reverse camera"],
    images: carImages("toyota-land-cruiser-prado", "Grey Toyota Land Cruiser Prado SUV, front three-quarter view on a highway at sunset"),
    featured: false,
  },
  {
    slug: "audi-a7-55-tfsi",
    brand: "Audi",
    model: "A7",
    variant: "Sportback 55 TFSI Quattro",
    bodyType: "Sportback",
    year: 2020,
    price: 5950000,
    km: 31000,
    fuel: "Petrol",
    transmission: "Automatic",
    color: "White",
    location: { city: "Mumbai", state: "Maharashtra" },
    registration: "MH 02, Mumbai",
    ownership: "First owner",
    description:
      "A four-door sportback with a mild-hybrid petrol engine, quattro all-wheel drive and a technology-rich cabin. This sample listing represents a low-kilometre car with a complete service record. Paint condition, tyres and electronics would be checked before a live sale.",
    features: ["Quattro all-wheel drive", "Dual touchscreen infotainment", "Matrix LED headlamps", "Bang & Olufsen sound system"],
    images: carImages("audi-a7-55-tfsi", "White Audi A7 Sportback 55 TFSI, front three-quarter view on a mountain road"),
    featured: true,
  },
  {
    slug: "porsche-panamera-4",
    brand: "Porsche",
    model: "Panamera",
    variant: "4 2.9 Petrol",
    bodyType: "Sedan",
    year: 2019,
    price: 10500000,
    km: 27500,
    fuel: "Petrol",
    transmission: "Automatic",
    color: "Black",
    location: { city: "Gurugram", state: "Haryana" },
    registration: "HR 26, Gurugram",
    ownership: "First owner",
    description:
      "A luxury four-door sports car that combines performance with everyday comfort. The sample listing represents a low-kilometre car with authorised service records. A full inspection by a specialist would be offered before purchase.",
    features: ["All-wheel drive", "Adaptive air suspension", "Panoramic sunroof", "Bose surround sound"],
    images: carImages("porsche-panamera-4", "Black Porsche Panamera 4, rear three-quarter view on a road"),
    featured: true,
  },
  {
    slug: "audi-r8-v10-plus",
    brand: "Audi",
    model: "R8",
    variant: "V10 Plus Quattro",
    bodyType: "Coupe",
    year: 2017,
    price: 11500000,
    km: 19000,
    fuel: "Petrol",
    transmission: "Automatic",
    color: "Grey",
    location: { city: "Mumbai", state: "Maharashtra" },
    registration: "MH 01, Mumbai",
    ownership: null,
    description:
      "A mid-engine two-seat supercar with a naturally aspirated V10 engine and all-wheel drive. This sample listing represents a collector-grade car with low kilometres. Full service history and inspection would be arranged through a marque specialist for a live listing.",
    features: ["Naturally aspirated V10 engine", "Quattro all-wheel drive", "Carbon-fibre interior trim", "LED laser headlamps"],
    images: carImages("audi-r8-v10-plus", "Grey Audi R8 V10 Plus supercar, rear view with city lights"),
    featured: false,
  },
];

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatINR(value: number): string {
  return inrFormatter.format(value);
}

export function formatKm(value: number): string {
  return `${value.toLocaleString("en-IN")} km`;
}

export function locationLabel(vehicle: Vehicle): string {
  return `${vehicle.location.city}, ${vehicle.location.state}`;
}

export function getVehicle(slug: string): Vehicle | undefined {
  return vehicles.find((vehicle) => vehicle.slug === slug);
}

export const featuredVehicles = vehicles.filter((vehicle) => vehicle.featured);

export const vehicleBrands = Array.from(new Set(vehicles.map((vehicle) => vehicle.brand))).sort();
export const vehicleLocations = Array.from(new Set(vehicles.map(locationLabel))).sort();
export const vehicleYears = Array.from(new Set(vehicles.map((vehicle) => vehicle.year))).sort((a, b) => b - a);
