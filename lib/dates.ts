// วันที่/เวลาแบบเวลาไทย (UTC+7 ไม่มี DST) — ร้านอยู่ไทย เซิร์ฟเวอร์อยู่ UTC
const BKK_OFFSET_MS = 7 * 3600 * 1000;

/** "YYYY-MM-DD" ตามเวลาไทย */
export function bkkDate(d: Date = new Date()): string {
  return new Date(d.getTime() + BKK_OFFSET_MS).toISOString().slice(0, 10);
}

/** "HH:mm" ตามเวลาไทย */
export function bkkTime(d: Date): string {
  return new Date(d.getTime() + BKK_OFFSET_MS).toISOString().slice(11, 16);
}

/** "DD/MM/YYYY HH:mm" ตามเวลาไทย */
export function bkkDateTime(d: Date): string {
  const [y, m, day] = bkkDate(d).split("-");
  return `${day}/${m}/${y} ${bkkTime(d)}`;
}

export function isValidYmd(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function addDays(ymd: string, n: number): string {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** วันแรกของเดือนของวันที่ที่ให้มา */
export function monthStart(ymd: string): string {
  return ymd.slice(0, 8) + "01";
}

/** อ่านช่วงวันที่จาก query — ค่าไม่ถูกต้องใช้วันนี้ · สลับให้ from ≤ to · จำกัดช่วงไม่เกิน maxDays */
export function readRange(from: unknown, to: unknown, maxDays = 366): { from: string; to: string } {
  const today = bkkDate();
  let f = isValidYmd(from) ? from : today;
  let t = isValidYmd(to) ? to : f;
  if (f > t) [f, t] = [t, f];
  if (addDays(f, maxDays) < t) f = addDays(t, -maxDays);
  return { from: f, to: t };
}
