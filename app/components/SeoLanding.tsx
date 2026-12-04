// หน้า SEO ตามคำค้น (คำค้นทั่วประเทศ) — เนื้อหาอยู่ใน page.tsx ของแต่ละหน้า (4 ธ.ค. 2026)
// ราคา/ลิมิตอ่านจาก lib/plans.ts ตอน build → แก้ราคาที่ plans.ts แล้วหน้านี้ตามเอง
import type { Metadata } from "next";
import { PLANS, PLAN_IDS, TRIAL_DAYS, UNLIMITED, YEARLY_MONTHS_CHARGED } from "@/lib/plans";

export type SeoPage = {
  slug: string; title: string; desc: string; keywords: string[]; h1: string; lead: string;
  sections: [string, string[]][]; feats: [string, string][]; faq: [string, string][];
};

const SITE = "https://www.ezypos.co";
const NAME = "EzyPOS";
const NAV: [string, string][] = [["restaurant-pos", "POS ร้านอาหาร"], ["cafe-pos", "POS ร้านกาแฟ"], ["retail-pos", "โปรแกรมขายหน้าร้าน"], ["qr-ordering", "สั่งอาหารผ่าน QR"], ["free-pos", "POS ฟรี"], ["what-is-pos", "ระบบ POS คืออะไร"], ["koh-tao", "POS เกาะเต่า"]];
const CSS = "\n.sl{--a:#f26b1d;color:#13202b;background:#fff;line-height:1.7}\n.sl *{box-sizing:border-box}\n.sl-w{max-width:980px;margin:0 auto;padding:0 20px}\n.sl-hero{background:linear-gradient(135deg,#071a2e,#0d2f4f);color:#fff;padding:64px 0 56px}\n.sl-crumb{font-size:13px;margin:0 0 18px;color:#b9cde6}.sl-crumb a{color:#cfe1ff;text-decoration:none}\n.sl h1{font-size:clamp(28px,4.2vw,44px);line-height:1.25;margin:0 0 16px}\n.sl-lead{font-size:18px;color:#dbe7f6;max-width:780px;margin:0 0 26px}\n.sl-cta{display:flex;flex-wrap:wrap;gap:12px}\n.sl-btn{display:inline-block;padding:13px 22px;border-radius:10px;font-weight:700;text-decoration:none;background:var(--a);color:#fff!important}\n.sl-btn.ghost{background:transparent;border:1.5px solid rgba(255,255,255,.55)}\n.sl-sec{padding:48px 0}.sl-sec.alt{background:#f4f7fb}\n.sl h2{font-size:clamp(22px,3vw,28px);margin:0 0 16px;line-height:1.35}\n.sl p{margin:0 0 12px;font-size:17px}\n.sl-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:16px}\n.sl-card{background:#fff;border:1px solid #e3e9f1;border-radius:14px;padding:18px;border-top:4px solid var(--a)}\n.sl-card h3{margin:0 0 6px;font-size:18px}.sl-card p{margin:0;color:#4a5a6a;font-size:16px}\n.sl-table{width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden}\n.sl-table th,.sl-table td{padding:12px 14px;border-bottom:1px solid #e3e9f1;text-align:left;font-size:16px}\n.sl-table th{background:#eef3f9}\n.sl-faq details{border-bottom:1px solid #e3e9f1;padding:14px 0}\n.sl-faq summary{font-weight:700;cursor:pointer;font-size:17px}\n.sl-faq details p{margin:8px 0 0;color:#4a5a6a}\n.sl-links{display:flex;flex-wrap:wrap;gap:10px}\n.sl-links a{padding:10px 14px;border:1px solid #d7e0ec;border-radius:10px;text-decoration:none;color:#13202b;background:#fff;font-weight:600}\n.sl-foot{padding:26px 0;font-size:14px;color:#6b7a89;border-top:1px solid #e3e9f1}.sl-foot a{color:#4a5a6a}\n";

const fmt = (n: number) => n.toLocaleString("th-TH");
const VARS: Record<string, string> = {
  small: fmt(PLANS.small.priceTHB), medium: fmt(PLANS.medium.priceTHB),
  freeStaff: String(PLANS.free.maxStaff), freeTables: String(PLANS.free.maxTables),
  freeProducts: String(PLANS.free.maxProducts), freeOrders: String(PLANS.free.maxOrdersPerMonth),
};
const lim = (n: number) => (n >= UNLIMITED ? "ไม่จำกัด" : fmt(n));
const PRICE_HEAD = ["แพ็ก", "ราคา/เดือน", "ร้าน/สาขา", "พนักงาน", "โต๊ะ QR", "สินค้า", "บิล/เดือน"];
const PRICE_ROWS = (["free", ...PLAN_IDS] as const).map((id) => {
  const p = PLANS[id];
  return [p.name.th, p.priceTHB ? `${fmt(p.priceTHB)} บาท` : "ฟรี", String(p.maxShops), String(p.maxStaff), lim(p.maxTables), lim(p.maxProducts), lim(p.maxOrdersPerMonth)];
});
const PRICE_NOTE = `ทดลองใช้ทุกฟีเจอร์ฟรี ${TRIAL_DAYS} วัน · จ่ายรายปีจ่าย ${YEARLY_MONTHS_CHARGED} เดือนใช้ได้ 12 เดือน · หมดช่วงทดลองแล้วใช้แพ็กฟรีต่อได้ ไม่ล็อกระบบ`;
const OFFERS = PLAN_IDS.map((id) => ({ "@type": "Offer", name: PLANS[id].name.th, price: PLANS[id].priceTHB, priceCurrency: "THB" }));

