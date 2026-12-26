// หน้า SEO ตามคำค้น (คำค้นทั่วประเทศ) — เนื้อหาอยู่ใน page.tsx ของแต่ละหน้า (4 ธ.ค. 2026 · 26 ธ.ค. 2026 เพิ่มภาษาอังกฤษ + ส่วน "ปัญหาที่เจอ")
// ราคา/ลิมิตอ่านจาก lib/plans.ts ตอน build → แก้ราคาที่ plans.ts แล้วหน้านี้ตามเอง · รายชื่อหน้า/คู่ภาษาอยู่ที่ lib/seo.ts
import type { Metadata } from "next";
import { PLANS, PLAN_IDS, TRIAL_DAYS, UNLIMITED, YEARLY_MONTHS_CHARGED } from "@/lib/plans";
import { SEO_EN, SEO_TH, SITE, langAlternates, toPath } from "@/lib/seo";

export type SeoPage = {
  slug: string; lang?: "th" | "en"; title: string; desc: string; keywords: string[]; h1: string; lead: string;
  painsH?: string; pains?: string[];
  sections: [string, string[]][]; featsH?: string; feats: [string, string][]; faq: [string, string][];
};

const NAME = "EzyPOS";
const CSS = `
.sl{--a:#f26b1d;color:#13202b;background:#fff;line-height:1.7}
.sl *{box-sizing:border-box}
.sl-w{max-width:980px;margin:0 auto;padding:0 20px}
.sl-hero{background:linear-gradient(135deg,#071a2e,#0d2f4f);color:#fff;padding:64px 0 56px}
.sl-crumb{font-size:13px;margin:0 0 18px;color:#b9cde6}.sl-crumb a{color:#cfe1ff;text-decoration:none}
.sl h1{font-size:clamp(28px,4.2vw,44px);line-height:1.25;margin:0 0 16px}
.sl-lead{font-size:18px;color:#dbe7f6;max-width:780px;margin:0 0 26px}
.sl-cta{display:flex;flex-wrap:wrap;gap:12px}
.sl-btn{display:inline-block;padding:13px 22px;border-radius:10px;font-weight:700;text-decoration:none;background:var(--a);color:#fff!important}
.sl-btn.ghost{background:transparent;border:1.5px solid rgba(255,255,255,.55)}
.sl-sec{padding:48px 0}.sl-sec.alt{background:#f4f7fb}
.sl h2{font-size:clamp(22px,3vw,28px);margin:0 0 16px;line-height:1.35}
.sl p{margin:0 0 12px;font-size:17px}
.sl-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:16px}
.sl-card{background:#fff;border:1px solid #e3e9f1;border-radius:14px;padding:18px;border-top:4px solid var(--a)}
.sl-card h3{margin:0 0 6px;font-size:18px}.sl-card p{margin:0;color:#4a5a6a;font-size:16px}
.sl-table{width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden}
.sl-table th,.sl-table td{padding:12px 14px;border-bottom:1px solid #e3e9f1;text-align:left;font-size:16px}
.sl-table th{background:#eef3f9}
.sl-faq details{border-bottom:1px solid #e3e9f1;padding:14px 0}
.sl-faq summary{font-weight:700;cursor:pointer;font-size:17px}
.sl-faq details p{margin:8px 0 0;color:#4a5a6a}
.sl-links{display:flex;flex-wrap:wrap;gap:10px}
.sl-links a{padding:10px 14px;border:1px solid #d7e0ec;border-radius:10px;text-decoration:none;color:#13202b;background:#fff;font-weight:600}
.sl-foot{padding:26px 0;font-size:14px;color:#6b7a89;border-top:1px solid #e3e9f1}.sl-foot a{color:#4a5a6a}
.sl-pains{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:0;padding:0;list-style:none}
.sl-pains li{background:#fff;border:1px solid #f3d6c4;border-left:4px solid var(--a);border-radius:12px;padding:14px 16px;font-size:16px;color:#2b3a48}
.sl-lang{color:#cfe1ff;font-size:14px;margin-left:auto}
`;

