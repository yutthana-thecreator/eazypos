"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { FileSpreadsheet, ImagePlus, ListChecks, Pencil, Plus, Trash2 } from "lucide-react";
import OptionGroupsModal from "./OptionGroupsModal";
import ImportModal from "./ImportModal";
import type { OptGroup } from "@/lib/optionTypes";
import { api } from "@/lib/client";
import { shrinkImage } from "@/lib/imageResize";
import { makeL, type Lang } from "@/lib/i18n";
import { fmtBaht } from "@/lib/money";
import Ezy from "../components/Ezy";

type Category = { id: string; name: string; nameEn: string };
type Product = {
  id: string; name: string; nameEn: string; price: number; cost: number; barcode: string | null; categoryId: string | null;
  active: boolean; showOnQr: boolean; soldOut: boolean; img: string | null; groupIds: string[];
  stock: { name: string; qty: number; unit: string; per: number }[];
};
type Form = {
  id?: string; name: string; nameEn: string; price: string; cost: string; barcode: string; categoryId: string; active: boolean; showOnQr: boolean; trackStock: boolean; stockQty: string; hasStock: boolean;
  /** รูปเดิมบนเซิร์ฟเวอร์ · newImg = รูปใหม่ที่ย่อแล้ว (ยังไม่อัปโหลด) · removeImg = กดลบรูปเดิม */
  img: string | null; newImg: Blob | null; preview: string | null; removeImg: boolean;
  /** กลุ่มตัวเลือกเสริมของเมนูนี้ */
  groupIds: string[];
};

const blank = (categoryId = ""): Form => ({ name: "", nameEn: "", price: "", cost: "", barcode: "", categoryId, active: true, showOnQr: true, trackStock: false, stockQty: "", hasStock: false, img: null, newImg: null, preview: null, removeImg: false, groupIds: [] });

