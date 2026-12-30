// Central website content. Business details (name, phone, email, address, socials, map)
// come from src/config/site.config.ts and can be changed per deployment with environment
// variables. Edit this file to update text, services and other content without touching
// page components.

import { business, hasPlaceholderContactDetails } from "../config/site.config";

const name = business.name;

export const siteConfig = {
  name,
  tagline: business.tagline,
  shortDescription: `${name} is a pre-owned car marketplace for buying and selling second-hand cars in India.`,
  description: `${name} is a pre-owned car marketplace in India. Buy used cars with clear listings, compare second-hand cars at your pace, or sell your car through a simple enquiry. Explore pre-owned cars and drive your next chapter.`,
  url: business.url,
  locale: business.locale,
  copyright: `Copyright © ${new Date().getFullYear()} ${name}. All Rights Reserved.`,
  demoNotice:
    "The cars shown on this website are sample listings for demonstration only. They are not vehicles currently available for sale.",
  contact: {
    phone: business.phone || "To be confirmed",
    phoneHref: business.phoneHref,
    email: business.email || "To be confirmed",
    emailHref: business.emailHref,
    whatsapp: business.whatsapp || "",
    whatsappHref: business.whatsappHref,
    hours: business.hours || "To be confirmed",
    address: business.address || `${name} office address to be confirmed`,
    mapEmbedUrl: business.mapEmbedUrl,
    hasPlaceholders: hasPlaceholderContactDetails(),
    placeholderNote: hasPlaceholderContactDetails()
      ? "Some contact details on this website are placeholders. Verified phone, email and address details will be published once confirmed."
      : "",
  },
  socials: business.socials as { label: string; href: string }[],
  socialNote: `Official ${name} social media profiles will be listed here once they are live.`,
} as const;

export type NavLink = { href: string; label: string };

export const navLinks: NavLink[] = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/buy-cars", label: "Buy Cars" },
  { href: "/sell-your-car", label: "Sell Your Car" },
  { href: "/services", label: "Services" },
  { href: "/contact", label: "Contact Us" },
];

export const footerCompanyLinks: NavLink[] = [
  { href: "/about", label: "About Us" },
  { href: "/services", label: "Services" },
  { href: "/contact", label: "Contact Us" },
];

export const footerExploreLinks: NavLink[] = [
  { href: "/buy-cars", label: "Buy Cars" },
  { href: "/sell-your-car", label: "Sell Your Car" },
  { href: "/contact?category=buying-a-car", label: "Vehicle Enquiries" },
];

export type Reason = { title: string; text: string };

export const whyChoose: Reason[] = [
  {
    title: "Transparent Vehicle Information",
    text: "Each listing explains what is known about the car: year, kilometres, fuel, transmission and location. If a detail is not available, we say so instead of guessing.",
  },
  {
    title: "Convenient Buying Experience",
    text: "Search, shortlist and enquire from one place. Schedule a visit or test drive at a time that works for you.",
  },
  {
    title: "Simple Selling Process",
    text: "Share your car details in a short form. Our team contacts you to discuss the next step. You are never pushed into a sale.",
  },
  {
    title: "Customer-Focused Support",
    text: "One point of contact from your first question to the final handover. We answer in plain language and explain each step.",
  },
  {
    title: "Carefully Presented Vehicle Listings",
    text: "Clear photographs and complete descriptions help you compare cars side by side without guesswork.",
  },
];

export type ProcessStep = { title: string; text: string };