const T = {
  th: { trial: `ทดลองใช้ฟรี ${TRIAL_DAYS} วัน`, home: `ดูหน้าแรก ${NAME}`, feats: "ฟีเจอร์ที่ใช้บ่อย", price: `ราคา ${NAME}`, faq: "คำถามที่พบบ่อย", related: "หัวข้อที่เกี่ยวข้อง", by: "โดย", switchTo: "English", unlimited: "ไม่จำกัด", free: "ฟรี", baht: "บาท",
    head: ["แพ็ก", "ราคา/เดือน", "ร้าน/สาขา", "พนักงาน", "โต๊ะ QR", "สินค้า", "บิล/เดือน"],
    note: `ทดลองใช้ทุกฟีเจอร์ฟรี ${TRIAL_DAYS} วัน ไม่ต้องใส่บัตร · จ่ายรายปีจ่าย ${YEARLY_MONTHS_CHARGED} เดือนใช้ได้ 12 เดือน · หมดช่วงทดลองแล้วใช้แพ็กฟรีต่อได้ ไม่ล็อกระบบ · ไม่มีค่าติดตั้ง ไม่มีสัญญาผูกมัด` },
  en: { trial: `Try free for ${TRIAL_DAYS} days`, home: `${NAME} home`, feats: "What you get", price: `${NAME} pricing`, faq: "Frequently asked questions", related: "Related pages", by: "by", switchTo: "ภาษาไทย", unlimited: "Unlimited", free: "Free", baht: "THB",
    head: ["Plan", "Price / month", "Shops", "Staff", "QR tables", "Products", "Bills / month"],
    note: `Every feature free for ${TRIAL_DAYS} days, no card needed · Pay yearly: ${YEARLY_MONTHS_CHARGED} months for 12 · After the trial you keep selling on the Free plan · No setup fee, no contract` },
};

const fmt = (n: number) => n.toLocaleString("en-US");
const VARS: Record<string, string> = {
  small: fmt(PLANS.small.priceTHB), medium: fmt(PLANS.medium.priceTHB), trial: String(TRIAL_DAYS),
  smallYear: fmt(PLANS.small.priceTHB * YEARLY_MONTHS_CHARGED), mediumYear: fmt(PLANS.medium.priceTHB * YEARLY_MONTHS_CHARGED),
  smallStaff: String(PLANS.small.maxStaff), smallTables: String(PLANS.small.maxTables),
  mediumShops: String(PLANS.medium.maxShops), mediumStaff: String(PLANS.medium.maxStaff), mediumTables: String(PLANS.medium.maxTables),
  freeStaff: String(PLANS.free.maxStaff), freeTables: String(PLANS.free.maxTables),
  freeProducts: String(PLANS.free.maxProducts), freeOrders: String(PLANS.free.maxOrdersPerMonth),
};
function fill(s: string) { return s.replace(/\{(\w+)\}/g, (_, k) => (k in VARS ? VARS[k] : `{${k}}`)); }

function priceRows(lang: "th" | "en") {
  const t = T[lang];
  const lim = (n: number) => (n >= UNLIMITED ? t.unlimited : fmt(n));
  return (["free", ...PLAN_IDS] as const).map((id) => {
    const p = PLANS[id];
    return [p.name[lang], p.priceTHB ? `${fmt(p.priceTHB)} ${t.baht}` : t.free, String(p.maxShops), String(p.maxStaff), lim(p.maxTables), lim(p.maxProducts), lim(p.maxOrdersPerMonth)];
  });
}
const navFor = (lang: "th" | "en") => (lang === "en" ? SEO_EN : SEO_TH);
const navName = (p: SeoPage) => [...SEO_TH, ...SEO_EN].find(([s]) => s === p.slug)?.[1] ?? p.h1;

