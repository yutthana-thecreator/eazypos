"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/client";
import { makeL, type Lang } from "@/lib/i18n";
import { fmtBaht } from "@/lib/money";
import type { OptGroup } from "@/lib/optionTypes";

type Row = { name: string; nameEn: string; price: string };
type Draft = { id?: string; name: string; nameEn: string; required: boolean; multi: boolean; maxSelect: string; rows: Row[] };

const PRESETS: { th: string; en: string; required: boolean; multi: boolean; rows: [string, string, number][] }[] = [
  { th: "ความหวาน", en: "Sweetness", required: true, multi: false, rows: [["หวานปกติ", "Normal", 0], ["หวานน้อย", "Less sweet", 0], ["ไม่หวาน", "No sugar", 0], ["หวานมาก", "Extra sweet", 0]] },
  { th: "ขนาด", en: "Size", required: true, multi: false, rows: [["ปกติ", "Regular", 0], ["ใหญ่", "Large", 10]] },
  { th: "ท็อปปิ้ง", en: "Toppings", required: false, multi: true, rows: [["ไข่มุก", "Pearls", 10], ["วิปครีม", "Whipped cream", 10], ["เพิ่มช็อต", "Extra shot", 15]] },
  { th: "ระดับความเผ็ด", en: "Spice level", required: false, multi: false, rows: [["ไม่เผ็ด", "Not spicy", 0], ["เผ็ดน้อย", "Mild", 0], ["เผ็ดมาก", "Hot", 0]] },
  { th: "เพิ่มเติม", en: "Extras", required: false, multi: true, rows: [["ไข่ดาว", "Fried egg", 10], ["พิเศษ", "Large portion", 10]] },
];

const blank = (): Draft => ({ name: "", nameEn: "", required: false, multi: false, maxSelect: "3", rows: [{ name: "", nameEn: "", price: "" }] });