export default function ProductsClient({ lang, retail, qrOrdering, welcome, categories, optionGroups, products }: { lang: Lang; retail: boolean; qrOrdering: boolean; welcome: boolean; categories: Category[]; optionGroups: OptGroup[]; products: Product[] }) {
  const L = makeL(lang);
  const router = useRouter();
  const [form, setForm] = useState<Form | null>(null);
  const [catModal, setCatModal] = useState(false);
  const [optModal, setOptModal] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const groupName = (id: string) => optionGroups.find((g) => g.id === id)?.name ?? "";
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [imgBusy, setImgBusy] = useState(false);

  const groups = useMemo(() => {
    const s = q.trim().toLowerCase();
    const match = (p: Product) => !s || p.name.toLowerCase().includes(s) || p.nameEn.toLowerCase().includes(s) || (p.barcode ?? "").includes(s);
    const out = categories.map((c) => ({ id: c.id, name: c.name, items: products.filter((p) => p.categoryId === c.id && match(p)) }));
    const none = products.filter((p) => !p.categoryId && match(p));
    if (none.length || categories.length === 0) out.push({ id: "", name: categories.length ? L("ไม่มีหมวด", "Uncategorised") : L("สินค้าทั้งหมด", "All products"), items: none });
    return out.filter((g) => g.items.length > 0 || !s);
  }, [categories, products, q, L]);

  function edit(p: Product) {
    setErr("");
    setForm({
      id: p.id, name: p.name, nameEn: p.nameEn, price: String(p.price), cost: p.cost ? String(p.cost) : "", barcode: p.barcode ?? "", categoryId: p.categoryId ?? "",
      active: p.active, showOnQr: p.showOnQr, trackStock: p.stock.length > 0, stockQty: "", hasStock: p.stock.length > 0,
      img: p.img, newImg: null, preview: null, removeImg: false, groupIds: p.groupIds,
    });
  }

  function closeForm() {
    if (form?.preview) URL.revokeObjectURL(form.preview);
    setForm(null);
  }

  async function pickImage(file: File | undefined) {
    if (!file || !form) return;
    setErr("");
    setImgBusy(true);
    const small = await shrinkImage(file);
    setImgBusy(false);
    if (!small) return setErr(L("อ่านไฟล์รูปนี้ไม่ได้ ลองรูป JPG หรือ PNG", "Could not read this image — try a JPG or PNG"));
    setForm((f) => {
      if (!f) return f;
      if (f.preview) URL.revokeObjectURL(f.preview);
      return { ...f, newImg: small, preview: URL.createObjectURL(small), removeImg: false };
    });
  }

  function dropImage() {
    setForm((f) => {
      if (!f) return f;
      if (f.preview) URL.revokeObjectURL(f.preview);
      return { ...f, newImg: null, preview: null, removeImg: !!f.img };
    });
  }

  async function uploadImage(id: string, blob: Blob): Promise<string | null> {
    try {
      const res = await fetch(`/api/products/${id}/image`, { method: "PUT", headers: { "Content-Type": blob.type }, body: blob, cache: "no-store" });
      const j = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      return res.ok && j.ok !== false ? null : j.message ?? `HTTP ${res.status}`;
    } catch {
      return L("อัปโหลดรูปไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่", "Image upload failed — check the connection and try again");
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    setErr("");
    const body = {
      name: form.name, nameEn: form.nameEn, price: form.price, cost: form.cost || 0, barcode: form.barcode, categoryId: form.categoryId,
      active: form.active, showOnQr: form.showOnQr, optionGroupIds: form.groupIds,
      ...(form.trackStock && !form.hasStock ? { trackStock: true, stockQty: form.stockQty || 0 } : {}),
    };
    const r = form.id ? await api(`/api/products/${form.id}`, "PATCH", body) : await api<{ id: string }>("/api/products", "POST", body);
    if (!r.ok) {
      setBusy(false);
      return setErr(r.message ?? "error");
    }
    const id = form.id ?? (r as { id?: string }).id;
    let imgErr: string | null = null;
    if (id && form.newImg) imgErr = await uploadImage(id, form.newImg);
    else if (id && form.removeImg) {
      const d = await api(`/api/products/${id}/image`, "DELETE");
      if (!d.ok) imgErr = d.message ?? "error";
    }
    setBusy(false);
    if (imgErr) {
      // บันทึกสินค้าแล้ว แต่รูปไม่ผ่าน → ค้างฟอร์มไว้ (เป็นโหมดแก้ไข) ให้กดบันทึกซ้ำได้โดยไม่สร้างสินค้าซ้ำ
      setForm((f) => (f ? { ...f, id, hasStock: f.hasStock || f.trackStock } : f));
      router.refresh();
      return setErr(L("บันทึกสินค้าแล้ว แต่รูปยังไม่ขึ้น: ", "Product saved, but the image failed: ") + imgErr);
    }
    closeForm();
    router.refresh();
  }

  async function remove(p: Product) {
    if (!confirm(L(`ลบ "${p.name}"? บิลเก่าไม่ได้รับผลกระทบ`, `Delete "${p.name}"? Past bills are not affected.`))) return;
    const r = await api(`/api/products/${p.id}`, "DELETE");
    if (!r.ok) return alert(r.message);
    router.refresh();
  }

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{L("สินค้า / เมนู", "Products / menu")}</h1>
          <p className="sub">{L("รายการที่ขึ้นบนหน้าขาย" + (qrOrdering ? " และเมนูที่ลูกค้าสแกน QR" : ""), "Items shown on the sell screen" + (qrOrdering ? " and the customer QR menu" : ""))}</p>
        </div>
        <div className="row">
          <button className="btn ghost" onClick={() => setCatModal(true)}>{L("จัดการหมวด", "Categories")}</button>
          {!retail && <button className="btn ghost" onClick={() => setOptModal(true)}><ListChecks size={17} /> {L("ตัวเลือกเสริม", "Options")}</button>}
          <button className="btn ghost" onClick={() => setImportOpen(true)}><FileSpreadsheet size={17} /> {L("นำเข้าจาก Excel", "Import from Excel")}</button>
          <button className="btn" onClick={() => { setErr(""); setForm(blank()); }}><Plus size={18} /> {L("เพิ่มสินค้า", "Add product")}</button>
        </div>
      </div>

      {welcome && products.length === 0 && (
        <div style={{ marginBottom: 12 }}>
          <Ezy mood="happy" tone="happy">{L("ยินดีต้อนรับครับ! เริ่มจากเพิ่มสินค้า/เมนูของร้าน แล้วไปที่เมนู \"ขาย\" ได้เลย", "Welcome! Add your products here, then head to \"Sell\".")}</Ezy>
        </div>
      )}

      {products.length > 0 && (
        <div style={{ marginBottom: 12, maxWidth: 360 }}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("ค้นหาชื่อหรือบาร์โค้ด", "Search name or barcode")} aria-label={L("ค้นหา", "Search")} />
        </div>
      )}

      {products.length === 0 ? (
        <div className="card empty">
          <p>{L("ยังไม่มีสินค้า", "No products yet")}</p>
          <button className="btn" onClick={() => setForm(blank())}><Plus size={18} /> {L("เพิ่มสินค้าแรก", "Add your first product")}</button>
        </div>
      ) : (
        <div className="stack">
          {groups.map((g) => (
            <div className="card" key={g.id || "none"}>
              <div className="row between" style={{ marginBottom: 6 }}>
                <h2 style={{ margin: 0 }}>{g.name} <span className="badge">{g.items.length}</span></h2>
                <button className="btn ghost sm" onClick={() => { setErr(""); setForm(blank(g.id)); }}><Plus size={15} /> {L("เพิ่มในหมวดนี้", "Add here")}</button>
              </div>
              {g.items.length === 0 ? (
                <div className="muted small">{L("ยังไม่มีสินค้าในหมวดนี้", "No products in this category")}</div>
              ) : (
                <div className="table-scroll">
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th>{L("ชื่อ", "Name")}</th>
                        <th className="right">{L("ราคา", "Price")}</th>
                        <th className="right">{L("ต้นทุน", "Cost")}</th>
                        {retail && <th>{L("บาร์โค้ด", "Barcode")}</th>}
                        <th>{L("สต็อก", "Stock")}</th>
                        <th>{L("สถานะ", "Status")}</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {g.items.map((p) => (
                        <tr key={p.id} style={p.active ? undefined : { opacity: 0.55 }}>
                          <td>
                            <div className="prod-cell">
                              {p.img ? <img src={p.img} alt="" className="prod-thumb" loading="lazy" /> : <span className="prod-thumb empty" aria-hidden="true" />}
                              <div><b>{p.name}</b>{p.nameEn && <div className="muted small">{p.nameEn}</div>}{p.groupIds.length > 0 && <div className="item-opts">{p.groupIds.map(groupName).filter(Boolean).join(" · ")}</div>}</div>
                            </div>
                          </td>
                          <td className="right num">{fmtBaht(p.price)}</td>
                          <td className="right num muted">{p.cost ? fmtBaht(p.cost) : "-"}</td>
                          {retail && <td className="small">{p.barcode ?? "-"}</td>}
                          <td className="small">
                            {p.stock.length === 0 ? <span className="muted">{L("ไม่นับ", "Not tracked")}</span> : p.stock.map((s, i) => (
                              <div key={i} className={s.qty <= 0 ? "badge danger" : undefined}>{s.name}: {s.qty.toLocaleString("th-TH")} {s.unit}</div>
                            ))}
                          </td>
                          <td>
                            {!p.active ? <span className="badge">{L("ปิดขาย", "Hidden")}</span> : p.soldOut ? <span className="badge danger">{L("หมด", "Sold out")}</span> : <span className="badge ok">{L("ขายอยู่", "On sale")}</span>}
                            {qrOrdering && p.active && !p.showOnQr && <div className="muted small">{L("ไม่ขึ้นเมนู QR", "Not on QR menu")}</div>}
                          </td>
                          <td className="right nowrap">
                            <button className="btn ghost sm btn-icon" onClick={() => edit(p)} aria-label={L("แก้ไข", "Edit")}><Pencil size={15} /></button>{" "}
                            <button className="btn danger ghost sm btn-icon" onClick={() => remove(p)} aria-label={L("ลบ", "Delete")}><Trash2 size={15} /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {form && (
        <div className="modal-back">
          <form className="modal wide" onSubmit={save}>
            <h2>{form.id ? L("แก้ไขสินค้า", "Edit product") : L("เพิ่มสินค้า", "Add product")}</h2>
            <div className="img-field">
              {(() => {
                const shown = form.preview ?? (form.removeImg ? null : form.img);
                return (
                  <>
                    <label className="img-pick" aria-label={L("เลือกรูปสินค้า", "Choose product photo")}>
                      {shown ? <img src={shown} alt="" /> : <span className="img-ph"><ImagePlus size={26} /><span>{imgBusy ? L("กำลังย่อรูป...", "Resizing...") : L("ใส่รูป", "Add photo")}</span></span>}
                      <input type="file" accept="image/*" onChange={(e) => { pickImage(e.target.files?.[0]); e.target.value = ""; }} disabled={imgBusy || busy} />
                    </label>
                    <div className="muted small">
                      {L("รูปสินค้า (ไม่บังคับ) — แสดงบนหน้าขาย" + (qrOrdering ? "และเมนู QR" : ""), "Photo (optional) — shown on the sell screen" + (qrOrdering ? " and QR menu" : ""))}
                      <br />{L("ถ่ายจากมือถือหรือเลือกไฟล์ได้ ระบบย่อรูปให้อัตโนมัติ", "Take a photo or pick a file — it is resized automatically")}
                      {shown && <div style={{ marginTop: 6 }}><button type="button" className="link-btn" onClick={dropImage}>{L("ลบรูป", "Remove photo")}</button></div>}
                    </div>
                  </>
                );
              })()}
            </div>
            <div className="form-grid two">
              <div>
                <label htmlFor="pname">{L("ชื่อ (ไทย)", "Name (Thai)")}</label>
                <input id="pname" value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={80} required autoFocus />
              </div>
              <div>
                <label htmlFor="pnameEn">{L("ชื่ออังกฤษ (ไม่บังคับ)", "English name (optional)")}</label>
                <input id="pnameEn" value={form.nameEn} onChange={(e) => set("nameEn", e.target.value)} maxLength={80} />
              </div>
              <div>
                <label htmlFor="pprice">{L("ราคาขาย (บาท)", "Price (THB)")}</label>
                <input id="pprice" inputMode="decimal" value={form.price} onChange={(e) => set("price", e.target.value.replace(/[^0-9.]/g, ""))} required />
              </div>
              <div>
                <label htmlFor="pcost">{L("ต้นทุนต่อหน่วย (ไม่บังคับ)", "Unit cost (optional)")}</label>
                <input id="pcost" inputMode="decimal" value={form.cost} onChange={(e) => set("cost", e.target.value.replace(/[^0-9.]/g, ""))} />
              </div>
              <div>
                <label htmlFor="pcat">{L("หมวด", "Category")}</label>
                <select id="pcat" value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
                  <option value="">{L("ไม่มีหมวด", "None")}</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="pbarcode">{L("บาร์โค้ด (ไม่บังคับ)", "Barcode (optional)")}</label>
                <input id="pbarcode" value={form.barcode} onChange={(e) => set("barcode", e.target.value)} maxLength={60} placeholder={L("ยิงเครื่องสแกนที่ช่องนี้ได้", "You can scan into this field")} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} />
              </div>
            </div>
            {!retail && (
              <div style={{ marginTop: 12 }}>
                <label>{L("ตัวเลือกเสริมของเมนูนี้ (เช่น ความหวาน ขนาด ท็อปปิ้ง)", "Options for this item (e.g. sweetness, size, toppings)")}</label>
                {optionGroups.length === 0 ? (
                  <div className="muted small">{L("ยังไม่มีกลุ่มตัวเลือก — สร้างได้ที่ปุ่ม \"ตัวเลือกเสริม\" ด้านบน", "No option groups yet — create them with the \"Options\" button above")}</div>
                ) : (
                  <div className="row" style={{ gap: 14 }}>
                    {optionGroups.map((g) => (
                      <label key={g.id} className="check">
                        <input type="checkbox" checked={form.groupIds.includes(g.id)} onChange={(e) => set("groupIds", e.target.checked ? [...form.groupIds, g.id] : form.groupIds.filter((x) => x !== g.id))} />
                        {g.name}
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}
            <div className="stack" style={{ marginTop: 12, gap: 8 }}>
              <label className="check"><input type="checkbox" checked={form.active} onChange={(e) => set("active", e.target.checked)} /> {L("เปิดขาย (แสดงบนหน้าขาย)", "On sale (shown on the sell screen)")}</label>
              {qrOrdering && <label className="check"><input type="checkbox" checked={form.showOnQr} onChange={(e) => set("showOnQr", e.target.checked)} /> {L("แสดงในเมนูที่ลูกค้าสแกน QR", "Show on the customer QR menu")}</label>}
              {form.hasStock ? (
                <div className="muted small">{L("สินค้านี้ผูกสต็อกแล้ว — ปรับยอด/สูตรตัดได้ที่เมนู", "Stock is linked — adjust quantities and deductions under")} <Link href="/stock">{L("สต็อก", "Stock")}</Link></div>
              ) : (
                <>
                  <label className="check"><input type="checkbox" checked={form.trackStock} onChange={(e) => set("trackStock", e.target.checked)} /> {L("นับสต็อกสินค้านี้ (ขาย 1 ตัด 1)", "Track stock for this product (1 sold = 1 deducted)")}</label>
                  {form.trackStock && !form.id && (
                    <div style={{ maxWidth: 220 }}>
                      <label htmlFor="pstock">{L("จำนวนเริ่มต้น", "Opening quantity")}</label>
                      <input id="pstock" inputMode="decimal" value={form.stockQty} onChange={(e) => set("stockQty", e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0" />
                    </div>
                  )}
                </>
              )}
            </div>
            {err && <div className="alert error" style={{ marginTop: 10 }}>{err}</div>}
            <div className="modal-actions">
              <button type="button" className="btn ghost" onClick={closeForm}>{L("ยกเลิก", "Cancel")}</button>
              <button className="btn" disabled={busy || imgBusy}>{busy ? "..." : L("บันทึก", "Save")}</button>
            </div>
          </form>
        </div>
      )}

      {optModal && <OptionGroupsModal lang={lang} groups={optionGroups} onClose={() => setOptModal(false)} onChanged={() => router.refresh()} />}
      {importOpen && <ImportModal lang={lang} onClose={() => setImportOpen(false)} onDone={() => router.refresh()} />}
      {catModal && <CategoryModal lang={lang} categories={categories} onClose={() => setCatModal(false)} onChanged={() => router.refresh()} />}
    </>
  );
}

function CategoryModal({ lang, categories, onClose, onChanged }: { lang: Lang; categories: Category[]; onClose: () => void; onChanged: () => void }) {
  const L = makeL(lang);
  const [name, setName] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [err, setErr] = useState("");

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    const r = await api("/api/categories", "POST", { name, nameEn });
    if (!r.ok) return setErr(r.message ?? "error");
    setName("");
    setNameEn("");
    onChanged();
  }
  async function rename(c: Category) {
    const v = prompt(L("ชื่อหมวด", "Category name"), c.name);
    if (v === null || !v.trim()) return;
    const en = prompt(L("ชื่ออังกฤษ (เว้นว่างได้)", "English name (optional)"), c.nameEn);
    const r = await api(`/api/categories/${c.id}`, "PATCH", { name: v, nameEn: en ?? c.nameEn });
    if (!r.ok) return setErr(r.message ?? "error");
    onChanged();
  }
  async function remove(c: Category) {
    if (!confirm(L(`ลบหมวด "${c.name}"? สินค้าในหมวดจะไม่ถูกลบ`, `Delete category "${c.name}"? Its products are kept.`))) return;
    const r = await api(`/api/categories/${c.id}`, "DELETE");
    if (!r.ok) return setErr(r.message ?? "error");
    onChanged();
  }
  async function move(i: number, d: -1 | 1) {
    const a = categories[i];
    const b = categories[i + d];
    if (!a || !b) return;
    // สลับลำดับ: ตั้ง sortOrder ใหม่ทั้งชุดตามตำแหน่ง (กันค่าซ้ำจากข้อมูลเก่า)
    const order = [...categories];
    [order[i], order[i + d]] = [order[i + d], order[i]];
    await Promise.all(order.map((c, idx) => api(`/api/categories/${c.id}`, "PATCH", { sortOrder: (idx + 1) * 10 })));
    onChanged();
  }

  return (
    <div className="modal-back" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <h2>{L("หมวดสินค้า", "Categories")}</h2>
        {categories.length === 0 && <p className="muted small">{L("ยังไม่มีหมวด — ร้านเล็กไม่ต้องมีก็ได้", "No categories yet — small shops can skip them")}</p>}
        <div className="stack" style={{ gap: 6 }}>
          {categories.map((c, i) => (
            <div className="row" key={c.id}>
              <div className="grow"><b>{c.name}</b>{c.nameEn && <span className="muted small"> · {c.nameEn}</span>}</div>
              <button className="btn ghost sm btn-icon" disabled={i === 0} onClick={() => move(i, -1)} aria-label={L("เลื่อนขึ้น", "Move up")}>↑</button>
              <button className="btn ghost sm btn-icon" disabled={i === categories.length - 1} onClick={() => move(i, 1)} aria-label={L("เลื่อนลง", "Move down")}>↓</button>
              <button className="btn ghost sm btn-icon" onClick={() => rename(c)} aria-label={L("แก้ชื่อ", "Rename")}><Pencil size={15} /></button>
              <button className="btn danger ghost sm btn-icon" onClick={() => remove(c)} aria-label={L("ลบ", "Delete")}><Trash2 size={15} /></button>
            </div>
          ))}
        </div>
        <form onSubmit={add} className="form-grid two" style={{ marginTop: 14 }}>
          <div>
            <label htmlFor="cname">{L("หมวดใหม่", "New category")}</label>
            <input id="cname" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
          </div>
          <div>
            <label htmlFor="cnameEn">{L("ชื่ออังกฤษ", "English name")}</label>
            <input id="cnameEn" value={nameEn} onChange={(e) => setNameEn(e.target.value)} maxLength={60} />
          </div>
          <button className="btn" style={{ gridColumn: "1 / -1" }}><Plus size={17} /> {L("เพิ่มหมวด", "Add category")}</button>
        </form>
        {err && <div className="alert error" style={{ marginTop: 10 }}>{err}</div>}
        <div className="modal-actions"><button className="btn ghost" onClick={onClose}>{L("ปิด", "Close")}</button></div>
      </div>
    </div>
  );
}
