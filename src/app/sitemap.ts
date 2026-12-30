import type { MetadataRoute } from "next";
import { legalDocs } from "@/data/legal";
import { siteConfig } from "@/data/site";
import { vehicles } from "@/data/vehicles";

type ChangeFrequency = "weekly" | "monthly" | "yearly";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteConfig.url;
  const now = new Date();

  const staticRoutes: { path: string; priority: number; changeFrequency: ChangeFrequency }[] = [
    { path: "", priority: 1, changeFrequency: "weekly" },
    { path: "/buy-cars", priority: 0.9, changeFrequency: "weekly" },
    { path: "/sell-your-car", priority: 0.9, changeFrequency: "monthly" },
    { path: "/services", priority: 0.8, changeFrequency: "monthly" },
    { path: "/about", priority: 0.6, changeFrequency: "monthly" },
    { path: "/contact", priority: 0.7, changeFrequency: "monthly" },
    { path: "/legal", priority: 0.3, changeFrequency: "yearly" },
  ];

  return [
    ...staticRoutes.map((route) => ({
      url: `${base}${route.path}`,
      lastModified: now,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    })),
    ...vehicles.map((vehicle) => ({
      url: `${base}/buy-cars/${vehicle.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...legalDocs.map((doc) => ({
      url: `${base}/legal/${doc.slug}`,
      lastModified: now,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    })),
  ];
}
