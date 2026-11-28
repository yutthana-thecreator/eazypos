"use client";

import { useMemo, useState } from "react";
import { BookOpen, CircleHelp, Mail, MessageCircle, Phone, Search, Send, Clock, X } from "lucide-react";
import { makeL, type Lang } from "@/lib/i18n";
import { can, type Role } from "@/lib/roles";
import { FAQ, GUIDES, type Txt } from "@/lib/helpContent";
import { SUPPORT_TOPICS, type SupportContact } from "@/lib/support";

type Props = { lang: Lang; role: Role; retail: boolean; contact: SupportContact; formReady: boolean; accountEmail: string };

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ");

export default function HelpClient({ lang, role, retail, contact, formReady, accountEmail }: Props) {
  const L = makeL(lang);
  const t = (x: Txt) => (lang === "en" ? x[1] : x[0]);
  const [q, setQ] = useState("");

  // คู่มือ: แสดงเฉพาะหัวข้อที่บทบาทนี้ใช้ได้ + ตามประเภทร้าน
  const guides = useMemo(
    () => GUIDES.filter((g) => (!g.cap || can(role, g.cap)) && (!g.shop || g.shop === (retail ? "retail" : "restaurant"))),
    [role, retail],
  );
  const s = norm(q.trim());
  const hit = (parts: Txt[]) => !s || parts.some((p) => norm(p[0]).includes(s) || norm(p[1]).includes(s));
  const shownGuides = guides.filter((g) => hit([g.title, ...(g.intro ? [g.intro] : []), ...g.steps, ...(g.tips ?? [])]));
  const shownFaq = FAQ.filter((f) => (!f.cap || can(role, f.cap)) && hit([f.q, f.a]));
  const hasContact = !!(contact.lineUrl || contact.phone || contact.email);

  return (
    <div className="help">
      <div className="page-head">
        <div>
          <h1>{L("ศูนย์ช่วยเหลือ", "Help centre")}</h1>
          <p className="sub">{L("คู่มือการใช้งาน คำถามที่พบบ่อย และช่องทางติดต่อทีมงาน", "User guide, FAQ and ways to reach our team")}</p>
        </div>
      </div>

      <div className="help-search">
        <Search size={18} aria-hidden="true" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("ค้นหา เช่น พิมพ์ใบเสร็จ, PromptPay, พนักงาน", "Search, e.g. receipt, PromptPay, staff")} aria-label={L("ค้นหาในคู่มือ", "Search help")} />
        {q && <button className="btn ghost sm btn-icon" onClick={() => setQ("")} aria-label={L("ล้าง", "Clear")}><X size={16} /></button>}
      </div>

      {!q && (
        <div className="help-quick">
          <a href="#guide" className="help-tile"><BookOpen size={22} /><b>{L("คู่มือการใช้งาน", "User guide")}</b><span>{L("ทีละขั้นตอน", "Step by step")}</span></a>
          <a href="#faq" className="help-tile"><CircleHelp size={22} /><b>{L("คำถามที่พบบ่อย", "FAQ")}</b><span>{L("ตอบสั้น ๆ", "Quick answers")}</span></a>
          <a href="#contact" className="help-tile"><MessageCircle size={22} /><b>{L("ติดต่อทีมงาน", "Contact us")}</b><span>{L("LINE · โทร · อีเมล", "LINE · phone · email")}</span></a>
          <a href="#ask" className="help-tile"><Send size={22} /><b>{L("ขอความช่วยเหลือออนไลน์", "Ask online")}</b><span>{L("ส่งเรื่องจากในแอป", "Send from the app")}</span></a>
        </div>
      )}

      <section id="guide" className="help-sec">
        <h2>{L("คู่มือการใช้งาน", "User guide")}</h2>
        {shownGuides.length === 0 && <div className="muted small">{L("ไม่พบหัวข้อที่ค้นหา", "No matching topics")}</div>}
        {shownGuides.map((g) => (
          <details className="help-item" key={g.id} open={!!s}>
            <summary>{t(g.title)}{g.cap === "admin" && <span className="badge">{L("เจ้าของร้าน", "Owner")}</span>}</summary>
            <div className="help-body">
              {g.intro && <p>{t(g.intro)}</p>}
              <ol>{g.steps.map((st, i) => <li key={i}>{t(st)}</li>)}</ol>
              {g.tips && g.tips.length > 0 && (
                <div className="help-tip">{g.tips.map((tp, i) => <p key={i}>💡 {t(tp)}</p>)}</div>
              )}
            </div>
          </details>
        ))}
      </section>

      <section id="faq" className="help-sec">
        <h2>{L("คำถามที่พบบ่อย", "Frequently asked questions")}</h2>
        {shownFaq.length === 0 && <div className="muted small">{L("ไม่พบคำถามที่ค้นหา", "No matching questions")}</div>}
        {shownFaq.map((f, i) => (
          <details className="help-item" key={i} open={!!s}>
            <summary>{t(f.q)}</summary>
            <div className="help-body"><p>{t(f.a)}</p></div>
          </details>
        ))}
      </section>

      <section id="contact" className="help-sec">
        <h2>{L("ติดต่อทีมงาน", "Contact our team")}</h2>
        {hasContact ? (
          <div className="help-contacts">
            {contact.lineUrl && (
              <a className="help-contact line" href={contact.lineUrl} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={22} /><div><b>LINE</b><span>{contact.lineId || L("แชทกับเรา", "Chat with us")}</span></div>
              </a>
            )}
            {contact.phone && (
              <a className="help-contact" href={`tel:${contact.phone.replace(/[^0-9+]/g, "")}`}>
                <Phone size={22} /><div><b>{L("โทร", "Call")}</b><span>{contact.phone}</span></div>
              </a>
            )}
            {contact.email && (
              <a className="help-contact" href={`mailto:${contact.email}`}>
                <Mail size={22} /><div><b>{L("อีเมล", "Email")}</b><span>{contact.email}</span></div>
              </a>
            )}
          </div>
        ) : (
          <p className="muted small">{L("ส่งเรื่องผ่านแบบฟอร์มด้านล่างได้เลย ทีมงานจะตอบกลับทางอีเมล", "Use the form below — we reply by email")}</p>
        )}
        {contact.hours && <p className="muted small" style={{ marginTop: 8 }}><Clock size={14} style={{ verticalAlign: -2 }} /> {L("เวลาทำการ", "Hours")}: {contact.hours}</p>}
      </section>

      <section id="ask" className="help-sec">
        <h2>{L("ขอความช่วยเหลือออนไลน์", "Ask for help online")}</h2>
        <AskForm lang={lang} ready={formReady} accountEmail={accountEmail} />
      </section>
    </div>
  );
}

