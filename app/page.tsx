import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Boxes, ChefHat, ChartColumn, QrCode, ShoppingCart, Wallet } from "lucide-react";
import { getContext } from "@/lib/context";
import { homeFor } from "@/lib/roles";
import { makeL } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { fmtBaht } from "@/lib/money";
import { PLANS, PLAN_IDS, TRIAL_DAYS } from "@/lib/plans";
import { EzyAvatar } from "./components/Ezy";
import { SEO_EN, SEO_TH, toPath } from "@/lib/seo";

export const dynamic = "force-dynamic";

// SEO หน้าแรก — canonical, Open Graph, ข้อมูลโครงสร้าง (JSON-LD)
const SEO_TITLE = "EzyPOS — ระบบ POS ร้านอาหาร คาเฟ่ ร้านค้า ใช้บนมือถือ สั่งอาหารผ่าน QR";
const SEO_DESC = "ระบบขายหน้าร้านสำหรับร้านอาหาร คาเฟ่ และร้านค้าปลีก ใช้บนมือถือหรือแท็บเล็ต รับ PromptPay ลูกค้าสั่งผ่าน QR จอครัว ตัดสต็อกอัตโนมัติ รายงานยอดขาย · Point of sale for restaurants, cafés and retail on a phone or tablet, with PromptPay, QR table ordering, a kitchen screen, automatic stock and sales reports.";
export const metadata: Metadata = {
  metadataBase: new URL("https://www.ezypos.co"),
  title: { absolute: SEO_TITLE },
  description: SEO_DESC,
  keywords: ["ระบบ POS", "POS ร้านอาหาร", "ระบบขายหน้าร้าน", "สั่งอาหาร QR", "POS คาเฟ่", "restaurant POS", "mobile POS"],
  alternates: { canonical: "/", languages: { th: "/", en: "/en", "x-default": "/" } },
  openGraph: { type: "website", siteName: "EzyPOS", url: "/", locale: "th_TH", title: SEO_TITLE, description: SEO_DESC, images: [{ url: "/og-image.png", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: SEO_TITLE, description: SEO_DESC, images: ["/og-image.png"] },
};
const JSON_LD = {"@context": "https://schema.org", "@graph": [{"@type": "SoftwareApplication", "name": "EzyPOS", "url": "https://www.ezypos.co/", "description": "Point of sale for restaurants, cafés and retail on a phone or tablet, with PromptPay, QR table ordering, a kitchen screen, automatic stock and sales reports.", "applicationCategory": "BusinessApplication", "operatingSystem": "Web, iOS, Android (browser)", "inLanguage": "th, en", "image": "https://www.ezypos.co/og-image.png", "featureList": "Counter sales; cash and PromptPay QR; QR table ordering; kitchen display; queue numbers; automatic stock by recipe; sales reports; income and expenses; staff PIN mode", "publisher": {"@type": "Organization", "name": "OneCloudSoft", "url": "https://onecloudsoft.com/"}, "author": {"@type": "Organization", "name": "OneCloudSoft", "url": "https://onecloudsoft.com/"}}, {"@type": "WebSite", "name": "EzyPOS", "url": "https://www.ezypos.co/", "publisher": {"@type": "Organization", "name": "OneCloudSoft", "url": "https://onecloudsoft.com/"}}]};

export default async function HomePage() {
  const ctx = await getContext();
  if (ctx) redirect(ctx.org.suspended ? "/suspended" : homeFor(ctx.role));
  const lang = await getLang();
  const L = makeL(lang);

  const features = [
    { icon: <ShoppingCart size={20} />, title: L("ขายหน้าร้าน", "Sell at the counter"), text: L("แตะเมนูหรือสแกนบาร์โค้ด รับเงินสดพร้อมคำนวณเงินทอน หรือ QR PromptPay ตามยอดบิล", "Tap an item or scan a barcode. Take cash with change calculated, or show a PromptPay QR for the bill amount.") },
    { icon: <QrCode size={20} />, title: L("ลูกค้าสแกน QR สั่งเอง", "Customers order by QR"), text: L("พิมพ์ป้าย QR ประจำโต๊ะ ลูกค้าดูเมนูและสั่งจากมือถือ พนักงานกดรับออเดอร์", "Print a QR sign for each table. Customers browse and order on their phone; staff accept the order.") },
    { icon: <ChefHat size={20} />, title: L("จอครัว", "Kitchen display"), text: L("ออเดอร์ขึ้นจอครัวทันที เห็นว่าโต๊ะไหนรอนานเท่าไร", "Orders reach the kitchen screen at once, with how long each table has waited.") },
    { icon: <Boxes size={20} />, title: L("สต็อกตัดอัตโนมัติ", "Automatic stock"), text: L("ขายแล้วตัดสต็อกสินค้าหรือวัตถุดิบตามสูตร เตือนเมื่อใกล้หมด", "Each sale deducts products or ingredients by recipe, with low-stock alerts.") },
    { icon: <ChartColumn size={20} />, title: L("รายงานยอดขาย", "Sales reports"), text: L("ยอดรายวัน แยกวิธีชำระ สินค้าขายดี ช่วงเวลาขายดี ส่งออก CSV", "Daily totals, payment methods, best sellers, busy hours, CSV export.") },
    { icon: <Wallet size={20} />, title: L("บัญชีรายรับ-รายจ่าย", "Income & expenses"), text: L("กรอกรายจ่าย ระบบรวมกับยอดขายแล้วบอกกำไรสุทธิ", "Enter your expenses; EzyPOS combines them with sales to show net profit.") },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      <section className="landing-hero">
        <div className="hero-ezy" aria-hidden="true"><EzyAvatar mood="hello" size={150} bob /></div>
        <p className="hero-kicker">{L("👋 น้อง Ezy เพื่อนแสนดีที่ช่วยดูแลร้านของคุณ", "👋 Meet Ezy — your friendly business buddy")}</p>
        <h1>{L("ระบบขายหน้าร้าน ที่ร้านเล็กใช้ได้ตั้งแต่วันแรก", "A point of sale small shops can use from day one")}</h1>
        <p className="lead">{L("EzyPOS สำหรับร้านอาหาร คาเฟ่ และร้านค้าปลีก ใช้บนมือถือ แท็บเล็ต หรือคอมที่มีอยู่ ไม่ต้องซื้อเครื่องเฉพาะ", "EzyPOS for restaurants, cafés and retail shops. Runs on the phone, tablet or computer you already have.")}</p>
        <div className="row">
          <Link className="btn lg" href="/signup">{L(`ทดลองใช้ฟรี ${TRIAL_DAYS} วัน`, `Try free for ${TRIAL_DAYS} days`)}</Link>
          <Link className="btn ghost lg" href="/login">{L("เข้าสู่ระบบ", "Sign in")}</Link>
        </div>
      </section>
      <section className="features">
        {features.map((f) => (
          <div className="feature" key={f.title}>
            <h3>{f.icon} {f.title}</h3>
            <p>{f.text}</p>
          </div>
        ))}
      </section>
      <p className="center muted" style={{ margin: "0 16px 12px" }}>{L("หมดช่วงทดลองแล้วยังใช้ต่อได้ฟรีแบบจำกัด — สมัครรายเดือนเมื่อร้านโตขึ้น", "After the trial you can keep using it free with limits — subscribe when you grow")}</p>
      <section className="plans">
        {PLAN_IDS.map((id) => {
          const p = PLANS[id];
          return (
            <div className="plan" key={id}>
              <h2>{lang === "en" ? p.name.en : p.name.th}</h2>
              <div className="price num">{fmtBaht(p.priceTHB)}<span className="muted small"> / {L("เดือน", "month")}</span></div>
              <ul>
                <li>{L(`${p.maxShops} ร้าน/สาขา`, `${p.maxShops} shop${p.maxShops > 1 ? "s" : ""}`)}</li>
                <li>{L(`พนักงาน ${p.maxStaff} คนต่อร้าน`, `${p.maxStaff} staff per shop`)}</li>
                <li>{L(`โต๊ะ/จุด QR ${p.maxTables} จุดต่อร้าน`, `${p.maxTables} QR tables per shop`)}</li>
                <li>{L("ใช้ได้ทุกฟีเจอร์", "Every feature included")}</li>
              </ul>
            </div>
          );
        })}
      </section>
      {/* ลิงก์หน้าตามคำค้น (SEO) — รายชื่ออยู่ที่ lib/seo.ts */}
      <nav className="center muted small" style={{ margin: "8px 16px 28px", lineHeight: 2 }}>
        {(lang === "en" ? SEO_EN.filter(([s]) => s !== "en") : SEO_TH).map(([s, n], i) => <span key={s}>{i > 0 && " · "}<a href={toPath(s)}>{n}</a></span>)}
        {" · "}{lang === "en" ? <a href="/en" hrefLang="en">EzyPOS in English</a> : <a href="/en" hrefLang="en">English</a>}
      </nav>
    </>
  );
}
