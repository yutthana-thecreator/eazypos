import type { MetadataRoute } from "next";

// sitemap.xml — เฉพาะหน้าที่เปิด public (โดเมนหลักคือ www — ezypos.co redirect มาที่นี่)
const BASE = "https://www.ezypos.co";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${BASE}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/signup`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/login`, changeFrequency: "monthly", priority: 0.4 },
  ];
}