function AskForm({ lang, ready, accountEmail }: { lang: Lang; ready: boolean; accountEmail: string }) {
  const L = makeL(lang);
  const [topic, setTopic] = useState<string>("howto");
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(false);

  if (!ready) return <p className="muted small">{L("แบบฟอร์มยังไม่เปิดใช้ กรุณาติดต่อช่องทางด้านบน", "The form is not available yet — please use the contacts above")}</p>;
  if (sent) {
    return (
      <div className="alert info">
        {L(`ส่งเรื่องแล้ว ทีมงานจะตอบกลับทางอีเมล ${accountEmail} (ส่งสำเนาให้ที่อีเมลนี้แล้ว)`, `Sent. We'll reply to ${accountEmail} (a copy was emailed to you).`)}{" "}
        <button className="link-btn" onClick={() => { setSent(false); setMessage(""); }}>{L("ส่งเรื่องใหม่", "Send another")}</button>
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, message, contact }),
      });
      const j = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      if (!res.ok || j.ok === false) setErr(j.message ?? `HTTP ${res.status}`);
      else setSent(true);
    } catch {
      setErr(L("เชื่อมต่อไม่ได้ กรุณาตรวจอินเทอร์เน็ตแล้วลองใหม่", "Connection failed — check the internet and try again"));
    }
    setBusy(false);
  }

  return (
    <form className="card flat form-grid" onSubmit={submit}>
      <div>
        <label htmlFor="stopic">{L("เรื่อง", "Topic")}</label>
        <select id="stopic" value={topic} onChange={(e) => setTopic(e.target.value)}>
          {SUPPORT_TOPICS.map((x) => <option key={x.key} value={x.key}>{lang === "en" ? x.en : x.th}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="smsg">{L("รายละเอียด", "Details")}</label>
        <textarea id="smsg" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={3000} required
          placeholder={L("เล่าสิ่งที่ทำอยู่ / สิ่งที่เกิดขึ้น / ข้อความที่ขึ้นบนจอ (ถ้ามี)", "What you were doing, what happened, any message on screen")} />
      </div>
      <div>
        <label htmlFor="scontact">{L("ช่องทางติดต่อกลับเพิ่มเติม (ไม่บังคับ)", "Other way to reach you (optional)")}</label>
        <input id="scontact" value={contact} onChange={(e) => setContact(e.target.value)} maxLength={120} placeholder={L("เช่น เบอร์โทร หรือ LINE ID", "e.g. phone or LINE ID")} />
        <div className="muted small" style={{ marginTop: 4 }}>{L(`ทีมงานจะตอบทางอีเมล ${accountEmail} เป็นหลัก`, `We'll reply to ${accountEmail}`)}</div>
      </div>
      {err && <div className="alert error">{err}</div>}
      <button className="btn" disabled={busy || message.trim().length < 5}><Send size={17} /> {busy ? "..." : L("ส่งเรื่อง", "Send")}</button>
    </form>
  );
}
