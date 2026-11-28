import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

// ล้างข้อมูลที่หมดประโยชน์ (Vercel Cron เรียกวันละครั้ง — ดู vercel.json)
//   - เซสชันที่หมดอายุแล้ว
//   - ตัวนับจำกัดความถี่ที่เก่ากว่า 2 วัน (ช่วงนับยาวสุด 1 ชม.)
// Vercel ส่ง header Authorization: Bearer <CRON_SECRET> ให้เองเมื่อเรียกจาก cron
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const [sessions, rates] = await Promise.all([
    prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } }),
    prisma.rateEvent.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 2 * 24 * 3600 * 1000) } } }),
  ]);
  return NextResponse.json({ ok: true, sessions: sessions.count, rateEvents: rates.count });
}
