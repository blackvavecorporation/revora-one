"use client";

import { useCallback, useState, type RefObject } from "react";
import { submitEnquiry } from "@/lib/enquiry-client";
import type { EnquiryKind, FieldErrors } from "@/lib/validation";

export type FormPhase = "idle" | "submitting" | "delivered" | "not-configured" | "error";

type SubmitExtras = { photos?: File[] };

/**
 * Shared submit flow for every enquiry form.
 * It posts to /api/enquiry and never claims success unless the server reports
 * that the enquiry was actually delivered.
 */
export function useEnquiry(kind: EnquiryKind, formRef: RefObject<HTMLFormElement | null>) {
  const [phase, setPhase] = useState<FormPhase>("idle");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");

  const clearError = useCallback((name: string) => {
    setErrors((previous) => {
      if (!(name in previous)) return previous;
      const next = { ...previous };
      delete next[name];
      return next;
    });
  }, []);

  const submit = useCallback(
    async (form: HTMLFormElement, extras?: SubmitExtras): Promise<boolean> => {
      const formData = new FormData(form);
      formData.set("kind", kind);
      if (extras?.photos) {
        for (const photo of extras.photos) formData.append("photos", photo, photo.name);
      }
      setPhase("submitting");
      setErrors({});
      setMessage("");

      const result = await submitEnquiry(formData);

      if (result.status === "delivered") {
        setPhase("delivered");
        return true;
      }
      if (result.status === "not-configured") {
        setPhase("not-configured");
        return false;
      }
      if (result.status === "invalid") {
        setErrors(result.errors);
        setMessage("Please check the highlighted fields and try again.");
        setPhase("error");
        requestAnimationFrame(() => {
          const firstInvalid = form.querySelector<HTMLElement>('[aria-invalid="true"]');
          if (firstInvalid) {
            firstInvalid.focus();
            firstInvalid.scrollIntoView({ block: "center", behavior: "smooth" });
          }
        });
        return false;
      }
      setMessage(result.message);
      setPhase("error");
      return false;
    },
    [kind],
  );

  const resetPhase = useCallback(() => {
    setPhase("idle");
    setMessage("");
  }, []);

  return { phase, errors, message, submit, clearError, resetPhase, formRef };
}
