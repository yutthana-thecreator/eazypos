// รายชื่อหน้า SEO ทั้งหมด (ไทย/อังกฤษ) — ใช้ร่วมกันที่ sitemap, ลิงก์ท้ายหน้า, hreflang และภาษา <html> ใน layout
// เพิ่มหน้า SEO ใหม่: เพิ่มที่นี่ที่เดียว แล้ว sitemap/ลิงก์/hreflang ตามเอง (26 ธ.ค. 2026)
export const SITE = "https://www.ezypos.co";

/** [path ไม่มี / นำหน้า ("" = หน้าแรก), ชื่อลิงก์] */
export const SEO_TH: [string, string][] = [
  ["restaurant-pos", "POS ร้านอาหาร"],
  ["cafe-pos", "POS ร้านกาแฟ"],
  ["retail-pos", "โปรแกรมขายหน้าร้าน"],
  ["grocery-pos", "โปรแกรมขายของชำ"],
  ["qr-ordering", "สั่งอาหารผ่าน QR"],
  ["stock-program", "โปรแกรมสต๊อกสินค้า"],
  ["pos-app", "แอพ POS มือถือ"],
  ["free-pos", "POS ฟรี"],
  ["pos-price", "ระบบ POS ราคา"],
  ["how-to-choose-pos", "POS ตัวไหนดี"],
  ["what-is-pos", "ระบบ POS คืออะไร"],
  ["koh-tao", "POS เกาะเต่า"],
];

export const SEO_EN: [string, string][] = [
  ["en", "EzyPOS in English"],
  ["en/restaurant-pos", "Restaurant POS"],
  ["en/cafe-pos", "Café POS"],
  ["en/retail-pos", "Retail POS"],
  ["en/qr-ordering", "QR table ordering"],
  ["en/free-pos", "Free POS"],
  ["en/pos-system-thailand", "POS system price in Thailand"],
  ["koh-tao/en", "POS on Koh Tao"],
];

/** คู่หน้าไทย ↔ อังกฤษ (ใช้ทำ hreflang) */
const PAIRS: [string, string][] = [
  ["", "en"],
  ["restaurant-pos", "en/restaurant-pos"],
  ["cafe-pos", "en/cafe-pos"],
  ["retail-pos", "en/retail-pos"],
  ["qr-ordering", "en/qr-ordering"],
  ["free-pos", "en/free-pos"],
  ["pos-price", "en/pos-system-thailand"],
  ["koh-tao", "koh-tao/en"],
];

export const toPath = (slug: string) => (slug ? `/${slug}` : "/");

/** hreflang ของหน้า (path แบบ "/x") — ไม่มีคู่ = undefined */
export function langAlternates(slug: string): Record<string, string> | undefined {
  const pair = PAIRS.find(([th, en]) => th === slug || en === slug);
  if (!pair) return undefined;
  return { th: toPath(pair[0]), en: toPath(pair[1]), "x-default": toPath(pair[0]) };
}

const TH_PATHS = new Set(SEO_TH.map(([s]) => toPath(s)));
const EN_PATHS = new Set(SEO_EN.map(([s]) => toPath(s)));

/** ภาษาที่หน้า SEO ต้องแสดงเสมอ (ไม่ตาม cookie) · null = ไม่ใช่หน้า SEO ใช้ภาษาตาม cookie */
export function fixedLangFor(pathname: string): "th" | "en" | null {
  if (EN_PATHS.has(pathname)) return "en";
  if (TH_PATHS.has(pathname)) return "th";
  return null;
}
