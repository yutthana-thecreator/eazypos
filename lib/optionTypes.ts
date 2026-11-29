// ตัวเลือกเสริมของเมนู — type + ตัวช่วยฝั่งหน้าจอ (client-safe) · ราคาจริงคำนวณที่เซิร์ฟเวอร์ (lib/options.ts)
import { round2 } from "./money";

export type OptItem = { id: string; name: string; nameEn: string; price: number };
export type OptGroup = { id: string; name: string; nameEn: string; required: boolean; maxSelect: number; options: OptItem[] };
export type OptChoice = { optionIds: string[]; text: string; extra: number };

/** ข้อความ + ราคาเพิ่มจากตัวเลือกที่ติ๊ก (ใช้แสดงผลในตะกร้า — ต้องตรงกับที่เซิร์ฟเวอร์คำนวณ) */
export function summarize(groups: OptGroup[], ids: string[], lang: "th" | "en"): OptChoice {
  const set = new Set(ids);
  const parts: string[] = [];
  let extra = 0;
  const picked: string[] = [];
  for (const g of groups) {
    for (const o of g.options) {
      if (!set.has(o.id)) continue;
      picked.push(o.id);
      extra += o.price;
      const n = lang === "en" && o.nameEn ? o.nameEn : o.name;
      parts.push(o.price > 0 ? `${n} +${o.price}` : n);
    }
  }
  return { optionIds: picked, text: parts.join(", "), extra: round2(extra) };
}

/** กลุ่มที่บังคับเลือกแต่ยังไม่ได้เลือก (ว่าง = ครบ) */
export function missingRequired(groups: OptGroup[], ids: string[]): OptGroup[] {
  const set = new Set(ids);
  return groups.filter((g) => g.required && !g.options.some((o) => set.has(o.id)));
}
