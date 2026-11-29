import { prisma } from "@/lib/db";
import { requirePage } from "@/lib/context";
import { getLang } from "@/lib/i18n-server";
import { effectivePlan } from "@/lib/plans";
import SettingsClient from "./SettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const ctx = await requirePage("admin");
  const { shop } = ctx;
  const shops = await prisma.shop.findMany({ where: { orgId: ctx.org.id }, orderBy: { createdAt: "asc" }, select: { id: true, name: true } });
  return (
    <SettingsClient
      lang={await getLang()}
      shop={{
        id: shop.id, name: shop.name, shopType: shop.shopType, address: shop.address, phone: shop.phone, taxId: shop.taxId, promptpayId: shop.promptpayId,
        receiptFooter: shop.receiptFooter, paperWidth: shop.paperWidth, vatRate: shop.vatRate, useKitchen: shop.useKitchen, qrOrdering: shop.qrOrdering, qrPayMode: shop.qrPayMode, useQueue: shop.useQueue,
      }}
      shops={shops}
      maxShops={effectivePlan(ctx.org).maxShops}
    />
  );
}