export const processSteps: {
  buying: { label: string; steps: ProcessStep[] };
  selling: { label: string; steps: ProcessStep[] };
} = {
  buying: {
    label: "Buying a Car",
    steps: [
      {
        title: "Explore Available Cars",
        text: "Browse the listings and use the filters to shortlist cars that fit your budget and needs.",
      },
      {
        title: "Find Your Preferred Vehicle",
        text: "Open the vehicle page to review photos, specifications, location and description.",
      },
      {
        title: "Submit an Enquiry",
        text: "Send a short enquiry. Our team confirms the key details with you before anything else.",
      },
      {
        title: "Schedule a Visit or Test Drive",
        text: "Pick a convenient time to see the car and, where available, take a test drive.",
      },
      {
        title: "Complete the Purchase",
        text: `Finalise the price, payment and paperwork directly with the seller or the ${name} team, as applicable.`,
      },
    ],
  },
  selling: {
    label: "Selling Your Car",
    steps: [
      {
        title: "Submit Vehicle Details",
        text: "Fill in your car's basic details and add photographs if you have them.",
      },
      {
        title: "Receive an Enquiry or Valuation Discussion",
        text: "Our team reviews your details and discusses a realistic price range with you.",
      },
      {
        title: `Connect With the ${name} Team`,
        text: "Talk through your expectations, timeline and any questions you have.",
      },
      {
        title: "Finalise the Deal",
        text: "Agree the price and paperwork when you are ready. You decide whether to go ahead.",
      },
    ],
  },
};

export type ServiceIcon =
  | "search"
  | "tag"
  | "chart"
  | "shield"
  | "steering"
  | "chat"
  | "briefcase";

export type Service = {
  slug: string;
  title: string;
  summary: string;
  description: string;
  covers: string[];
  icon: ServiceIcon;
  /** Set to false to hide a service that REVORA does not currently offer. */
  published: boolean;
};

export const services: Service[] = [
  {
    slug: "pre-owned-car-buying-assistance",
    title: "Pre-Owned Car Buying Assistance",
    summary:
      "Shortlist suitable cars and understand each listing before you commit.",
    description:
      "Tell us your budget, preferred body type and location. We help you compare demonstration and live listings, explain the details that matter and arrange a viewing when you find a car you like.",
    covers: ["Shortlisting cars that match your budget", "Explaining listing details", "Arranging viewings and test drives"],
    icon: "search",
    published: true,
  },
  {
    slug: "car-selling-assistance",
    title: "Car Selling Assistance",
    summary:
      "Share your car details once, and let our team guide the sale.",
    description:
      "Send us your car's details and photographs. Our team talks you through the selling process, answers your questions and connects you with interested buyers where suitable.",
    covers: ["A simple car details form", "A dedicated point of contact", "Guidance on documents and transfer"],
    icon: "tag",
    published: true,
  },
  {
    slug: "vehicle-valuation-enquiries",
    title: "Vehicle Valuation Enquiries",
    summary:
      "A realistic price discussion based on your car's details.",
    description:
      `Share your car's make, model, year, kilometres and condition. Our team discusses a realistic price range with you. ${name} does not provide an automatic online valuation or a guaranteed price.`,
    covers: ["A conversation about your car", "A realistic price range", "No obligation to sell"],
    icon: "chart",
    published: true,
  },
  {
    slug: "car-inspection-coordination",
    title: "Car Inspection Coordination",
    summary:
      "Coordination of a third-party vehicle inspection where available.",
    description:
      `Where ${name} offers this service, we help arrange an inspection of a car through a qualified third-party inspector. The inspection report is prepared by the inspector, not by ${name}.`,
    covers: ["Scheduling an inspection", "Connecting you with the inspector", "Sharing the report with you"],
    icon: "shield",
    published: false,
  },
  {
    slug: "test-drive-coordination",
    title: "Test Drive Coordination",
    summary:
      "Book a convenient time to see and drive the car.",
    description:
      "Found a car you like? Send an enquiry and our team will coordinate a visit or test drive with the seller at a time that suits you. Test drives depend on the car's location and availability.",
    covers: ["Scheduling a visit", "Coordinating with the seller", "Confirming the time and place"],
    icon: "steering",
    published: true,
  },
  {
    slug: "automotive-consultation",
    title: "Automotive Consultation",
    summary:
      "Straight answers about buying, selling and owning a pre-owned car.",
    description:
      "Not sure whether to buy or sell first, or what documents you need? Talk to our team for practical guidance on pre-owned car ownership in India.",
    covers: ["Buying and selling advice", "Document checklists", "Understanding ownership transfer"],
    icon: "chat",
    published: true,
  },
  {
    slug: "dealer-business-enquiries",
    title: "Dealer and Business Enquiries",
    summary:
      "A direct line for dealers and business partners.",
    description:
      "Dealers and businesses can contact our team to discuss listing, sourcing or partnership enquiries. Each enquiry is reviewed individually, and no partnership is implied until it is agreed in writing.",
    covers: ["Listing enquiries", "Sourcing requirements", "Partnership discussions"],
    icon: "briefcase",
    published: true,
  },
];

