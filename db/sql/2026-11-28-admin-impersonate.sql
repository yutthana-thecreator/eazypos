-- EazyPOS — แอดมินระบบเข้าจัดการแทนร้าน (Session.impersonatedBy) + บันทึกการกระทำของแอดมิน (AdminAuditLog)
-- สร้างจาก prisma migrate diff แล้วปรับให้รันซ้ำได้ · ตารางใหม่เปิด RLS + ถอนสิทธิ์ anon/authenticated ตาม 2026-11-28-app-role-rls.sql
ALTER TABLE "Session" ADD COLUMN IF NOT EXISTS "impersonatedBy" TEXT;

CREATE TABLE IF NOT EXISTS "AdminAuditLog" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "adminEmail" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "orgName" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "method" TEXT,
    "path" TEXT,
    CONSTRAINT "AdminAuditLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "AdminAuditLog_createdAt_idx" ON "AdminAuditLog"("createdAt");
CREATE INDEX IF NOT EXISTS "AdminAuditLog_orgId_idx" ON "AdminAuditLog"("orgId");

ALTER TABLE public."AdminAuditLog" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."AdminAuditLog" FROM anon, authenticated;
