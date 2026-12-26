import type { MetadataRoute } from "next";
import { SEO_EN, SEO_TH, SITE, langAlternates, toPath } from "@/lib/seo";

// sitemap.xml — เฉพาะหน้าที่เปิด public (โดเมนหลักคือ www — ezypos.co redirect มาที่นี่)
// หน้า SEO มาจาก lib/seo.ts · หน้าที่มีคู่ภาษาใส่ hreflang (alternates) ให้ด้วย
const LAST = new Date("2026-12-26");

export default function sitemap(): MetadataRoute.Sitemap {
  const page = (slug: string, priority: number): MetadataRoute.Sitemap[number] => {
    const alt = langAlternates(slug);
    return {
      url: SITE + toPath(slug), lastModified: LAST, changeFrequency: slug ? "monthly" : "weekly", priority,
      ...(alt ? { alternates: { languages: Object.fromEntries(Object.entries(alt).map(([k, v]) => [k, SITE + v])) } } : {}),
    };
  };
  return [
    page("", 1),
    ...SEO_TH.map(([s]) => page(s, 0.8)),
    ...SEO_EN.map(([s]) => page(s, s === "en" ? 0.9 : 0.7)),
    { url: `${SITE}/signup`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE}/login`, changeFrequency: "monthly", priority: 0.3 },
  ];
}
