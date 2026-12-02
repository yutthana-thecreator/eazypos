import type { MetadataRoute } from "next";

// robots.txt — เปิดให้ค้นหาเฉพาะหน้าแรก/สมัคร/ล็อกอิน · หน้าในระบบ หน้าลูกค้า QR และ API ไม่ต้องเก็บ
const BASE = "https://www.ezypos.co";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: ["/", "/signup", "/login"], disallow: ["/api/", "/admin", "/q/", "/receipt/"] }],
    sitemap: `${BASE}/sitemap.xml`,
  };
}
