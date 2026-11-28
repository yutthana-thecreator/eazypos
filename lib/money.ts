/** ปัดเป็นทศนิยม 2 ตำแหน่ง (เงินเก็บเป็น Float — ต้องปัดทุกครั้งที่คำนวณ กันเศษ 0.1+0.2) */
export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** แสดงจำนวนเงินบาท — ไม่มีเศษไม่โชว์ทศนิยม · มีเศษโชว์ 2 ตำแหน่ง */
export function fmtBaht(n: number): string {
  const v = round2(Number(n) || 0);
  const hasFraction = Math.abs(v % 1) > 0.001;
  return (
    "฿" +
    v.toLocaleString("th-TH", { minimumFractionDigits: hasFraction ? 2 : 0, maximumFractionDigits: 2 })
  );
}

/** อ่านตัวเลขเงินจาก input — คืน null ถ้าไม่ใช่ตัวเลข ติดลบ หรือเกินเพดาน */
export function parseMoney(v: unknown, max = 10_000_000): number | null {
  const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/,/g, "").trim());
  if (!Number.isFinite(n) || n < 0 || n > max) return null;
  return round2(n);
}
