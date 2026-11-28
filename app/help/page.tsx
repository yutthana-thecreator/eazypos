import type { Metadata } from "next";
import { requirePage } from "@/lib/context";
import { emailConfigured } from "@/lib/email";
import { getLang } from "@/lib/i18n-server";
import { supportContact, supportInbox } from "@/lib/support";
import HelpClient from "./HelpClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "ช่วยเหลือ · EazyPOS" };

// ศูนย์ช่วยเหลือ — ทุกบทบาทเปิดได้ และเปิดได้แม้แพ็กหมดอายุ (ต้องติดต่อเราได้เสมอ)
export default async function HelpPage() {
  const ctx = await requirePage(undefined, { allowInactive: true });
  return (
    <HelpClient
      lang={await getLang()}
      role={ctx.role}
      retail={ctx.shop.shopType === "retail"}
      contact={supportContact()}
      formReady={emailConfigured() && !!supportInbox()}
      accountEmail={ctx.user.email}
    />
  );
}
