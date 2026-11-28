"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/client";
import { makeL, type Lang } from "@/lib/i18n";

type Staff = { id: string; name: string; role: string; isActive: boolean };
type Form = { id?: string; name: string; role: string; pin: string };

export default function StaffClient({ lang, staff, maxStaff }: { lang: Lang; staff: Staff[]; maxStaff: number }) {
  const L = makeL(lang);
  const router = useRouter();
  const [form, setForm] = useState<Form | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const roles: { id: string; label: string; desc: string }[] = [
    { id: "cashier", label: L("แคชเชียร์", "Cashier"), desc: L("ขาย รับเงิน ดูบิล จอครัว", "Sell, take payment, bills, kitchen") },
    { id: "manager", label: L("ผู้จัดการ", "Manager"), desc: L("ทุกอย่างของแคชเชียร์ + ยกเลิกบิล สินค้า สต็อก รายงาน บัญชี", "Everything a cashier can do + void bills, products, stock, reports, accounting") },
    { id: "kitchen", label: L("ครัว", "Kitchen"), desc: L("จอครัวอย่างเดียว", "Kitchen display only") },
  ];
  const roleLabel = (r: string) => roles.find((x) => x.id === r)?.label ?? r;
  const active = staff.filter((s) => s.isActive).length;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    setErr("");
    const r = form.id
      ? await api(`/api/staff/${form.id}`, "PATCH", { name: form.name, role: form.role, ...(form.pin ? { pin: form.pin } : {}) })
      : await api("/api/staff", "POST", form);
    setBusy(false);
    if (!r.ok) return setErr(r.message ?? "error");
    setForm(null);
    router.refresh();
  }

  async function toggle(s: Staff) {
    const r = await api(`/api/staff/${s.id}`, "PATCH", { isActive: !s.isActive });
    if (!r.ok) return alert(r.message);
    router.refresh();
  }

  async function remove(s: Staff) {
    if (!confirm(L(`ลบพนักงาน "${s.name}"?`, `Delete staff member "${s.name}"?`))) return;
    const r = await api(`/api/staff/${s.id}`, "DELETE");
    if (!r.ok) return alert(r.message);
    router.refresh();
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{L("พนักงาน", "Staff")}</h1>
          <p className="sub">{L(`พนักงานเข้าใช้ด้วย PIN บนเครื่องที่คุณล็อกอินไว้ · ใช้อยู่ ${active}/${maxStaff} คน`, `Staff use a PIN on a device you have signed in · ${active}/${maxStaff} active`)}</p>
        </div>
        <button className="btn" onClick={() => { setErr(""); setForm({ name: "", role: "cashier", pin: "" }); }}><Plus size={18} /> {L("เพิ่มพนักงาน", "Add staff")}</button>
      </div>

      <div className="alert info" style={{ marginBottom: 12 }}>
        {L("วิธีใช้: ล็อกอินบัญชีเจ้าของบนเครื่องขาย → กด \"เข้าโหมดพนักงาน\" ที่เมนูด้านล่าง → พนักงานเลือกชื่อและใส่ PIN · ออกจากโหมดพนักงานต้องใช้รหัสผ่านเจ้าของ", "How it works: sign in as the owner on the till → press \"Staff mode\" at the bottom of the menu → staff pick their name and enter a PIN. Leaving staff mode needs the owner password.")}
      </div>

      {staff.length === 0 ? (
        <div className="card empty">{L("ยังไม่มีพนักงาน — ถ้าขายคนเดียวไม่ต้องเพิ่มก็ได้", "No staff yet — if you sell alone you can skip this")}</div>
      ) : (
        <div className="card">
          <table className="tbl">
            <thead><tr><th>{L("ชื่อ", "Name")}</th><th>{L("ตำแหน่ง", "Role")}</th><th>{L("สถานะ", "Status")}</th><th></th></tr></thead>
            <tbody>
              {staff.map((s) => (
                <tr key={s.id} style={s.isActive ? undefined : { opacity: 0.55 }}>
                  <td><b>{s.name}</b></td>
                  <td>{roleLabel(s.role)}</td>
                  <td>{s.isActive ? <span className="badge ok">{L("ใช้งาน", "Active")}</span> : <span className="badge">{L("ปิดใช้", "Disabled")}</span>}</td>
                  <td className="right nowrap">
                    <button className="btn ghost sm" onClick={() => toggle(s)}>{s.isActive ? L("ปิดใช้", "Disable") : L("เปิดใช้", "Enable")}</button>{" "}
                    <button className="btn ghost sm btn-icon" onClick={() => { setErr(""); setForm({ id: s.id, name: s.name, role: s.role, pin: "" }); }} aria-label={L("แก้ไข", "Edit")}><Pencil size={15} /></button>{" "}
                    <button className="btn danger ghost sm btn-icon" onClick={() => remove(s)} aria-label={L("ลบ", "Delete")}><Trash2 size={15} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {form && (
        <div className="modal-back">
          <form className="modal" onSubmit={save}>
            <h2>{form.id ? L("แก้ไขพนักงาน", "Edit staff") : L("เพิ่มพนักงาน", "Add staff")}</h2>
            <div className="form-grid">
              <div>
                <label htmlFor="stname">{L("ชื่อ", "Name")}</label>
                <input id="stname" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={60} required autoFocus />
              </div>
              <div>
                <label htmlFor="strole">{L("ตำแหน่ง", "Role")}</label>
                <select id="strole" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  {roles.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                </select>
                <div className="muted small" style={{ marginTop: 4 }}>{roles.find((r) => r.id === form.role)?.desc}</div>
              </div>
              <div>
                <label htmlFor="stpin">{form.id ? L("PIN ใหม่ (เว้นว่าง = ไม่เปลี่ยน)", "New PIN (blank = keep)") : L("PIN ตัวเลข 4–6 หลัก", "PIN, 4–6 digits")}</label>
                <input id="stpin" inputMode="numeric" autoComplete="off" value={form.pin} onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, "").slice(0, 6) })} required={!form.id} minLength={4} />
              </div>
            </div>
            {err && <div className="alert error" style={{ marginTop: 10 }}>{err}</div>}
            <div className="modal-actions">
              <button type="button" className="btn ghost" onClick={() => setForm(null)}>{L("ยกเลิก", "Cancel")}</button>
              <button className="btn" disabled={busy}>{busy ? "..." : L("บันทึก", "Save")}</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
