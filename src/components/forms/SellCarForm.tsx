"use client";

import Link from "next/link";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { fuelOptions, transmissionOptions } from "@/data/vehicles";
import { LIMITS } from "@/lib/validation";
import { FormStatus } from "./FormStatus";
import { Field, describedBy } from "./Field";
import { TurnstileField } from "./TurnstileField";
import { useEnquiry } from "./useEnquiry";

type Values = {
  fullName: string;
  mobile: string;
  email: string;
  brand: string;
  model: string;
  year: string;
  registrationLocation: string;
  km: string;
  fuel: string;
  transmission: string;
  expectedPrice: string;
  additionalInfo: string;
};

const initialValues: Values = {
  fullName: "",
  mobile: "",
  email: "",
  brand: "",
  model: "",
  year: "",
  registrationLocation: "",
  km: "",
  fuel: "",
  transmission: "",
  expectedPrice: "",
  additionalInfo: "",
};

function formatFileSize(bytes: number): string {
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function SellCarForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const { phase, errors, message, submit, clearError, resetPhase } = useEnquiry("sell", formRef);
  const [values, setValues] = useState<Values>(initialValues);
  const [photos, setPhotos] = useState<File[]>([]);
  const [photosError, setPhotosError] = useState("");

  const maxYear = new Date().getFullYear() + 1;
  const years = Array.from({ length: maxYear - 1989 }, (_, index) => maxYear - index);

  const update =
    (key: keyof Values) =>
    (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const { value } = event.target;
      setValues((previous) => ({ ...previous, [key]: value }));
      clearError(key);
      if (phase === "error" || phase === "not-configured") resetPhase();
    };

  const onFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const selected = Array.from(input.files ?? []);
    if (selected.length === 0) return;

    const next = [...photos];
    let nextError = "";
    for (const file of selected) {
      if (next.length >= LIMITS.photos) {
        nextError = `You can add up to ${LIMITS.photos} photos.`;
        break;
      }
      if (!(LIMITS.photoTypes as readonly string[]).includes(file.type)) {
        nextError = `"${file.name}" is not a supported image. Use JPG, PNG or WebP.`;
        continue;
      }
      if (file.size > LIMITS.photoSize) {
        nextError = `"${file.name}" is larger than 5 MB. Please choose a smaller photo.`;
        continue;
      }
      if (next.some((item) => item.name === file.name && item.size === file.size)) continue;
      next.push(file);
    }
    setPhotos(next);
    setPhotosError(nextError);
    clearError("photos");
    input.value = "";
  };

  const removePhoto = (index: number) => {
    setPhotos((previous) => previous.filter((_, itemIndex) => itemIndex !== index));
    setPhotosError("");
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (phase === "submitting") return;
    const form = event.currentTarget;
    const delivered = await submit(form, { photos });
    if (delivered) {
      setValues(initialValues);
      setPhotos([]);
      setPhotosError("");
      form.reset();
    }
  };

  const photoError = photosError || errors.photos;

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate>
      <div className="form-grid form-grid--2">
        <Field id="sell-fullName" label="Full Name" required error={errors.fullName}>
          <input
            id="sell-fullName"
            name="fullName"
            type="text"
            className="input"
            autoComplete="name"
            placeholder="Your full name"
            value={values.fullName}
            onChange={update("fullName")}
            required
            aria-invalid={errors.fullName ? true : undefined}
            aria-describedby={describedBy("sell-fullName", errors.fullName)}
          />
        </Field>

        <Field id="sell-mobile" label="Mobile Number" required error={errors.mobile}>
          <input
            id="sell-mobile"
            name="mobile"
            type="tel"
            className="input"
            autoComplete="tel"
            inputMode="tel"
            placeholder="10-digit mobile number"
            value={values.mobile}
            onChange={update("mobile")}
            required
            aria-invalid={errors.mobile ? true : undefined}
            aria-describedby={describedBy("sell-mobile", errors.mobile)}
          />
        </Field>

        <Field id="sell-email" label="Email" required error={errors.email} className="field--wide">
          <input
            id="sell-email"
            name="email"
            type="email"
            className="input"
            autoComplete="email"
            placeholder="name@example.com"
            value={values.email}
            onChange={update("email")}
            required
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={describedBy("sell-email", errors.email)}
          />
        </Field>

        <Field id="sell-brand" label="Car Brand" required error={errors.brand}>
          <input
            id="sell-brand"
            name="brand"
            type="text"
            className="input"
            placeholder="e.g. Maruti Suzuki"
            value={values.brand}
            onChange={update("brand")}
            required
            aria-invalid={errors.brand ? true : undefined}
            aria-describedby={describedBy("sell-brand", errors.brand)}
          />
        </Field>

        <Field id="sell-model" label="Car Model" required error={errors.model}>
          <input
            id="sell-model"
            name="model"
            type="text"
            className="input"
            placeholder="e.g. Baleno Zeta"
            value={values.model}
            onChange={update("model")}
            required
            aria-invalid={errors.model ? true : undefined}
            aria-describedby={describedBy("sell-model", errors.model)}
          />
        </Field>

        <Field id="sell-year" label="Manufacturing Year" required error={errors.year}>
          <select
            id="sell-year"
            name="year"
            className="select"
            value={values.year}
            onChange={update("year")}
            required
            aria-invalid={errors.year ? true : undefined}
            aria-describedby={describedBy("sell-year", errors.year)}
          >
            <option value="">Select year</option>
            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </Field>

        <Field id="sell-registrationLocation" label="Registration Location" required error={errors.registrationLocation}>
          <input
            id="sell-registrationLocation"
            name="registrationLocation"
            type="text"
            className="input"
            placeholder="City or state, e.g. Pune, Maharashtra"
            value={values.registrationLocation}
            onChange={update("registrationLocation")}
            required
            aria-invalid={errors.registrationLocation ? true : undefined}
            aria-describedby={describedBy("sell-registrationLocation", errors.registrationLocation)}
          />
        </Field>

        <Field id="sell-km" label="Kilometres Driven" required error={errors.km}>
          <input
            id="sell-km"
            name="km"
            type="number"
            className="input"
            inputMode="numeric"
            min={0}
            max={1500000}
            step={1}
            placeholder="e.g. 35000"
            value={values.km}
            onChange={update("km")}
            required
            aria-invalid={errors.km ? true : undefined}
            aria-describedby={describedBy("sell-km", errors.km)}
          />
        </Field>

        <Field id="sell-fuel" label="Fuel Type" required error={errors.fuel}>
          <select
            id="sell-fuel"
            name="fuel"
            className="select"
            value={values.fuel}
            onChange={update("fuel")}
            required
            aria-invalid={errors.fuel ? true : undefined}
            aria-describedby={describedBy("sell-fuel", errors.fuel)}
          >
            <option value="">Select fuel type</option>
            {fuelOptions.map((fuel) => (
              <option key={fuel} value={fuel}>
                {fuel}
              </option>
            ))}
          </select>
        </Field>

        <Field id="sell-transmission" label="Transmission" required error={errors.transmission}>
          <select
            id="sell-transmission"
            name="transmission"
            className="select"
            value={values.transmission}
            onChange={update("transmission")}
            required
            aria-invalid={errors.transmission ? true : undefined}
            aria-describedby={describedBy("sell-transmission", errors.transmission)}
          >
            <option value="">Select transmission</option>
            {transmissionOptions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </Field>

        <Field
          id="sell-expectedPrice"
          label="Expected Selling Price"
          optional
          error={errors.expectedPrice}
          hint="Enter an amount in rupees. Leave blank if you are not sure."
        >
          <input
            id="sell-expectedPrice"
            name="expectedPrice"
            type="number"
            className="input"
            inputMode="numeric"
            min={0}
            step={1000}
            placeholder="e.g. 650000"
            value={values.expectedPrice}
            onChange={update("expectedPrice")}
            aria-invalid={errors.expectedPrice ? true : undefined}
            aria-describedby={describedBy("sell-expectedPrice", errors.expectedPrice, "hint")}
          />
        </Field>
      </div>

      <Field id="sell-additionalInfo" label="Additional Information" optional error={errors.additionalInfo} className="form-row">
        <textarea
          id="sell-additionalInfo"
          name="additionalInfo"
          className="textarea"
          rows={4}
          placeholder="Ownership, service history, condition, insurance or anything else we should know."
          value={values.additionalInfo}
          onChange={update("additionalInfo")}
          aria-invalid={errors.additionalInfo ? true : undefined}
          aria-describedby={describedBy("sell-additionalInfo", errors.additionalInfo)}
        />
      </Field>

      <div className={`field form-row${photoError ? " field--error" : ""}`}>
        <label className="field__label" htmlFor="sell-photos">
          Vehicle Photographs <span className="field__optional">(optional)</span>
        </label>
        <div className="upload-box">
          <input
            id="sell-photos"
            name="photos"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={onFiles}
            aria-invalid={photoError ? true : undefined}
            aria-describedby={photoError ? "sell-photos-error" : "sell-photos-hint"}
          />
        </div>
        <p className="field__hint" id="sell-photos-hint">
          Add up to {LIMITS.photos} photos in JPG, PNG or WebP format, 5 MB each or smaller. Clear photos of the front,
          rear, sides and interior help us understand your car.
        </p>
        {photoError ? (
          <p className="field__error" id="sell-photos-error" role="alert">
            {photoError}
          </p>
        ) : null}
        {photos.length > 0 ? (
          <ul className="upload-list">
            {photos.map((file, index) => (
              <li key={`${file.name}-${file.size}`}>
                <span>
                  {file.name} · {formatFileSize(file.size)}
                </span>
                <button type="button" onClick={() => removePhoto(index)} aria-label={`Remove ${file.name}`}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <TurnstileField phase={phase} />

      <div className="hp-field" aria-hidden="true">
        <label htmlFor="sell-website">Website</label>
        <input id="sell-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn--primary btn--lg" disabled={phase === "submitting"}>
          {phase === "submitting" ? "Submitting…" : "Submit Car Details"}
        </button>
        <p className="form-note">
          Submitting this form does not commit you to sell. Read our{" "}
          <Link href="/legal/privacy-policy">Privacy Policy</Link>.
        </p>
      </div>

      <FormStatus phase={phase} message={message} kind="sell" />
    </form>
  );
}
