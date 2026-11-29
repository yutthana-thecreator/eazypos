"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { History, Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/client";
import { makeL, type Lang } from "@/lib/i18n";
import Ezy from "../components/Ezy";

type Link = { productId: string; qtyPerSale: number };
type Item = { id: string; name: string; unit: string; qty: number; lowThreshold: number; links: Link[] };
type Log = { id: string; type: string; delta: number; balanceAfter: number; note: string; byName: string; createdAt: string };
type Move = { item: Item; type: "receive" | "use" | "adjust" };

const qtyFmt = (n: number) => n.toLocaleString("th-TH", { maximumFractionDigits: 2 });
const isLow = (i: Item) => i.qty < 0 || (i.lowThreshold > 0 && i.qty <= i.lowThreshold);

export default function StockClient({ lang, items, products }: { lang: Lang; items: Item[]; products: { id: string; name: string }[] }) {
  const L = makeL(lang);
  const router = useRouter();
  const [edit, setEdit] = useState<(Partial<Item> & { qtyText?: string; lowText?: string; linkRows?: { productId: string; qty: string }[] }) | null>(null);
  const [move, setMove] = useState<Move | null>(null);
  const [moveQty, setMoveQty] = useState("");
  const [moveNote, setMoveNote] = useState("");
  const [logs, setLogs] = useState<{ item: Item; rows: Log[] } | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const low = items.filter(isLow);
  const productName = (id: string) => products.find((p) => p.id === id)?.name ?? "?";

  function openEdit(i?: Item) {
    setErr("");
    setEdit(
      i
        ? { ...i, lowText: i.lowThreshold ? String(i.lowThreshold) : "", linkRows: i.links.map((l) => ({ productId: l.productId, qty: String(l.qtyPerSale) })) }
        : { name: "", unit: "", qtyText: "", lowText: "", linkRows: [] },
    );
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!edit) return;
    setBusy(true);
    setErr("");
    const links = (edit.linkRows ?? []).filter((r) => r.productId).map((r) => ({ productId: r.productId, qtyPerSale: Number(r.qty) || 0 }));
    let r;
    if (edit.id) {
      r = await api(`/api/stock/${edit.id}`, "PATCH", { name: edit.name, unit: edit.unit, lowThreshold: edit.lowText || 0, links });
    } else {
      r = await api<{ id: string }>("/api/stock", "POST", { name: edit.name, unit: edit.unit, qty: edit.qtyText || 0, lowThreshold: edit.lowText || 0 });
      if (r.ok && r.id && links.length) r = await api(`/api/stock/${r.id}`, "PATCH", { links });
    }
    setBusy(false);
    if (!r.ok) return setErr(r.message ?? "error");
    setEdit(null);
    router.refresh();
  }

  async function saveMove(e: React.FormEvent) {
    e.preventDefault();
    if (!move) return;
    setBusy(true);
    setErr("");
    const r = await api(`/api/stock/${move.item.id}/move`, "POST", { type: move.type, qty: moveQty, note: moveNote });
    setBusy(false);
    if (!r.ok) return setErr(r.message ?? "error");
    setMove(null);
    router.refresh();
  }

  async function remove(i: Item) {
    if (!confirm(L(`ลบรายการสต็อก "${i.name}" พร้อมประวัติ?`, `Delete stock item "${i.name}" and its history?`))) return;
    const r = await api(`/api/stock/${i.id}`, "DELETE");
    if (!r.ok) return alert(r.message);
    router.refresh();
  }

  async function showLogs(i: Item) {
    const r = await api<{ logs: Log[] }>(`/api/stock/${i.id}/move`);
    if (r.ok) setLogs({ item: i, rows: r.logs ?? [] });
  }

  const moveTitle = { receive: L("รับเข้า", "Receive"), use: L("เบิกใช้ / เสีย", "Use / waste"), adjust: L("ปรับยอดตามที่นับจริง", "Set counted quantity") };
  const typeLabel: Record<string, string> = {
    receive: L("รับเข้า", "Received"), use: L("เบิกใช้", "Used"), adjust: L("ปรับยอด", "Adjusted"), sale: L("ขาย", "Sold"), void: L("คืน (ยกเลิกบิล)", "Returned (void)"),
  };
  const setRow = (idx: number, patch: Partial<{ productId: string; qty: string }>) =>
    setEdit((f) => (f ? { ...f, linkRows: (f.linkRows ?? []).map((r, i) => (i === idx ? { ...r, ...patch } : r)) } : f));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{L("สต็อก", "Stock")}</h1>
          <p className="sub">{L("วัตถุดิบและสินค้าที่นับจำนวน — ตัดอัตโนมัติเมื่อขาย คืนเมื่อยกเลิกบิล", "Ingredients and counted goods — deducted on sale, returned on void")}</p>
        </div>
        <button className="btn" onClick={() => openEdit()}><Plus size={18} /> {L("เพิ่มรายการ", "Add item")}</button>
      </div>

      {low.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <Ezy mood="worried" tone="warn">
            {L(`ระวังนะครับ ${low[0].name} ใกล้หมดแล้ว`, `Heads up — ${low[0].name} is running low`)}
            <div className="small"><b>{L("ใกล้หมด / ติดลบ", "Low / negative")}:</b> {low.map((i) => `${i.name} (${qtyFmt(i.qty)} ${i.unit})`).join(" · ")}</div>
          </Ezy>
        </div>
      )}

      {items.length === 0 ? (
        <div className="card empty">
          <p>{L("ยังไม่มีรายการสต็อก", "No stock items yet")}</p>
          <p className="small">{L("เพิ่มวัตถุดิบที่นี่ หรือติ๊ก \"นับสต็อกสินค้านี้\" ตอนเพิ่มสินค้า", "Add ingredients here, or tick \"Track stock\" when adding a product")}</p>
        </div>
      ) : (
        <div className="card">
          <div className="table-scroll">
            <table className="tbl">
              <thead>
                <tr><th>{L("รายการ", "Item")}</th><th className="right">{L("คงเหลือ", "On hand")}</th><th>{L("ตัดเมื่อขาย", "Deducted when selling")}</th><th></th></tr>
              </thead>
              <tbody>
                {items.map((i) => (
                  <tr key={i.id}>
                    <td><b>{i.name}</b>{i.lowThreshold > 0 && <div className="muted small">{L("เตือนเมื่อเหลือ", "Alert at")} {qtyFmt(i.lowThreshold)} {i.unit}</div>}</td>
                    <td className="right num nowrap"><span className={isLow(i) ? "badge danger" : ""} style={{ fontSize: 15, fontWeight: 700 }}>{qtyFmt(i.qty)} {i.unit}</span></td>
                    <td className="small">{i.links.length === 0 ? <span className="muted">{L("ยังไม่ผูกสินค้า", "Not linked")}</span> : i.links.map((l) => `${productName(l.productId)} (−${qtyFmt(l.qtyPerSale)})`).join(", ")}</td>
                    <td className="right nowrap">
                      <button className="btn sm" onClick={() => { setErr(""); setMoveQty(""); setMoveNote(""); setMove({ item: i, type: "receive" }); }}>{L("รับเข้า", "Receive")}</button>{" "}
                      <button className="btn ghost sm" onClick={() => { setErr(""); setMoveQty(""); setMoveNote(""); setMove({ item: i, type: "use" }); }}>{L("เบิก", "Use")}</button>{" "}
                      <button className="btn ghost sm" onClick={() => { setErr(""); setMoveQty(String(i.qty)); setMoveNote(""); setMove({ item: i, type: "adjust" }); }}>{L("นับใหม่", "Count")}</button>{" "}
                      <button className="btn ghost sm btn-icon" onClick={() => showLogs(i)} aria-label={L("ประวัติ", "History")}><History size={15} /></button>{" "}
                      <button className="btn ghost sm btn-icon" onClick={() => openEdit(i)} aria-label={L("แก้ไข", "Edit")}><Pencil size={15} /></button>{" "}
                      <button className="btn danger ghost sm btn-icon" onClick={() => remove(i)} aria-label={L("ลบ", "Delete")}><Trash2 size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {edit && (
        <div className="modal-back">
          <form className="modal wide" onSubmit={saveEdit}>
            <h2>{edit.id ? L("แก้ไขรายการสต็อก", "Edit stock item") : L("เพิ่มรายการสต็อก", "Add stock item")}</h2>
            <div className="form-grid two">
              <div>
                <label htmlFor="sname">{L("ชื่อ", "Name")}</label>
                <input id="sname" value={edit.name ?? ""} onChange={(e) => setEdit({ ...edit, name: e.target.value })} maxLength={80} required autoFocus />
              </div>
              <div>
                <label htmlFor="sunit">{L("หน่วย (เช่น ชิ้น, กก., ขวด)", "Unit (e.g. pcs, kg, bottle)")}</label>
                <input id="sunit" value={edit.unit ?? ""} onChange={(e) => setEdit({ ...edit, unit: e.target.value })} maxLength={20} placeholder={L("ชิ้น", "pcs")} />
              </div>
              {!edit.id && (
                <div>
                  <label htmlFor="sqty">{L("จำนวนเริ่มต้น", "Opening quantity")}</label>
                  <input id="sqty" inputMode="decimal" value={edit.qtyText ?? ""} onChange={(e) => setEdit({ ...edit, qtyText: e.target.value.replace(/[^0-9.]/g, "") })} placeholder="0" />
                </div>
              )}
              <div>
                <label htmlFor="slow">{L("เตือนเมื่อเหลือไม่เกิน (0 = ไม่เตือน)", "Alert when at or below (0 = off)")}</label>
                <input id="slow" inputMode="decimal" value={edit.lowText ?? ""} onChange={(e) => setEdit({ ...edit, lowText: e.target.value.replace(/[^0-9.]/g, "") })} placeholder="0" />
              </div>
            </div>
            <h3 style={{ marginTop: 16 }}>{L("ตัดสต็อกรายการนี้เมื่อขายสินค้า", "Deduct this item when these products sell")}</h3>
            <div className="stack" style={{ gap: 6 }}>
              {(edit.linkRows ?? []).map((r, idx) => (
                <div className="row" key={idx} style={{ flexWrap: "nowrap" }}>
                  <select className="grow" value={r.productId} onChange={(e) => setRow(idx, { productId: e.target.value })} aria-label={L("สินค้า", "Product")}>
                    <option value="">{L("เลือกสินค้า", "Choose product")}</option>
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <input style={{ width: 110 }} inputMode="decimal" value={r.qty} onChange={(e) => setRow(idx, { qty: e.target.value.replace(/[^0-9.]/g, "") })} placeholder={L("ตัดกี่หน่วย", "Qty")} aria-label={L("ตัดกี่หน่วยต่อการขาย 1", "Quantity deducted per sale")} />
                  <button type="button" className="btn danger ghost btn-icon" onClick={() => setEdit({ ...edit, linkRows: (edit.linkRows ?? []).filter((_, i) => i !== idx) })} aria-label={L("ลบแถว", "Remove row")}><Trash2 size={15} /></button>
                </div>
              ))}
              <button type="button" className="btn ghost sm" style={{ alignSelf: "flex-start" }} onClick={() => setEdit({ ...edit, linkRows: [...(edit.linkRows ?? []), { productId: "", qty: "1" }] })}><Plus size={15} /> {L("ผูกสินค้า", "Link a product")}</button>
            </div>
            {err && <div className="alert error" style={{ marginTop: 10 }}>{err}</div>}
            <div className="modal-actions">
              <button type="button" className="btn ghost" onClick={() => setEdit(null)}>{L("ยกเลิก", "Cancel")}</button>
              <button className="btn" disabled={busy}>{busy ? "..." : L("บันทึก", "Save")}</button>
            </div>
          </form>
        </div>
      )}

      {move && (
        <div className="modal-back">
          <form className="modal" onSubmit={saveMove}>
            <h2>{moveTitle[move.type]} — {move.item.name}</h2>
            <p className="muted small">{L("คงเหลือตอนนี้", "Currently on hand")}: {qtyFmt(move.item.qty)} {move.item.unit}</p>
            <div className="form-grid">
              <div>
                <label htmlFor="mqty">{move.type === "adjust" ? L("นับจริงได้", "Counted quantity") : L("จำนวน", "Quantity")} ({move.item.unit})</label>
                <input id="mqty" inputMode="decimal" value={moveQty} onChange={(e) => setMoveQty(e.target.value.replace(/[^0-9.]/g, ""))} required autoFocus />
              </div>
              <div>
                <label htmlFor="mnote">{L("หมายเหตุ (ไม่บังคับ)", "Note (optional)")}</label>
                <input id="mnote" value={moveNote} onChange={(e) => setMoveNote(e.target.value)} maxLength={120} />
              </div>
            </div>
            {err && <div className="alert error" style={{ marginTop: 10 }}>{err}</div>}
            <div className="modal-actions">
              <button type="button" className="btn ghost" onClick={() => setMove(null)}>{L("ยกเลิก", "Cancel")}</button>
              <button className="btn" disabled={busy || moveQty === ""}>{busy ? "..." : L("บันทึก", "Save")}</button>
            </div>
          </form>
        </div>
      )}

      {logs && (
        <div className="modal-back" onClick={(e) => { if (e.target === e.currentTarget) setLogs(null); }}>
          <div className="modal wide">
            <h2>{L("ประวัติ", "History")} — {logs.item.name}</h2>
            {logs.rows.length === 0 ? <div className="empty">{L("ยังไม่มีประวัติ", "No history yet")}</div> : (
              <div className="table-scroll">
                <table className="tbl">
                  <thead><tr><th>{L("เวลา", "When")}</th><th>{L("ประเภท", "Type")}</th><th className="right">{L("เปลี่ยน", "Change")}</th><th className="right">{L("คงเหลือ", "Balance")}</th><th>{L("โดย / หมายเหตุ", "By / note")}</th></tr></thead>
                  <tbody>
                    {logs.rows.map((r) => (
                      <tr key={r.id}>
                        <td className="small nowrap">{new Date(r.createdAt).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Bangkok" })}</td>
                        <td>{typeLabel[r.type] ?? r.type}</td>
                        <td className="right num">{r.delta > 0 ? "+" : ""}{qtyFmt(r.delta)}</td>
                        <td className="right num">{qtyFmt(r.balanceAfter)}</td>
                        <td className="small">{[r.byName, r.note].filter(Boolean).join(" · ")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="modal-actions"><button className="btn ghost" onClick={() => setLogs(null)}>{L("ปิด", "Close")}</button></div>
          </div>
        </div>
      )}
    </>
  );
}
