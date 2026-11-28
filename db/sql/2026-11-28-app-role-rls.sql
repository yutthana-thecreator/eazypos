-- EazyPOS — บัญชีฐานข้อมูลของแอป + ปิด Data API ของ Supabase (รันแล้วที่ production 2026-11-28)
-- ไม่ใช่การเปลี่ยนสคีมาตาราง (ไม่อยู่ใน prisma/schema.prisma) จึงเขียน SQL ตรง
--
-- - แอปต่อฐานข้อมูลด้วย role eazypos_app (BYPASSRLS) ไม่ใช้ postgres
-- - เปิด RLS ทุกตารางแบบไม่มี policy + ถอนสิทธิ์ anon/authenticated
--   → anon key ของ Supabase อ่าน/เขียนข้อมูลร้านผ่าน REST API ไม่ได้ (แอปไม่ได้ใช้ Data API เลย)
-- - รหัสผ่านของ role ไม่อยู่ในไฟล์นี้ (อยู่ใน DATABASE_URL บน Vercel) · เปลี่ยนรหัส: ALTER ROLE eazypos_app PASSWORD '...'; แล้วแก้ env บน Vercel
-- - ตารางที่สร้างใหม่ภายหลังด้วย postgres ได้สิทธิ์ DML อัตโนมัติ (DEFAULT PRIVILEGES) แต่ต้องรันบล็อก RLS ซ้ำ
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'eazypos_app') THEN
    CREATE ROLE eazypos_app LOGIN BYPASSRLS PASSWORD 'ตั้งรหัสใหม่ที่นี่';
  END IF;
END $$;
GRANT USAGE ON SCHEMA public TO eazypos_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO eazypos_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO eazypos_app;
DO $$ DECLARE t text; BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
  END LOOP;
END $$;
