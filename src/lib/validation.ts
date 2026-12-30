// Shared validation rules used by both the browser forms and the API route.
// Keeping them in one place means the client and the server always agree.

import { enquiryCategories } from "../data/site";
import { fuelOptions, transmissionOptions } from "../data/vehicles";

export type FieldErrors = Record<string, string>;

export const ENQUIRY_KINDS = ["contact", "vehicle", "sell"] as const;
export type EnquiryKind = (typeof ENQUIRY_KINDS)[number];

export const LIMITS = {
  name: 80,
  email: 254,
  phone: 20,
  text: 2000,
  short: 120,
  messageMin: 10,
  messageMax: 2000,
  photos: 4,
  photoSize: 5 * 1024 * 1024,
  photoTypes: ["image/jpeg", "image/png", "image/webp"],
} as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;

function str(raw: Record<string, unknown>, key: string): string {
  const value = raw[key];
  return typeof value === "string"
    ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, 5000)
    : "";
}

export function isValidEmail(value: string): boolean {
  return value.length <= LIMITS.email && EMAIL_RE.test(value);
}

/** Accepts Indian mobile numbers with optional +91 / 0 prefix and spaces or dashes. */
export function isValidMobile(value: string): boolean {
  const compact = value.replace(/[\s\-()]/g, "");
  return /^(?:\+?91|0)?[6-9]\d{9}$/.test(compact);
}

export function normaliseMobile(value: string): string {
  const digits = value.replace(/\D/g, "");
  const ten = digits.slice(-10);
  return `+91 ${ten.slice(0, 5)} ${ten.slice(5)}`;
}

export function isEnquiryKind(value: string): value is EnquiryKind {
  return (ENQUIRY_KINDS as readonly string[]).includes(value);
}

export type EnquiryData = Record<string, string>;
export type ValidationResult = { errors: FieldErrors; data: EnquiryData };

function contactOrVehicle(kind: "contact" | "vehicle", raw: Record<string, unknown>): ValidationResult {
  const errors: FieldErrors = {};
  const data: EnquiryData = {};

  const name = str(raw, "name");
  if (name.length < 2) errors.name = "Please enter your full name.";
  else if (name.length > LIMITS.name) errors.name = "Name must be 80 characters or fewer.";

  const email = str(raw, "email");
  if (!email) errors.email = "Please enter your email address.";
  else if (!isValidEmail(email)) errors.email = "Enter a valid email address, such as name@example.com.";

  const phone = str(raw, "phone");
  if (!phone) errors.phone = "Please enter your mobile number.";
  else if (!isValidMobile(phone)) errors.phone = "Enter a valid 10-digit Indian mobile number.";

  const message = str(raw, "message");

  if (kind === "contact") {
    const category = str(raw, "category");
    if (!enquiryCategories.some((item) => item.value === category)) {
      errors.category = "Please choose an enquiry category.";
    }
    if (message.length < LIMITS.messageMin) {
      errors.message = "Please tell us a little more (at least 10 characters).";
    } else if (message.length > LIMITS.messageMax) {
      errors.message = "Message must be 2,000 characters or fewer.";
    }
    const label = enquiryCategories.find((item) => item.value === category)?.label ?? "";
    if (Object.keys(errors).length === 0) {
      Object.assign(data, { name, email, phone: normaliseMobile(phone), category, categoryLabel: label, message });
    }
  } else {
    if (message.length > LIMITS.messageMax) {
      errors.message = "Message must be 2,000 characters or fewer.";
    }
    const vehicle = str(raw, "vehicle").slice(0, LIMITS.short);
    const vehicleName = str(raw, "vehicleName").slice(0, LIMITS.short);
    if (!vehicle) errors.vehicle = "The vehicle reference is missing. Please open the vehicle page again.";
    if (Object.keys(errors).length === 0) {
      Object.assign(data, { name, email, phone: normaliseMobile(phone), message, vehicle, vehicleName });
    }
  }

  return { errors, data };
}

function sell(raw: Record<string, unknown>): ValidationResult {
  const errors: FieldErrors = {};
  const data: EnquiryData = {};
  const maxYear = new Date().getFullYear() + 1;

  const fullName = str(raw, "fullName");
  if (fullName.length < 2) errors.fullName = "Please enter your full name.";
  else if (fullName.length > LIMITS.name) errors.fullName = "Name must be 80 characters or fewer.";

  const mobile = str(raw, "mobile");
  if (!mobile) errors.mobile = "Please enter your mobile number.";
  else if (!isValidMobile(mobile)) errors.mobile = "Enter a valid 10-digit Indian mobile number.";

  const email = str(raw, "email");
  if (!email) errors.email = "Please enter your email address.";
  else if (!isValidEmail(email)) errors.email = "Enter a valid email address, such as name@example.com.";

  const brand = str(raw, "brand");
  if (brand.length < 2) errors.brand = "Please enter the car brand, such as Maruti Suzuki or Hyundai.";
  else if (brand.length > LIMITS.short) errors.brand = "Brand must be 120 characters or fewer.";

  const model = str(raw, "model");
  if (model.length < 1) errors.model = "Please enter the car model.";
  else if (model.length > LIMITS.short) errors.model = "Model must be 120 characters or fewer.";

  const year = str(raw, "year");
  const yearNum = Number(year);
  if (!year) errors.year = "Please enter the manufacturing year.";
  else if (!Number.isInteger(yearNum) || yearNum < 1980 || yearNum > maxYear) {
    errors.year = `Enter a year between 1980 and ${maxYear}.`;
  }

  const registrationLocation = str(raw, "registrationLocation");
  if (registrationLocation.length < 2) errors.registrationLocation = "Please enter the city or state where the car is registered.";
  else if (registrationLocation.length > LIMITS.name) errors.registrationLocation = "Keep this under 80 characters.";

  const km = str(raw, "km");
  const kmNum = Number(km);
  if (!km) errors.km = "Please enter the kilometres driven.";
  else if (!Number.isInteger(kmNum) || kmNum < 0 || kmNum > 1500000) {
    errors.km = "Enter kilometres as a whole number between 0 and 15,00,000.";
  }

  const fuel = str(raw, "fuel");
  if (!fuelOptions.includes(fuel as (typeof fuelOptions)[number])) errors.fuel = "Please select the fuel type.";

  const transmission = str(raw, "transmission");
  if (!transmissionOptions.includes(transmission as (typeof transmissionOptions)[number])) {
    errors.transmission = "Please select the transmission.";
  }

  const expectedPrice = str(raw, "expectedPrice");
  const priceNum = Number(expectedPrice.replace(/,/g, ""));
  if (expectedPrice && (!Number.isFinite(priceNum) || priceNum < 0 || priceNum > 100000000)) {
    errors.expectedPrice = "Enter an amount in rupees, or leave this blank if you are not sure.";
  }

  const additionalInfo = str(raw, "additionalInfo");
  if (additionalInfo.length > LIMITS.messageMax) {
    errors.additionalInfo = "Additional information must be 2,000 characters or fewer.";
  }

  if (Object.keys(errors).length === 0) {
    Object.assign(data, {
      fullName,
      mobile: normaliseMobile(mobile),
      email,
      brand,
      model,
      year: String(yearNum),
      registrationLocation,
      km: String(kmNum),
      fuel,
      transmission,
      expectedPrice: expectedPrice ? String(Math.round(priceNum)) : "",
      additionalInfo,
    });
  }

  return { errors, data };
}

export function validateEnquiry(kind: EnquiryKind, raw: Record<string, unknown>): ValidationResult {
  if (kind === "sell") return sell(raw);
  return contactOrVehicle(kind, raw);
}
