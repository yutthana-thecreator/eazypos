-- EazyPOS — ออเดอร์ QR แบบจ่ายก่อนส่งครัว (Shop.qrPayMode, Order.payIntent, Order.payClaimedAt)
-- สร้างจาก prisma migrate diff แล้วปรับให้รันซ้ำได้ · ไม่มีตารางใหม่ (RLS เดิมครอบคลุมแล้ว)
ALTER TABLE "Shop" ADD COLUMN IF NOT EXISTS "qrPayMode" TEXT NOT NULL DEFAULT 'later';
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "payIntent" TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "payClaimedAt" TIMESTAMP(3);