export function seoMetadata(p: SeoPage): Metadata {
  const title = fill(p.title), description = fill(p.desc), path = toPath(p.slug), en = p.lang === "en";
  return {
    metadataBase: new URL(SITE), title: { absolute: title }, description, keywords: p.keywords,
    alternates: { canonical: path, languages: langAlternates(p.slug) },
    openGraph: { type: "website", siteName: NAME, url: path, locale: en ? "en_US" : "th_TH", title, description, images: [{ url: "/og-image.png", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: ["/og-image.png"] },
    robots: { index: true, follow: true },
  };
}

export function SeoLanding({ p }: { p: SeoPage }) {
  const lang = p.lang ?? "th", t = T[lang];
  const url = SITE + toPath(p.slug);
  const home = lang === "en" ? "/en" : "/";
  const other = langAlternates(p.slug)?.[lang === "en" ? "th" : "en"];
  const offers = PLAN_IDS.map((id) => ({ "@type": "Offer", name: PLANS[id].name[lang], price: PLANS[id].priceTHB, priceCurrency: "THB" }));
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", "@id": url, url, name: fill(p.title), description: fill(p.desc), inLanguage: lang, isPartOf: { "@type": "WebSite", name: NAME, url: `${SITE}/` } },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: NAME, item: SITE + home }, { "@type": "ListItem", position: 2, name: navName(p), item: url }] },
      { "@type": "SoftwareApplication", name: NAME, url: `${SITE}/`, applicationCategory: "BusinessApplication", operatingSystem: "Web, iOS, Android, Windows, macOS (browser)", inLanguage: ["th", "en"], offers: [{ "@type": "Offer", name: PLANS.free.name[lang], price: 0, priceCurrency: "THB" }, ...offers], publisher: { "@type": "Organization", name: "OneCloudSoft", url: "https://onecloudsoft.com/" } },
      { "@type": "FAQPage", mainEntity: p.faq.map(([q, a]) => ({ "@type": "Question", name: fill(q), acceptedAnswer: { "@type": "Answer", text: fill(a) } })) },
    ],
  };
  const sec = (i: number) => `sl-sec${i % 2 ? " alt" : ""}`;
  let n = 0;
  return (
    <div className="sl" lang={lang}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <section className="sl-hero"><div className="sl-w">
        <p className="sl-crumb" style={{ display: "flex", gap: 8 }}><span><a href={home}>{NAME}</a>{p.slug !== "en" && <> › {navName(p)}</>}</span>{other && <a className="sl-lang" href={other} hrefLang={lang === "en" ? "th" : "en"}>{t.switchTo}</a>}</p>
        <h1>{fill(p.h1)}</h1>
        <p className="sl-lead">{fill(p.lead)}</p>
        <div className="sl-cta"><a className="sl-btn" href="/signup">{t.trial}</a>{p.slug !== "en" && <a className="sl-btn ghost" href={home}>{t.home}</a>}</div>
      </div></section>
      {p.pains && p.pains.length > 0 && <section className={sec(n++)}><div className="sl-w"><h2>{fill(p.painsH ?? "")}</h2><ul className="sl-pains">{p.pains.map((x) => <li key={x}>{fill(x)}</li>)}</ul></div></section>}
      {p.sections.map(([h, ps]) => (
        <section key={h} className={sec(n++)}><div className="sl-w"><h2>{fill(h)}</h2>{ps.map((x) => <p key={x}>{fill(x)}</p>)}</div></section>
      ))}
      {p.feats.length > 0 && <section className={sec(n++)}><div className="sl-w"><h2>{p.featsH ?? t.feats}</h2><div className="sl-grid">{p.feats.map(([h, x]) => <div className="sl-card" key={h}><h3>{fill(h)}</h3><p>{fill(x)}</p></div>)}</div></div></section>}
      <section className={sec(n++)}><div className="sl-w"><h2>{t.price}</h2>
        <div style={{ overflowX: "auto" }}><table className="sl-table"><thead><tr>{t.head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{priceRows(lang).map((r) => <tr key={r[0]}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>
        <p style={{ marginTop: 12, color: "#4a5a6a", fontSize: 15 }}>{t.note}</p>
      </div></section>
      <section className={sec(n++)}><div className="sl-w sl-faq"><h2>{t.faq}</h2>{p.faq.map(([q, a]) => <details key={q} open><summary>{fill(q)}</summary><p>{fill(a)}</p></details>)}</div></section>
      <section className={sec(n++)}><div className="sl-w"><h2>{t.related}</h2><div className="sl-links">{navFor(lang).filter(([s]) => s !== p.slug).map(([s, nm]) => <a key={s} href={toPath(s)}>{nm}</a>)}</div>
        <p style={{ marginTop: 24 }}><a className="sl-btn" href="/signup">{t.trial}</a></p></div></section>
      <footer className="sl-foot"><div className="sl-w">{NAME} · {t.by} <a href="https://onecloudsoft.com/">OneCloudSoft</a>{other && <> · <a href={other} hrefLang={lang === "en" ? "th" : "en"}>{t.switchTo}</a></>}</div></footer>
    </div>
  );
}
