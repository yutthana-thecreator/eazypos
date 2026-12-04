// หน้า "เกาะเต่า" (SEO) — สร้างจากชุดเนื้อหาเดียวกันทุกสินค้าของ OneCloudSoft (4 ธ.ค. 2026)
// เขียนเฉพาะสิ่งที่ระบบทำได้จริง ไม่มีตัวเลขลูกค้า/รีวิว · แก้ข้อความที่ไฟล์ page.tsx ของแต่ละภาษา
import type { Metadata } from "next";

export type KohTaoContent = {
  lang: "th" | "en"; accent: string; name: string; site: string; path: string; otherPath: string; altTh: string; altEn: string;
  signup: string; home: string; by: string; title: string; desc: string; keywords: string[]; kicker: string; h1: string; sub: string;
  cta: string; cta2: string; pains_h: string; pains: string[]; feat_h: string; feats: [string, string][]; faq_h: string;
  faq: [string, string][]; related_h: string; related: { name: string; text: string; url: string }[]; lang_switch: string; jsonld: object;
};

export function kohTaoMetadata(c: KohTaoContent): Metadata {
  return {
    metadataBase: new URL(c.site),
    title: { absolute: c.title },
    description: c.desc,
    keywords: c.keywords,
    alternates: { canonical: c.path, languages: { th: c.altTh, en: c.altEn, "x-default": c.altEn } },
    openGraph: { type: "website", siteName: c.name, url: c.path, locale: c.lang === "th" ? "th_TH" : "en_US", title: c.title, description: c.desc, images: [{ url: "/og-image.png", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title: c.title, description: c.desc, images: ["/og-image.png"] },
    robots: { index: true, follow: true },
  };
}

const CSS = "\n.kt{--a:#1d6fe0;font-family:inherit;color:#13202b;background:#fff;line-height:1.6}\n.kt *{box-sizing:border-box}\n.kt-wrap{max-width:1080px;margin:0 auto;padding:0 20px}\n.kt-hero{background:linear-gradient(135deg,#071a2e,#0d2f4f);color:#fff;padding:72px 0 64px}\n.kt-top{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:40px;font-size:14px}\n.kt-top a{color:#cfe1ff;text-decoration:none}\n.kt-brand{font-weight:800;font-size:18px;color:#fff!important}\n.kt-kicker{display:inline-block;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#9fd8ff;margin:0 0 12px}\n.kt h1{font-size:clamp(28px,4.4vw,46px);line-height:1.2;margin:0 0 16px;max-width:820px}\n.kt-sub{font-size:18px;color:#d6e4f5;max-width:720px;margin:0 0 28px}\n.kt-cta{display:flex;flex-wrap:wrap;gap:12px}\n.kt-btn{display:inline-block;padding:13px 22px;border-radius:10px;font-weight:700;text-decoration:none;background:var(--a);color:#fff!important}\n.kt-btn.ghost{background:transparent;border:1.5px solid rgba(255,255,255,.5)}\n.kt-sec{padding:56px 0}\n.kt-sec.alt{background:#f4f7fb}\n.kt h2{font-size:clamp(22px,3vw,30px);margin:0 0 22px;line-height:1.3}\n.kt-pains{margin:0;padding-left:22px;display:grid;gap:10px;font-size:17px}\n.kt-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:18px}\n.kt-card{background:#fff;border:1px solid #e3e9f1;border-radius:14px;padding:20px;border-top:4px solid var(--a)}\n.kt-card h3{margin:0 0 6px;font-size:18px}\n.kt-card p{margin:0;color:#4a5a6a}\n.kt-faq details{border-bottom:1px solid #e3e9f1;padding:14px 0}\n.kt-faq summary{font-weight:700;cursor:pointer;font-size:17px}\n.kt-faq p{margin:8px 0 0;color:#4a5a6a}\n.kt-rel{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}\n.kt-rel a{display:block;padding:16px;border:1px solid #e3e9f1;border-radius:12px;text-decoration:none;color:#13202b;background:#fff}\n.kt-rel b{display:block;color:var(--a)}\n.kt-rel span{font-size:14px;color:#4a5a6a}\n.kt-foot{padding:28px 0;font-size:14px;color:#6b7a89;border-top:1px solid #e3e9f1}\n.kt-foot a{color:#4a5a6a}\n";

export function KohTaoLanding({ c }: { c: KohTaoContent }) {
  return (
    <div className="kt" lang={c.lang} style={{ ["--a" as string]: c.accent }}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(c.jsonld).replace(/</g, "\\u003c") }} />
      <section className="kt-hero"><div className="kt-wrap">
        <div className="kt-top"><a className="kt-brand" href={c.home}>{c.name}</a><a href={c.otherPath} hrefLang={c.lang === "th" ? "en" : "th"}>{c.lang_switch}</a></div>
        <p className="kt-kicker">{c.kicker}</p>
        <h1>{c.h1}</h1>
        <p className="kt-sub">{c.sub}</p>
        <div className="kt-cta"><a className="kt-btn" href={c.signup}>{c.cta}</a><a className="kt-btn ghost" href={c.home}>{c.cta2}</a></div>
      </div></section>
      <section className="kt-sec"><div className="kt-wrap"><h2>{c.pains_h}</h2><ol className="kt-pains">{c.pains.map((p) => <li key={p}>{p}</li>)}</ol></div></section>
      <section className="kt-sec alt"><div className="kt-wrap"><h2>{c.feat_h}</h2><div className="kt-grid">{c.feats.map(([h, t]) => <div className="kt-card" key={h}><h3>{h}</h3><p>{t}</p></div>)}</div></div></section>
      <section className="kt-sec"><div className="kt-wrap kt-faq"><h2>{c.faq_h}</h2>{c.faq.map(([q, a]) => <details key={q} open><summary>{q}</summary><p>{a}</p></details>)}</div></section>
      <section className="kt-sec alt"><div className="kt-wrap"><h2>{c.related_h}</h2><div className="kt-rel">{c.related.map((r) => <a key={r.url} href={r.url}><b>{r.name}</b><span>{r.text}</span></a>)}</div></div></section>
      <footer className="kt-foot"><div className="kt-wrap">{c.name} · {c.by} <a href="https://onecloudsoft.com/">OneCloudSoft</a></div></footer>
    </div>
  );
}
