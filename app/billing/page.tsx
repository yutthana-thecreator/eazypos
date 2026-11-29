import { prisma } from "@/lib/db";
import { requirePage } from "@/lib/context";
import { bkkDate } from "@/lib/dates";
import { getLang } from "@/lib/i18n-server";
import { daysLeft, PLANS, PLAN_IDS, subscriptionState, YEARLY_MONTHS_CHARGED } from "@/lib/plans";
import { ordersThisMonth } from "@/lib/http";
import { platformPromptpayId, validPromptpayId } from "@/lib/promptpay";
import BillingClient from "./BillingClient";

export const dynamic = "force-dynamic";

export default async function BillingPage() {
  // allowInactive: แพ็กหมดอายุต้องเข้าหน้านี้ได้เพื่อจ่ายต่ออายุ · พนักงาน (ไม่ใช่เจ้าของ) เห็นเฉพาะข้อความแจ้ง
  const ctx = await requirePage(undefined, { allowInactive: true });
  const { org } = ctx;
  const [pending, history] = await Promise.all([
    prisma.paymentRequest.findFirst({ where: { orgId: org.id, status: "pending" }, orderBy: { createdAt: "desc" } }),
    prisma.paymentRequest.findMany({ where: { orgId: org.id, status: { not: "pending" } }, orderBy: { createdAt: "desc" }, take: 12 }),
  ]);
  const end = subscriptionState(org) === "trialing" ? org.trialEndsAt : org.currentPeriodEnd;
  return (
    <BillingClient
      lang={await getLang()}
      isOwner={ctx.role === "owner"}
      state={subscriptionState(org)}
      daysLeft={daysLeft(org)}
      endDate={end ? bkkDate(end) : null}
      currentPlan={subscriptionState(org) === "free" ? "free" : org.plan}
      currentCycle={org.billingCycle}
      plans={PLAN_IDS.map((id) => PLANS[id])}
      freePlan={PLANS.free}
      freeUsed={subscriptionState(org) === "free" ? await ordersThisMonth(ctx.shop.id) : 0}
      yearlyMonths={YEARLY_MONTHS_CHARGED}
      paymentReady={validPromptpayId(platformPromptpayId())}
      pending={pending ? { plan: pending.plan, cycle: pending.cycle, amount: pending.amount, date: bkkDate(pending.createdAt) } : null}
      history={history.map((h) => ({ id: h.id, plan: h.plan, cycle: h.cycle, amount: h.amount, status: h.status, date: bkkDate(h.createdAt) }))}
    />
  );
}
