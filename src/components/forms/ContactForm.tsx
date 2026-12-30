"use client";

import Link from "next/link";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { enquiryCategories } from "@/data/site";
import { FormStatus } from "./FormStatus";
import { Field, describedBy } from "./Field";
import { TurnstileField } from "./TurnstileField";
import { useEnquiry } from "./useEnquiry";

type Values = {
  name: string;
  email: string;
  phone: string;
  category: string;
  message: string;
};

export function ContactForm({ defaultCategory = "" }: { defaultCategory?: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const { phase, errors, message, submit, clearError, resetPhase } = useEnquiry("contact", formRef);

  const initialValues: Values = { name: "", email: "", phone: "", category: defaultCategory, message: "" };
  const [values, setValues] = useState<Values>(initialValues);

  const update =
    (key: keyof Values) =>
    (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const { value } = event.target;
      setValues((previous) => ({ ...previous, [key]: value }));
      clearError(key);
      if (phase === "error" || phase === "not-configured") resetPhase();
    };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (phase === "submitting") return;
    const form = event.currentTarget;
    const delivered = await submit(form);
    if (delivered) {
      setValues(initialValues);
      form.reset();
    }
  };

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate>
      <div className="form-grid form-grid--2">
        <Field id="contact-name" label="Name" required error={errors.name}>
          <input
            id="contact-name"
            name="name"
            type="text"
            className="input"
            autoComplete="name"
            placeholder="Your full name"
            value={values.name}
            onChange={update("name")}
            required
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={describedBy("contact-name", errors.name)}
          />
        </Field>

        <Field id="contact-email" label="Email" required error={errors.email}>
          <input
            id="contact-email"
            name="email"
            type="email"
            className="input"
            autoComplete="email"
            placeholder="name@example.com"
            value={values.email}
            onChange={update("email")}
            required
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={describedBy("contact-email", errors.email)}
          />
        </Field>

        <Field id="contact-phone" label="Phone" required error={errors.phone}>
          <input
            id="contact-phone"
            name="phone"
            type="tel"
            className="input"
            autoComplete="tel"
            inputMode="tel"
            placeholder="10-digit mobile number"
            value={values.phone}
            onChange={update("phone")}
            required
            aria-invalid={errors.phone ? true : undefined}
            aria-describedby={describedBy("contact-phone", errors.phone)}
          />
        </Field>

        <Field id="contact-category" label="Enquiry Category" required error={errors.category}>
          <select
            id="contact-category"
            name="category"
            className="select"
            value={values.category}
            onChange={update("category")}
            required
            aria-invalid={errors.category ? true : undefined}
            aria-describedby={describedBy("contact-category", errors.category)}
          >
            <option value="">Select a category</option>
            {enquiryCategories.map((category) => (
              <option key={category.value} value={category.value}>
                {category.label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field id="contact-message" label="Message" required error={errors.message} className="form-row">
        <textarea
          id="contact-message"
          name="message"
          className="textarea"
          rows={5}
          placeholder="Tell us how we can help. Include the car you are interested in, if any."
          value={values.message}
          onChange={update("message")}
          required
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={describedBy("contact-message", errors.message)}
        />
      </Field>

      <TurnstileField phase={phase} />

      <div className="hp-field" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn--primary" disabled={phase === "submitting"}>
          {phase === "submitting" ? "Sending…" : "Send Enquiry"}
        </button>
        <p className="form-note">
          We use your details only to respond to this enquiry. Read our{" "}
          <Link href="/legal/privacy-policy">Privacy Policy</Link>.
        </p>
      </div>

      <FormStatus phase={phase} message={message} kind="contact" />
    </form>
  );
}
