-- EazyPOS — ประเภทร้านคาเฟ่ + เลขคิวรายวัน + ตัวเลือกเสริมของเมนู
-- สร้างจาก prisma migrate diff แล้วปรับให้รันซ้ำได้ · ตารางใหม่เปิด RLS + ถอนสิทธิ์ anon/authenticated ตาม 2026-11-28-app-role-rls.sql
-- (shopType = 'cafe' ไม่ต้องแก้สคีมา — คอลัมน์เป็น TEXT อยู่แล้ว)
ALTER TABLE "Shop" ADD COLUMN IF NOT EXISTS "queueDate" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Shop" ADD COLUMN IF NOT EXISTS "queueSeq" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Shop" ADD COLUMN IF NOT EXISTS "useQueue" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "queueNo" INTEGER;
ALTER TABLE "OrderItem" ADD COLUMN IF NOT EXISTS "options" TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS "OptionGroup" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL DEFAULT '',
    "required" BOOLEAN NOT NULL DEFAULT false,
    "maxSelect" INTEGER NOT NULL DEFAULT 1,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OptionGroup_pkey" PRIMARY KEY ("id")
);
CREATE TABLE IF NOT EXISTS "Option" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL DEFAULT '',
    "price" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "Option_pkey" PRIMARY KEY ("id")
);
CREATE TABLE IF NOT EXISTS "ProductOptionGroup" (
    "productId" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "ProductOptionGroup_pkey" PRIMARY KEY ("productId","groupId")
);
CREATE INDEX IF NOT EXISTS "OptionGroup_shopId_sortOrder_idx" ON "OptionGroup"("shopId", "sortOrder");
CREATE INDEX IF NOT EXISTS "Option_groupId_sortOrder_idx" ON "Option"("groupId", "sortOrder");
CREATE INDEX IF NOT EXISTS "ProductOptionGroup_groupId_idx" ON "ProductOptionGroup"("groupId");

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'OptionGroup_shopId_fkey') THEN
    ALTER TABLE "OptionGroup" ADD CONSTRAINT "OptionGroup_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Option_groupId_fkey') THEN
    ALTER TABLE "Option" ADD CONSTRAINT "Option_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "OptionGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProductOptionGroup_productId_fkey') THEN
    ALTER TABLE "ProductOptionGroup" ADD CONSTRAINT "ProductOptionGroup_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProductOptionGroup_groupId_fkey') THEN
    ALTER TABLE "ProductOptionGroup" ADD CONSTRAINT "ProductOptionGroup_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "OptionGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

ALTER TABLE public."OptionGroup" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Option" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ProductOptionGroup" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."OptionGroup" FROM anon, authenticated;
REVOKE ALL ON public."Option" FROM anon, authenticated;
REVOKE ALL ON public."ProductOptionGroup" FROM anon, authenticated;
