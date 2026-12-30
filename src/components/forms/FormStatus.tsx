import Link from "next/link";
import { siteConfig } from "@/data/site";
import type { FormPhase } from "./useEnquiry";

type FormStatusProps = {
  phase: FormPhase;
  message?: string;
  kind: "contact" | "vehicle" | "sell";
};

export function FormStatus({ phase, message, kind }: FormStatusProps) {
  if (phase === "idle" || phase === "submitting") return null;

  if (phase === "delivered") {
    return (
      <div className="form-status form-status--success" role="status">
        <strong>Enquiry sent.</strong>
        Thank you. Your enquiry has reached the {siteConfig.name} team. We will contact you on the phone number or email you
        shared.
      </div>
    );
  }

  if (phase === "not-configured") {
    return (
      <div className="form-status form-status--info" role="status">
        <strong>Online delivery is not active yet.</strong>
        Your details passed validation, but nothing was sent because online enquiry delivery is not connected on this website yet.{" "}
        {kind === "contact" ? (
          <>Please try again later or call us using the number listed on this page.</>
        ) : (
          <>
            In the meantime, please <Link href="/contact">use the contact details on our Contact page</Link> to reach us.
          </>
        )}
      </div>
    );
  }

  return (
    <div className="form-status form-status--error" role="alert">
      <strong>We could not submit the form.</strong>
      {message || "Please check your details and try again."}
    </div>
  );
}
