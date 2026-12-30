"use client";

import { useEffect, useRef } from "react";
import type { FormPhase } from "./useEnquiry";

// Optional Cloudflare Turnstile widget. It renders only when
// NEXT_PUBLIC_TURNSTILE_SITE_KEY is set at build time; otherwise the forms work
// exactly as before and no third-party script is loaded.
// Server-side verification activates only when TURNSTILE_SECRET_KEY is set on the server.
// Configure both keys (or neither) for a deployment.

type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      callback: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: () => void;
    },
  ) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
const SCRIPT_ID = "cf-turnstile-script";
let scriptPromise: Promise<void> | null = null;

function loadTurnstileScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Turnstile script failed")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Turnstile script failed"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export function TurnstileField({ phase }: { phase: FormPhase }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const tokenRef = useRef<HTMLInputElement>(null);
  const widgetIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!SITE_KEY) return;
    let cancelled = false;
    loadTurnstileScript()
      .then(() => {
        if (cancelled || widgetIdRef.current || !containerRef.current || !window.turnstile) return;
        widgetIdRef.current = window.turnstile.render(containerRef.current, {
          sitekey: SITE_KEY,
          callback: (token: string) => {
            if (tokenRef.current) tokenRef.current.value = token;
          },
          "expired-callback": () => {
            if (tokenRef.current) tokenRef.current.value = "";
          },
          "error-callback": () => {
            if (tokenRef.current) tokenRef.current.value = "";
          },
        });
      })
      .catch(() => {
        // Script blocked or offline: the field stays empty and the server responds with a clear message.
      });
    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // Widget already removed.
        }
      }
      widgetIdRef.current = null;
    };
  }, []);

  // Tokens are single-use. After a failed or completed attempt, reset the widget.
  useEffect(() => {
    if (phase === "error" || phase === "not-configured" || phase === "delivered") {
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.reset(widgetIdRef.current);
        } catch {
          // Ignore reset errors.
        }
      }
      if (tokenRef.current) tokenRef.current.value = "";
    }
  }, [phase]);

  if (!SITE_KEY) return null;

  return (
    <div className="turnstile-field">
      <div ref={containerRef} />
      <input ref={tokenRef} type="hidden" name="cf-turnstile-response" defaultValue="" />
    </div>
  );
}
