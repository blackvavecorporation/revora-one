"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { FormStatus } from "./FormStatus";
import { Field, describedBy } from "./Field";
import { TurnstileField } from "./TurnstileField";
import { useEnquiry } from "./useEnquiry";

type Values = { name: string; phone: string; email: string; message: string };

const initialValues: Values = { name: "", phone: "", email: "", message: "" };

export function VehicleEnquiryForm({ vehicleSlug, vehicleName }: { vehicleSlug: string; vehicleName: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const { phase, errors, message, submit, clearError, resetPhase } = useEnquiry("vehicle", formRef);
  const [values, setValues] = useState<Values>(initialValues);

  const update =
    (key: keyof Values) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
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
      <input type="hidden" name="vehicle" value={vehicleSlug} />
      <input type="hidden" name="vehicleName" value={vehicleName} />
      {errors.vehicle ? (
        <p className="field__error" role="alert">
          {errors.vehicle}
        </p>
      ) : null}

      <Field id="vehicle-name" label="Full Name" required error={errors.name}>
        <input
          id="vehicle-name"
          name="name"
          type="text"
          className="input"
          autoComplete="name"
          placeholder="Your full name"
          value={values.name}
          onChange={update("name")}
          required
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={describedBy("vehicle-name", errors.name)}
        />
      </Field>

      <Field id="vehicle-phone" label="Mobile Number" required error={errors.phone}>
        <input
          id="vehicle-phone"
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
          aria-describedby={describedBy("vehicle-phone", errors.phone)}
        />
      </Field>

      <Field id="vehicle-email" label="Email" required error={errors.email}>
        <input
          id="vehicle-email"
          name="email"
          type="email"
          className="input"
          autoComplete="email"
          placeholder="name@example.com"
          value={values.email}
          onChange={update("email")}
          required
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={describedBy("vehicle-email", errors.email)}
        />
      </Field>

      <Field id="vehicle-message" label="Message" optional error={errors.message}>
        <textarea
          id="vehicle-message"
          name="message"
          className="textarea"
          rows={3}
          placeholder="Anything you would like to know about this car?"
          value={values.message}
          onChange={update("message")}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={describedBy("vehicle-message", errors.message)}
        />
      </Field>

      <TurnstileField phase={phase} />

      <div className="hp-field" aria-hidden="true">
        <label htmlFor="vehicle-website">Website</label>
        <input id="vehicle-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <button type="submit" className="btn btn--primary btn--block" disabled={phase === "submitting"}>
        {phase === "submitting" ? "Sending…" : "Send Enquiry"}
      </button>

      <FormStatus phase={phase} message={message} kind="vehicle" />
    </form>
  );
}