export const activeServices = services.filter((service) => service.published);

export const serviceSteps: ProcessStep[] = [
  {
    title: "Send a service enquiry",
    text: "Choose the service you need on the Contact page or from the Services page. Share a few details about your requirement.",
  },
  {
    title: "Talk to our team",
    text: "We contact you to understand the requirement, answer questions and explain what is involved.",
  },
  {
    title: "Get a clear next step",
    text: "You receive a clear plan and any applicable charges in writing before any work begins.",
  },
];

export const serviceApproach: Reason[] = [
  {
    title: "Straight answers",
    text: "We explain what is known about a car and what is not. You will not hear claims we cannot support.",
  },
  {
    title: "No pressure",
    text: "Take your time to compare. We never ask you to decide before you are ready.",
  },
  {
    title: "One point of contact",
    text: "The same person handles your enquiry from the first question to the final step.",
  },
  {
    title: "Clear next steps",
    text: "Every conversation ends with a clear idea of what happens next and who does what.",
  },
];

export const reviewNote = {
  title: "Customer reviews will appear here when we have them.",
  text: `${name} has not published any testimonials in this section yet. We will not invent reviews or reviews we cannot verify. When genuine feedback from real customers is available, it will be shown here with their permission.`,
};

export type EnquiryCategory = { value: string; label: string };

export const enquiryCategories: EnquiryCategory[] = [
  { value: "buying-a-car", label: "Buying a Car" },
  { value: "selling-a-car", label: "Selling a Car" },
  { value: "automotive-services", label: "Automotive Services" },
  { value: "dealer-partnership", label: "Dealer Partnership" },
  { value: "general-enquiry", label: "General Enquiry" },
];

export const about = {
  intro: [
    `${name} is a pre-owned car marketplace built around one idea: buying or selling a used car should be simple to understand. We bring buyers and sellers together on a single platform where listings are clear, enquiries are easy to send and every conversation starts with the facts.`,
    "Our name stands for a fresh start on four wheels. Whether you are buying your first car, upgrading to a family vehicle or selling a car you have outgrown, our goal is the same: help you move forward with confidence.",
  ],
  story: [
    `${name} began with a simple observation. Buying or selling a pre-owned car in India often means too many phone calls, unclear prices and details that are hard to compare.`,
    `We set out to change that experience by building a marketplace that puts clear information first. Our story is still being written. As ${name} grows, the details of our journey, team and milestones will be added here.`,
  ],
  mission:
    "To make pre-owned car ownership simple and transparent by giving buyers and sellers clear information, convenient tools and a team that listens.",
  vision:
    "To become a trusted pre-owned car marketplace where every buyer and seller feels informed and in control of the decision.",
  values: [
    {
      title: "Clarity First",
      text: "We show the facts a buyer needs and avoid vague claims or hidden conditions.",
    },
    {
      title: "Fair Dealing",
      text: "Buyers and sellers both deserve a fair conversation and a clear price discussion.",
    },
    {
      title: "Respect for Your Time",
      text: "Simple forms, quick replies and visits scheduled around your day.",
    },
    {
      title: "Accountability",
      text: "If we say we will follow up, we follow up. If something is outside our scope, we say so.",
    },
    {
      title: "Care in Presentation",
      text: "Every listing is presented with accurate photos and a description that respects the vehicle and the reader.",
    },
  ],
  approach: [
    {
      title: "Information First",
      text: "Every listing states what is known about the car: year, kilometres, fuel, transmission, registration and location. Where a detail is missing, the listing says so.",
    },
    {
      title: "Buyer-Led Decisions",
      text: "We help you compare, ask questions and schedule visits. The decision to buy always stays with you.",
    },
    {
      title: "One Point of Contact",
      text: `One person stays with your enquiry from the first call to the final handover, wherever ${name} is involved.`,
    },
    {
      title: "Support With Paperwork",
      text: "We help you understand the documents needed for ownership transfer and coordinate with the seller where applicable.",
    },
  ],
} as const;
