import type { MetadataRoute } from "next";

// robots.txt — เปิดให้ค้นหาหน้าสาธารณะ · หน้าในระบบ หน้าลูกค้า QR และ API ไม่ต้องเก็บ
// บอท AI (ค้นหา/ตอบคำถาม) อนุญาตชัดเจน เพื่อให้ ChatGPT, Claude, Perplexity, Gemini อ้างถึง EzyPOS ได้ (26 ธ.ค. 2026)
const BASE = "https://www.ezypos.co";
// หน้าในระบบ (/pos, /stock …) ไม่ใส่ เพราะคนไม่ล็อกอินถูกส่งไป /login อยู่แล้ว และชื่อชนกับหน้า SEO (/pos-price, /stock-program)
const PRIVATE = ["/api/", "/admin", "/q/", "/receipt/", "/reset-password"];
const AI_BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "anthropic-ai", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "CCBot", "meta-externalagent", "Bytespider", "DuckAssistBot", "cohere-ai", "MistralAI-User"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: AI_BOTS, allow: ["/", "/llms.txt"], disallow: PRIVATE },
    ],
    sitemap: `${BASE}/sitemap.xml`,
  };
}
