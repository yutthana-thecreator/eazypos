import QRCode from "qrcode";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { requirePage } from "@/lib/context";
import { getLang } from "@/lib/i18n-server";
import { effectivePlan } from "@/lib/plans";
import TablesClient from "./TablesClient";

export const dynamic = "force-dynamic";

export default async function TablesPage() {
  const ctx = await requirePage("manage");
  const { shop } = ctx;
  const tables = await prisma.diningTable.findMany({ where: { shopId: shop.id }, orderBy: { sortOrder: "asc" } });

  // ลิงก์ในป้าย QR ใช้โดเมนจริงของระบบ (NEXT_PUBLIC_APP_URL) · ไม่ตั้งไว้ = ใช้โดเมนที่เปิดอยู่ตอนนี้
  const h = await headers();
  const base = (process.env.NEXT_PUBLIC_APP_URL || `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`).replace(/\/$/, "");
  const rows = await Promise.all(
    tables.map(async (t) => {
      const url = `${base}/q/${t.token}`;
      return { id: t.id, name: t.name, active: t.active, url, qr: await QRCode.toDataURL(url, { width: 380, margin: 1, errorCorrectionLevel: "M" }) };
    }),
  );
  return <TablesClient lang={await getLang()} shopName={shop.name} qrOrdering={shop.qrOrdering} maxTables={effectivePlan(ctx.org).maxTables} tables={rows} />;
}
