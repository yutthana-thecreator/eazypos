import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import "@fontsource/ibm-plex-sans-thai/400.css";
import "@fontsource/ibm-plex-sans-thai/500.css";
import "@fontsource/ibm-plex-sans-thai/600.css";
import "@fontsource/ibm-plex-sans-thai/700.css";
import "@fontsource/prompt/500.css";
import "@fontsource/prompt/600.css";
import "@fontsource/prompt/700.css";
import "./globals.css";
import AppShell from "./AppShell";
import LanguageToggle from "./LanguageToggle";
import { isAdmin } from "@/lib/auth";
import { getContext } from "@/lib/context";
import { prisma } from "@/lib/db";
import { daysLeft, effectivePlan, PLANS, subscriptionState } from "@/lib/plans";
import { ordersThisMonth } from "@/lib/http";
import { makeL } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { EzyAvatar } from "./components/Ezy";
import { fixedLangFor, langAlternates } from "@/lib/seo";

export const metadata: Metadata = {
  title: "EzyPOS — ระบบขายหน้าร้านรายเดือน",
  description: "EzyPOS · POS สำหรับร้านอาหาร คาเฟ่ และร้านค้าปลีกขนาดเล็ก-กลาง — ขาย รับเงิน QR สั่งอาหาร จอครัว สต็อก บัญชี ในที่เดียว",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#14211f" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const pathname = (await headers()).get("x-pathname") ?? "";
  // หน้า SEO มีภาษาตายตัวตาม URL (หน้าไทย = th, /en/... = en) ไม่ตาม cookie — Google เห็นภาษาตรงกับเนื้อหา
  const lang = fixedLangFor(pathname) ?? (await getLang());
  const L = makeL(lang);

  // หน้าลูกค้าสแกน QR / หน้าพิมพ์ใบเสร็จ → ไม่มีเมนู (แม้เปิดบนเครื่องที่ล็อกอินอยู่)
  // จอเรียกคิว = เต็มจอสำหรับลูกค้าดู (ไม่มีเมนูร้าน) — หน้าเองยังต้องล็อกอิน
  const bare = pathname.startsWith("/q/") || pathname.startsWith("/receipt/") || pathname === "/queue";
  const isAdminArea = pathname.startsWith("/admin");
  if (bare) {
    return (
      <html lang={lang}>
        <body>{children}</body>
      </html>
    );
  }

  const ctx = isAdminArea ? null : await getContext();
  if (ctx && (!ctx.org.suspended || ctx.impersonatedBy)) {
    const [shops, staff] = await Promise.all([
      // สลับสาขาได้เฉพาะสาขาที่แพ็กปัจจุบันใช้ได้ (แพ็กฟรี = สาขาแรกเท่านั้น)
      ctx.staff ? Promise.resolve([]) : prisma.shop.findMany({ where: { orgId: ctx.org.id }, orderBy: { createdAt: "asc" }, take: effectivePlan(ctx.org).maxShops, select: { id: true, name: true } }),
      prisma.staff.findMany({ where: { shopId: ctx.shop.id, isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true, role: true } }),
    ]);
    const state = subscriptionState(ctx.org);
    const left = daysLeft(ctx.org);
    let banner: string | null = null;
    if (state === "trialing" && left !== null && left <= 5) banner = L(`ทดลองใช้เหลือ ${left} วัน`, `${left} trial days left`);
    if (state === "grace") banner = L(`แพ็กเกจหมดอายุแล้ว — ใช้ต่อได้อีก ${left} วัน`, `Plan expired — ${left} grace days left`);
    if (state === "free") {
      const used = await ordersThisMonth(ctx.shop.id);
      const cap = PLANS.free.maxOrdersPerMonth;
      banner = L(`ใช้แพ็กฟรีอยู่ — บิลเดือนนี้ ${used}/${cap}`, `On the Free plan — ${used}/${cap} bills this month`);
    }
    return (
      <html lang={lang}>
        <body>
          <AppShell
            lang={lang}
            role={ctx.role}
            shopId={ctx.shop.id}
            shopName={ctx.shop.name}
            useKitchen={ctx.shop.useKitchen}
            useQueue={ctx.shop.useQueue}
            shopType={ctx.shop.shopType}
            qrOrdering={ctx.shop.qrOrdering}
            shops={shops}
            staffList={staff}
            actorName={ctx.actorName}
            staffMode={!!ctx.staff}
            banner={banner}
            impersonating={ctx.impersonatedBy ? ctx.org.name : null}
          >
            {children}
          </AppShell>
          <script defer src="/_vercel/insights/script.js" />
        </body>
      </html>
    );
  }

  const admin = await isAdmin();
  // หน้า SEO: ปุ่มภาษาพาไปหน้าคู่ภาษา (หน้าไทยที่ไม่มีหน้าอังกฤษ → /en)
  const fixed = fixedLangFor(pathname);
  const alt = fixed ? langAlternates(pathname === "/" ? "" : pathname.slice(1)) : undefined;
  const seoPaths = fixed ? { th: alt?.th ?? "/", en: alt?.en ?? "/en" } : undefined;
  return (
    <html lang={lang}>
      <body>
        <header className="site-header no-print">
          <div className="inner">
            <a href={isAdminArea ? "/admin" : "/"} className="logo">
              <EzyAvatar mood="hello" size={34} />
              <span>Ezy<b>POS</b></span>
            </a>
            {isAdminArea && <span className="badge">{L("ผู้ดูแลระบบ", "Admin")}</span>}
            <div className="row" style={{ marginLeft: "auto" }}>
              {!ctx && !admin && !isAdminArea && (
                <>
                  <Link href="/login" className="btn ghost sm">{L("เข้าสู่ระบบ", "Sign in")}</Link>
                  <Link href="/signup" className="btn sm">{L("เริ่มใช้ฟรี", "Start free")}</Link>
                </>
              )}
              <LanguageToggle lang={lang} paths={seoPaths} />
            </div>
          </div>
        </header>
        {children}
        {/* สถิติการเข้าชม (onecloudsoft.com/admin) — เฉพาะหน้าสาธารณะ ไม่นับหน้าแอดมินระบบ/หน้าในร้าน */}
        {!isAdminArea && <script defer src="https://onecloudsoft.com/t.js" data-site="ezypos" />}
        <script defer src="/_vercel/insights/script.js" />
      </body>
    </html>
  );
}