export default function OptionGroupsModal({ lang, groups, onClose, onChanged }: { lang: Lang; groups: OptGroup[]; onClose: () => void; onChanged: () => void }) {
  const L = makeL(lang);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const fromGroup = (g: OptGroup): Draft => ({
    id: g.id, name: g.name, nameEn: g.nameEn, required: g.required, multi: g.maxSelect > 1, maxSelect: String(Math.max(2, g.maxSelect)),
    rows: g.options.map((o) => ({ name: o.name, nameEn: o.nameEn, price: o.price ? String(o.price) : "" })),
  });
  const fromPreset = (p: (typeof PRESETS)[number]): Draft => ({
    name: p.th, nameEn: p.en, required: p.required, multi: p.multi, maxSelect: String(p.rows.length),
    rows: p.rows.map(([name, nameEn, price]) => ({ name, nameEn, price: price ? String(price) : "" })),
  });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setBusy(true);
    setErr("");
    const body = {
      name: draft.name, nameEn: draft.nameEn, required: draft.required,
      maxSelect: draft.multi ? Number(draft.maxSelect) || draft.rows.length : 1,
      options: draft.rows.map((r) => ({ name: r.name, nameEn: r.nameEn, price: r.price || 0 })),
    };
    const r = draft.id ? await api(`/api/option-groups/${draft.id}`, "PATCH", body) : await api("/api/option-groups", "POST", body);
    setBusy(false);
    if (!r.ok) return setErr(r.message ?? "error");
    setDraft(null);
    onChanged();
  }

  async function remove(g: OptGroup) {
    if (!confirm(L(`ลบกลุ่ม "${g.name}"? เมนูที่ใช้กลุ่มนี้จะไม่มีตัวเลือกนี้อีก (บิลเก่าไม่กระทบ)`, `Delete "${g.name}"? Items using it lose these options (past bills are kept).`))) return;
    const r = await api(`/api/option-groups/${g.id}`, "DELETE");
    if (!r.ok) return setErr(r.message ?? "error");
    onChanged();
  }

  const setRow = (i: number, patch: Partial<Row>) => setDraft((d) => (d ? { ...d, rows: d.rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) } : d));

  if (draft) {
    return (
      <div className="modal-back">
        <form className="modal wide" onSubmit={save}>
          <h2>{draft.id ? L("แก้กลุ่มตัวเลือก", "Edit option group") : L("เพิ่มกลุ่มตัวเลือก", "New option group")}</h2>
          <div className="form-grid two">
            <div>
              <label htmlFor="ogname">{L("ชื่อกลุ่ม", "Group name")}</label>
              <input id="ogname" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} maxLength={40} required placeholder={L("เช่น ความหวาน", "e.g. Sweetness")} />
            </div>
            <div>
              <label htmlFor="ognameEn">{L("ชื่ออังกฤษ (ไม่บังคับ)", "English name (optional)")}</label>
              <input id="ognameEn" value={draft.nameEn} onChange={(e) => setDraft({ ...draft, nameEn: e.target.value })} maxLength={40} />
            </div>
          </div>
          <div className="row" style={{ marginTop: 10, gap: 16 }}>
            <label className="check"><input type="checkbox" checked={draft.required} onChange={(e) => setDraft({ ...draft, required: e.target.checked })} /> {L("ต้องเลือก", "Required")}</label>
            <label className="check"><input type="checkbox" checked={draft.multi} onChange={(e) => setDraft({ ...draft, multi: e.target.checked })} /> {L("เลือกได้หลายอย่าง", "Allow several")}</label>
            {draft.multi && (
              <span className="row" style={{ gap: 6 }}>
                {L("สูงสุด", "Max")}
                <input style={{ width: 70, minHeight: 36 }} inputMode="numeric" value={draft.maxSelect} onChange={(e) => setDraft({ ...draft, maxSelect: e.target.value.replace(/\D/g, "") })} aria-label={L("เลือกได้สูงสุด", "Max choices")} />
              </span>
            )}
          </div>
          <h3 style={{ marginTop: 14 }}>{L("ตัวเลือก", "Choices")}</h3>
          <div className="stack" style={{ gap: 6 }}>
            {draft.rows.map((r, i) => (
              <div className="row" key={i} style={{ flexWrap: "nowrap", gap: 6 }}>
                <input className="grow" value={r.name} onChange={(e) => setRow(i, { name: e.target.value })} maxLength={40} placeholder={L("ชื่อ เช่น หวานน้อย", "Name, e.g. Less sweet")} aria-label={L("ชื่อตัวเลือก", "Choice name")} />
                <input style={{ width: 140 }} value={r.nameEn} onChange={(e) => setRow(i, { nameEn: e.target.value })} maxLength={40} placeholder="English" aria-label={L("ชื่ออังกฤษ", "English name")} />
                <input style={{ width: 100 }} inputMode="decimal" value={r.price} onChange={(e) => setRow(i, { price: e.target.value.replace(/[^0-9.]/g, "") })} placeholder={L("+บาท", "+THB")} aria-label={L("ราคาเพิ่ม", "Extra price")} />
                <button type="button" className="btn danger ghost btn-icon" onClick={() => setDraft({ ...draft, rows: draft.rows.filter((_, j) => j !== i) })} aria-label={L("ลบแถว", "Remove")}><Trash2 size={15} /></button>
              </div>
            ))}
            <button type="button" className="btn ghost sm" style={{ alignSelf: "flex-start" }} onClick={() => setDraft({ ...draft, rows: [...draft.rows, { name: "", nameEn: "", price: "" }] })}><Plus size={15} /> {L("เพิ่มตัวเลือก", "Add choice")}</button>
          </div>
          <p className="muted small" style={{ marginTop: 8 }}>{L("ราคาเพิ่ม เว้นว่าง = ไม่คิดเงินเพิ่ม · ราคาบวกเข้าราคาเมนูอัตโนมัติตอนขาย", "Leave the extra price blank for no charge · it is added to the item price when sold")}</p>
          {err && <div className="alert error">{err}</div>}
          <div className="modal-actions">
            <button type="button" className="btn ghost" onClick={() => { setDraft(null); setErr(""); }}>{L("ย้อนกลับ", "Back")}</button>
            <button className="btn" disabled={busy}>{busy ? "..." : L("บันทึก", "Save")}</button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="modal-back" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal wide">
        <h2>{L("ตัวเลือกเสริมของเมนู", "Menu options")}</h2>
        <p className="muted small">{L("สร้างกลุ่มตัวเลือกครั้งเดียว แล้วติ๊กใช้กับเมนูไหนก็ได้ที่หน้าแก้ไขเมนู", "Create a group once, then tick it on any item in the item editor")}</p>
        {groups.length === 0 ? <div className="empty small">{L("ยังไม่มีกลุ่มตัวเลือก", "No option groups yet")}</div> : (
          <div className="stack" style={{ gap: 8 }}>
            {groups.map((g) => (
              <div key={g.id} className="card flat" style={{ padding: 10 }}>
                <div className="row between">
                  <b>{g.name} <span className="muted small">{g.required ? L("ต้องเลือก", "required") : L("ไม่บังคับ", "optional")} · {g.maxSelect > 1 ? L(`เลือกได้ ${g.maxSelect}`, `up to ${g.maxSelect}`) : L("เลือก 1", "pick 1")}</span></b>
                  <span className="row" style={{ gap: 6 }}>
                    <button className="btn ghost sm btn-icon" onClick={() => setDraft(fromGroup(g))} aria-label={L("แก้ไข", "Edit")}><Pencil size={15} /></button>
                    <button className="btn danger ghost sm btn-icon" onClick={() => remove(g)} aria-label={L("ลบ", "Delete")}><Trash2 size={15} /></button>
                  </span>
                </div>
                <div className="small muted">{g.options.map((o) => (o.price ? `${o.name} +${fmtBaht(o.price)}` : o.name)).join(" · ")}</div>
              </div>
            ))}
          </div>
        )}
        <h3 style={{ marginTop: 14 }}>{L("เพิ่มกลุ่มใหม่", "Add a group")}</h3>
        <div className="row" style={{ gap: 6 }}>
          {PRESETS.filter((p) => !groups.some((g) => g.name === p.th)).map((p) => (
            <button key={p.th} className="btn ghost sm" onClick={() => setDraft(fromPreset(p))}><Plus size={14} /> {L(p.th, p.en)}</button>
          ))}
          <button className="btn sm" onClick={() => setDraft(blank())}><Plus size={14} /> {L("กลุ่มเอง", "Custom group")}</button>
        </div>
        {err && <div className="alert error" style={{ marginTop: 10 }}>{err}</div>}
        <div className="modal-actions"><button className="btn ghost" onClick={onClose}>{L("ปิด", "Close")}</button></div>
      </div>
    </div>
  );
}