function fill(s: string) { return s.replace(/\{(\w+)\}/g, (_, k) => (k in VARS ? VARS[k] : `{${k}}`)); }

export function seoMetadata(p: SeoPage): Metadata {
  const title = fill(p.title), description = fill(p.desc);
  return {
    metadataBase: new URL(SITE), title: { absolute: title }, description, keywords: p.keywords,
    alternates: { canonical: `/${p.slug}` },
    openGraph: { type: "website", siteName: NAME, url: `/${p.slug}`, locale: "th_TH", title, description, images: [{ url: "/og-image.png", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: ["/og-image.png"] },
    robots: { index: true, follow: true },
  };
}

export function SeoLanding({ p }: { p: SeoPage }) {
  const url = `${SITE}/${p.slug}`;
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", "@id": url, url, name: fill(p.title), description: fill(p.desc), inLanguage: "th", isPartOf: { "@type": "WebSite", name: NAME, url: `${SITE}/` } },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: NAME, item: `${SITE}/` }, { "@type": "ListItem", position: 2, name: NAV.find(([s]) => s === p.slug)?.[1] ?? p.h1, item: url }] },
      { "@type": "SoftwareApplication", name: NAME, url: `${SITE}/`, applicationCategory: "BusinessApplication", operatingSystem: "Web, iOS, Android (browser)", offers: OFFERS, publisher: { "@type": "Organization", name: "OneCloudSoft", url: "https://onecloudsoft.com/" } },
      { "@type": "FAQPage", mainEntity: p.faq.map(([q, a]) => ({ "@type": "Question", name: fill(q), acceptedAnswer: { "@type": "Answer", text: fill(a) } })) },
    ],
  };
  return (
    <div className="sl" lang="th">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <section className="sl-hero"><div className="sl-w">
        <p className="sl-crumb"><a href="/">{NAME}</a> › {NAV.find(([s]) => s === p.slug)?.[1]}</p>
        <h1>{p.h1}</h1>
        <p className="sl-lead">{fill(p.lead)}</p>
        <div className="sl-cta"><a className="sl-btn" href="/signup">ทดลองใช้ฟรี 14 วัน</a><a className="sl-btn ghost" href="/">ดูหน้าแรก {NAME}</a></div>
      </div></section>
      {p.sections.map(([h, ps], i) => (
        <section key={h} className={`sl-sec${i % 2 ? " alt" : ""}`}><div className="sl-w"><h2>{h}</h2>{ps.map((t) => <p key={t}>{fill(t)}</p>)}</div></section>
      ))}
      {p.feats.length > 0 && <section className="sl-sec alt"><div className="sl-w"><h2>ฟีเจอร์ที่ใช้บ่อย</h2><div className="sl-grid">{p.feats.map(([h, t]) => <div className="sl-card" key={h}><h3>{h}</h3><p>{fill(t)}</p></div>)}</div></div></section>}
      <section className="sl-sec"><div className="sl-w"><h2>ราคา {NAME}</h2>
        <table className="sl-table"><thead><tr>{PRICE_HEAD.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{PRICE_ROWS.map((r) => <tr key={r[0]}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table>
        <p style={{ marginTop: 12, color: "#4a5a6a", fontSize: 15 }}>{PRICE_NOTE}</p>
      </div></section>
      <section className="sl-sec alt"><div className="sl-w sl-faq"><h2>คำถามที่พบบ่อย</h2>{p.faq.map(([q, a]) => <details key={q} open><summary>{fill(q)}</summary><p>{fill(a)}</p></details>)}</div></section>
      <section className="sl-sec"><div className="sl-w"><h2>หัวข้อที่เกี่ยวข้อง</h2><div className="sl-links">{NAV.filter(([s]) => s !== p.slug).map(([s, n]) => <a key={s} href={`/${s}`}>{n}</a>)}</div>
        <p style={{ marginTop: 24 }}><a className="sl-btn" href="/signup">ทดลองใช้ฟรี 14 วัน</a></p></div></section>
      <footer className="sl-foot"><div className="sl-w">{NAME} · โดย <a href="https://onecloudsoft.com/">OneCloudSoft</a></div></footer>
    </div>
  );
}
