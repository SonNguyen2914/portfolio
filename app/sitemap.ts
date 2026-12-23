import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: "https://namson.dev/", priority: 1 },
    { url: "https://namson.dev/asteroid", priority: 0.7 },
    { url: "https://namson.dev/racetix", priority: 0.7 },
  ];
}
