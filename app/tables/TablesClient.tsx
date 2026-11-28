"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pencil, Plus, Printer, RefreshCw, Trash2 } from "lucide-react";
import { api } from "@/lib/client";
import { makeL, type Lang } from "@/lib/i18n";

type Table = { id: string; name: string; active: boolean; url: string; qr: string };

export default function TablesClient({ lang, shopName, qrOrdering, maxTables, tables }: { lang: Lang; shopName: string; qrOrdering: boolean; maxTables: number; tables: Table[] }) {
  const L = makeL(lang);
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [prefix, setPrefix] = useState(L("โต๊ะ", "Table"));
  const [from, setFrom] = useState(String(tables.length + 1));
  const [count, setCount] = useState("1");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const n = Math.max(1, Math.min(100, Number(count) || 1));
    const start = Number(from) || 1;
    const names = n === 1 && !from ? [prefix.trim()] : Array.from({ length: n }, (_, i) => `${prefix.trim()} ${start + i}`.trim());
    setBusy(true);
    setErr("");
    const r = await api("/api/tables", "POST", { names });
    setBusy(false);
    if (!r.ok) return setErr(r.message ?? "error");
    setAdding(false);
    router.refresh();
  }

  async function patch(t: Table, body: Record<string, unknown>) {
    const r = await api(`/api/tables/${t.id}`, "PATCH", body);
    if (!r.ok) return alert(r.message);
    router.refresh();
  }
  const rename = (t: Table) => {
    const v = prompt(L("ชื่อโต๊ะ / จุดสั่ง", "Table / spot name"), t.name);
    if (v && v.trim()) patch(t, { name: v });
  };
  const regenerate = (t: Table) => {
    if (confirm(L(`ออก QR ใหม่ให้ "${t.name}"? ป้าย QR เดิมที่พิมพ์ไว้จะใช้ไม่ได้`, `Issue a new QR for "${t.name}"? The printed QR will stop working.`))) patch(t, { regenerate: true });
  };
  async function remove(t: Table) {
    if (!confirm(L(`ลบ "${t.name}"?`, `Delete "${t.name}"?`))) return;
    const r = await api(`/api/tables/${t.id}`, "DELETE");
    if (!r.ok) return alert(r.message);
    router.refresh();
  }

  return (
    <>
      <div className="page-head no-print">
        <div>
          <h1>{L("โต๊ะ & QR สั่งอาหาร", "Tables & QR ordering")}</h1>
          <p className="sub">{L(`ลูกค้าสแกน QR ที่โต๊ะเพื่อดูเมนูและสั่งเอง · ${tables.length}/${maxTables} จุด`, `Customers scan the table QR to browse and order · ${tables.length}/${maxTables} spots`)}</p>
        </div>
        <div className="row">
          {tables.length > 0 && <button className="btn ghost" onClick={() => window.print()}><Printer size={17} /> {L("พิมพ์ป้าย QR", "Print QR signs")}</button>}
          <button className="btn" onClick={() => { setErr(""); setAdding(true); }}><Plus size={18} /> {L("เพิ่มโต๊ะ", "Add tables")}</button>
        </div>
      </div>

      {!qrOrdering && (
        <div className="alert warn no-print" style={{ marginBottom: 12 }}>
          {L("ร้านนี้ปิดการสั่งผ่าน QR อยู่ — ลูกค้าสแกนแล้วจะสั่งไม่ได้ เปิดได้ที่", "QR ordering is turned off for this shop — turn it on under")} <Link href="/settings">{L("ตั้งค่าร้าน", "Settings")}</Link>
        </div>
      )}

      {tables.length === 0 ? (
        <div className="card empty">{L("ยังไม่มีโต๊ะ — เพิ่มโต๊ะเพื่อสร้าง QR และเลือกโต๊ะตอนเปิดบิล", "No tables yet — add some to create QR codes and pick a table when opening a bill")}</div>
      ) : (
        <div className="qr-sheet">
          {tables.map((t) => (
            <div className="qr-card" key={t.id} style={t.active ? undefined : { opacity: 0.5 }}>
              <div className="muted small">{shopName}</div>
              <div className="tname">{t.name}</div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={t.qr} alt={`QR ${t.name}`} />
              <div className="small">{L("สแกนเพื่อสั่งอาหาร", "Scan to order")}</div>
              <div className="row no-print" style={{ justifyContent: "center", marginTop: 8, gap: 6 }}>
                <button className="btn ghost sm btn-icon" onClick={() => rename(t)} aria-label={L("แก้ชื่อ", "Rename")}><Pencil size={15} /></button>
                <button className="btn ghost sm" onClick={() => patch(t, { active: !t.active })}>{t.active ? L("ปิด", "Disable") : L("เปิด", "Enable")}</button>
                <button className="btn ghost sm btn-icon" onClick={() => regenerate(t)} aria-label={L("ออก QR ใหม่", "New QR")}><RefreshCw size={15} /></button>
                <button className="btn danger ghost sm btn-icon" onClick={() => remove(t)} aria-label={L("ลบ", "Delete")}><Trash2 size={15} /></button>
              </div>
              <a className="small no-print" href={t.url} target="_blank" rel="noreferrer">{L("เปิดหน้าลูกค้า", "Open customer page")}</a>
            </div>
          ))}
        </div>
      )}

      {adding && (
        <div className="modal-back">
          <form className="modal" onSubmit={add}>
            <h2>{L("เพิ่มโต๊ะ / จุดสั่ง", "Add tables / spots")}</h2>
            <div className="form-grid">
              <div>
                <label htmlFor="tprefix">{L("ชื่อนำหน้า", "Name prefix")}</label>
                <input id="tprefix" value={prefix} onChange={(e) => setPrefix(e.target.value)} maxLength={20} required autoFocus />
              </div>
              <div className="form-grid two">
                <div>
                  <label htmlFor="tfrom">{L("เริ่มที่เลข", "Start number")}</label>
                  <input id="tfrom" inputMode="numeric" value={from} onChange={(e) => setFrom(e.target.value.replace(/\D/g, ""))} />
                </div>
                <div>
                  <label htmlFor="tcount">{L("จำนวนโต๊ะ", "How many")}</label>
                  <input id="tcount" inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value.replace(/\D/g, ""))} />
                </div>
              </div>
              <div className="muted small">{L("ตัวอย่าง", "Example")}: {prefix.trim()} {from || 1}{Number(count) > 1 ? ` … ${prefix.trim()} ${(Number(from) || 1) + Number(count) - 1}` : ""}</div>
            </div>
            {err && <div className="alert error" style={{ marginTop: 10 }}>{err}</div>}
            <div className="modal-actions">
              <button type="button" className="btn ghost" onClick={() => setAdding(false)}>{L("ยกเลิก", "Cancel")}</button>
              <button className="btn" disabled={busy}>{busy ? "..." : L("เพิ่ม", "Add")}</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
