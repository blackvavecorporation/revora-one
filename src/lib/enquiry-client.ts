// Client-side helper that talks to /api/enquiry and turns the response into a clear result.

import type { FieldErrors } from "./validation";

export type SubmitResult =
  | { status: "delivered" }
  | { status: "not-configured" }
  | { status: "invalid"; errors: FieldErrors }
  | { status: "error"; message: string };

type ApiBody = {
  ok?: boolean;
  delivered?: boolean;
  errors?: FieldErrors;
  message?: string;
};

export async function submitEnquiry(formData: FormData): Promise<SubmitResult> {
  let response: Response;
  try {
    response = await fetch("/api/enquiry", {
      method: "POST",
      body: formData,
      headers: { Accept: "application/json" },
    });
  } catch {
    return {
      status: "error",
      message: "We could not reach the server. Check your connection and try again.",
    };
  }

  let body: ApiBody = {};
  try {
    body = (await response.json()) as ApiBody;
  } catch {
    // Non-JSON response; handled below.
  }

  if (response.ok && body.ok) {
    return body.delivered ? { status: "delivered" } : { status: "not-configured" };
  }
  if (response.status === 422 && body.errors && Object.keys(body.errors).length > 0) {
    return { status: "invalid", errors: body.errors };
  }
  return {
    status: "error",
    message: body.message ?? "Something went wrong while submitting the form. Please try again.",
  };
}
