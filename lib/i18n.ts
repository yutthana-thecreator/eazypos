// i18n เบา ๆ — เขียนข้อความสองภาษาคู่กันตรงจุดที่ใช้: const L = makeL(lang); L("ขาย", "Sell")
// (client-safe · getLang อยู่ที่ i18n-server.ts)
export type Lang = "th" | "en";

export function makeL(lang: Lang) {
  return (th: string, en: string): string => (lang === "en" ? en : th);
}

/** ชื่อสินค้า/หมวดตามภาษา — ไม่มีชื่ออังกฤษใช้ชื่อไทย */
export function pickName(o: { name: string; nameEn?: string | null }, lang: Lang): string {
  return lang === "en" && o.nameEn ? o.nameEn : o.name;
}
