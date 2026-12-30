import Link from "next/link";
import { siteConfig } from "@/data/site";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className={`logo${light ? " logo--light" : ""}`} aria-label={`${siteConfig.name} – Home`}>
      <svg className="logo__mark" viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="10" fill="#F36B32" />
        <path
          d="M19 47V17h14.4c6.7 0 10.9 3.7 10.9 9.7 0 4.6-2.5 7.9-6.7 9.1L45.2 47h-8.1l-6.2-8.1h-5.1V47H19zm6.8-14.1h7c3 0 4.8-1.4 4.8-4s-1.8-4-4.8-4h-7v8z"
          fill="#17191D"
        />
      </svg>
      <span className="logo__word">{siteConfig.name}</span>
    </Link>
  );
}
