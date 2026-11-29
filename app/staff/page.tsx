import { prisma } from "@/lib/db";
import { requirePage } from "@/lib/context";
import { getLang } from "@/lib/i18n-server";
import { effectivePlan } from "@/lib/plans";
import StaffClient from "./StaffClient";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const ctx = await requirePage("admin");
  const staff = await prisma.staff.findMany({
    where: { shopId: ctx.shop.id },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, role: true, isActive: true },
  });
  return <StaffClient lang={await getLang()} staff={staff} maxStaff={effectivePlan(ctx.org).maxStaff} />;
}
