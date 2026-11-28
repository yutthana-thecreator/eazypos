-- EazyPOS — รูปสินค้า (Product.imageAt + ตาราง ProductImage)
-- สร้างจาก prisma migrate diff แล้วปรับให้รันซ้ำได้ · ตารางใหม่เปิด RLS + ถอนสิทธิ์ anon/authenticated ตาม 2026-11-28-app-role-rls.sql
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "imageAt" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "ProductImage" (
    "productId" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProductImage_pkey" PRIMARY KEY ("productId")
);
CREATE INDEX IF NOT EXISTS "ProductImage_shopId_idx" ON "ProductImage"("shopId");

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ProductImage_productId_fkey') THEN
    ALTER TABLE "ProductImage" ADD CONSTRAINT "ProductImage_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

ALTER TABLE public."ProductImage" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."ProductImage" FROM anon, authenticated;
