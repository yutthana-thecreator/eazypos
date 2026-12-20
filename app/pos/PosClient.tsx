"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Printer, ScanBarcode, ShoppingCart, Trash2, Volume2, VolumeX, X } from "lucide-react";
import PayModal, { type PayChoice } from "../components/PayModal";
import { api } from "@/lib/client";
import { makeL, pickName, type Lang } from "@/lib/i18n";
import { fmtBaht, round2 } from "@/lib/money";
import { orderNo } from "@/lib/orderDto";
import OptionPicker from "../components/OptionPicker";
import Ezy from "../components/Ezy";
import type { OptChoice, OptGroup } from "@/lib/optionTypes";
import { announcePaid, usePageSound } from "@/lib/sound";

type Product = { id: string; name: string; nameEn: string; price: number; categoryId: string | null; barcode: string | null; soldOut: boolean; img: string | null; groupIds: string[] };
type Line = { key: string; productId?: string; name: string; nameEn: string; price: number; qty: number; note: string; optionIds: string[]; options: string };
type Done = { orderId: string; number: number; queueNo: number | null; total: number; change: number | null; paid: boolean };

type Props = {
  lang: Lang;
  shop: { shopType: string; useKitchen: boolean; useQueue: boolean; hasPromptpay: boolean };
  optionGroups: OptGroup[];
  categories: { id: string; name: string; nameEn: string }[];
  products: Product[];
  tables: { id: string; name: string }[];
  canManage: boolean;
};

export default function PosClient({ lang, shop, optionGroups, categories, products: initial, tables, canManage }: Props) {
  const L = makeL(lang);
  const router = useRouter();
  const retail = shop.shopType === "retail";
  // คาเฟ่ที่ไม่มีโต๊ะ = จ่ายก่อนเสมอ (ไม่ต้องมีปุ่มเปิดบิลจ่ายทีหลัง)
  const payLater = !retail && !(shop.shopType === "cafe" && tables.length === 0);
  const groupById = useMemo(() => new Map(optionGroups.map((g) => [g.id, g])), [optionGroups]);
  const groupsOf = (p: Product) => p.groupIds.map((id) => groupById.get(id)).filter((g): g is OptGroup => !!g && g.options.length > 0);
  const [picking, setPicking] = useState<Product | null>(null);
  const [products, setProducts] = useState(initial);
  const [cat, setCat] = useState<string>("all");
  const [q, setQ] = useState("");
  const [cart, setCart] = useState<Line[]>([]);
  const [tableId, setTableId] = useState("");
  const [note, setNote] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [custom, setCustom] = useState(false);
  const [soldOutMode, setSoldOutMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<Done | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  // เสียง: ติ๊กทุกปุ่ม + ติ๊ง-ด่องและพูดยอดเมื่อรับเงิน (ปิด/เปิดที่ปุ่มลำโพง จำต่อเครื่อง)
  const { soundOn, setSoundOn, locked: soundLocked } = usePageSound({ clicks: true });

  useEffect(() => setProducts(initial), [initial]);
  // ร้านค้าปลีก: โฟกัสช่องค้นหาไว้เสมอ → เครื่องสแกนบาร์โค้ดยิงเข้าช่องนี้
  useEffect(() => { if (retail) searchRef.current?.focus(); }, [retail]);

  const total = useMemo(() => round2(cart.reduce((s, l) => s + l.price * l.qty, 0)), [cart]);
  const count = cart.reduce((n, l) => n + l.qty, 0);
  const qtyOf = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of cart) if (l.productId) m.set(l.productId, (m.get(l.productId) ?? 0) + l.qty);
    return m;
  }, [cart]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return products.filter((p) => {
      if (cat !== "all" && (cat === "none" ? p.categoryId !== null : p.categoryId !== cat)) return false;
      if (!s) return true;
      return p.name.toLowerCase().includes(s) || p.nameEn.toLowerCase().includes(s) || (p.barcode ?? "").includes(s);
    });
  }, [products, cat, q]);
  const hasUncategorized = products.some((p) => p.categoryId === null) && categories.length > 0;

  function add(p: Product, choice?: OptChoice, n = 1) {
    setErr("");
    const optionIds = choice ? [...choice.optionIds].sort() : [];
    const sig = optionIds.join(",");
    setCart((prev) => {
      // รายการเดิม (ตัวเลือกเดียวกัน ยังไม่มีหมายเหตุ) → เพิ่มจำนวน · ต่างกันขึ้นบรรทัดใหม่
      const i = prev.findIndex((l) => l.productId === p.id && !l.note && l.optionIds.join(",") === sig);
      if (i >= 0) return prev.map((l, j) => (j === i ? { ...l, qty: Math.min(999, l.qty + n) } : l));
      return [...prev, { key: `${p.id}-${Date.now()}`, productId: p.id, name: p.name, nameEn: p.nameEn, price: round2(p.price + (choice?.extra ?? 0)), qty: n, note: "", optionIds, options: choice?.text ?? "" }];
    });
  }

  async function toggleSoldOut(p: Product) {
    const r = await api(`/api/products/${p.id}`, "PATCH", { soldOut: !p.soldOut });
    if (r.ok) setProducts((prev) => prev.map((x) => (x.id === p.id ? { ...x, soldOut: !p.soldOut } : x)));
    else setErr(r.message ?? "error");
  }

  function tap(p: Product) {
    if (soldOutMode) return void toggleSoldOut(p);
    if (p.soldOut) return;
    if (groupsOf(p).length > 0) return setPicking(p);
    add(p);
  }

  // Enter ในช่องค้นหา: บาร์โค้ดตรงกันพอดี → ใส่ตะกร้าแล้วล้างช่อง (พฤติกรรมเครื่องสแกน)
  function onSearchKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    const code = q.trim();
    if (!code) return;
    const hit = products.find((p) => p.barcode === code) ?? (shown.length === 1 ? shown[0] : undefined);
    if (hit && !hit.soldOut) {
      if (groupsOf(hit).length > 0) setPicking(hit);
      else add(hit);
      setQ("");
    } else if (!hit) {
      setErr(L(`ไม่พบสินค้า "${code}"`, `No product matches "${code}"`));
    }
  }

  const setQty = (key: string, d: number) =>
    setCart((prev) => prev.flatMap((l) => (l.key !== key ? [l] : l.qty + d <= 0 ? [] : [{ ...l, qty: Math.min(999, l.qty + d) }])));

  function editNote(key: string) {
    const line = cart.find((l) => l.key === key);
    if (!line) return;
    const v = prompt(L("หมายเหตุของรายการนี้ (เช่น ไม่เผ็ด)", "Note for this item (e.g. no chilli)"), line.note);
    if (v !== null) setCart((prev) => prev.map((l) => (l.key === key ? { ...l, note: v.trim().slice(0, 120) } : l)));
  }

  function reset() {
    setCart([]);
    setNote("");
    setTableId("");
    setCartOpen(false);
    setErr("");
  }

  const payload = () => ({
    lines: cart.map((l) => (l.productId ? { productId: l.productId, qty: l.qty, note: l.note, optionIds: l.optionIds } : { name: l.name, price: l.price, qty: l.qty, note: l.note })),
    tableId: tableId || undefined,
    note,
  });

  async function submit(pay: PayChoice | null): Promise<string | null> {
    setBusy(true);
    const r = await api<Done>("/api/orders", "POST", { ...payload(), ...(pay ? { pay } : {}) });
    setBusy(false);
    if (!r.ok || !r.orderId) return r.message ?? "error";
    setPaying(false);
    setDone({ orderId: r.orderId, number: r.number ?? 0, queueNo: r.queueNo ?? null, total: r.total ?? total, change: r.change ?? null, paid: !!r.paid });
    if (r.paid) announcePaid(r.total ?? total);
    reset();
    router.refresh();
    return null;
  }

  async function openBill() {
    const e = await submit(null);
    if (e) setErr(e);
  }

  const print = (id: string, type: "receipt" | "kitchen") => window.open(`/receipt/${id}?type=${type}&auto=1`, "_blank", "width=420,height=700");

  return (
    <>
      <div className="pos">
        <div className="pos-left">
          <div className="pos-tools">
            <input
              ref={searchRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={onSearchKey}
              placeholder={retail ? L("สแกนบาร์โค้ด หรือพิมพ์ชื่อสินค้า", "Scan a barcode or type a product name") : L("ค้นหาเมนู", "Search the menu")}
              aria-label={L("ค้นหาสินค้า", "Search products")}
            />
            {q && <button className="btn ghost btn-icon" onClick={() => { setQ(""); searchRef.current?.focus(); }} aria-label={L("ล้าง", "Clear")}><X size={18} /></button>}
            <button className={`btn btn-icon ${soldOutMode ? "accent" : "ghost"}`} onClick={() => setSoldOutMode((v) => !v)} title={L("ตั้งสินค้าหมด/มีขาย", "Mark items sold out / available")}>
              {L("หมด", "Out")}
            </button>
            <button data-nosound className="btn btn-icon ghost" onClick={() => setSoundOn(!soundOn)} title={soundOn ? L("ปิดเสียง", "Mute") : L("เปิดเสียง", "Sound on")} aria-label={soundOn ? L("ปิดเสียง", "Mute") : L("เปิดเสียง", "Sound on")}>
              {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
          </div>
          {soundOn && soundLocked && <div className="muted small" style={{ marginBottom: 8 }}>{L("🔊 แตะจอ 1 ครั้งเพื่อเปิดเสียง", "🔊 Tap the screen once to enable sound")}</div>}
          {soldOutMode && <div className="alert warn" style={{ marginBottom: 10 }}>{L("โหมดตั้งสินค้าหมด: แตะสินค้าเพื่อสลับ หมด ↔ มีขาย แล้วกดปุ่ม \"หมด\" อีกครั้งเพื่อกลับไปขาย", "Sold-out mode: tap an item to toggle it, then press the button again to return to selling")}</div>}

          {categories.length > 0 && (
            <div className="chips" role="group" aria-label={L("หมวด", "Categories")}>
              <button className="chip" aria-pressed={cat === "all"} onClick={() => setCat("all")}>{L("ทั้งหมด", "All")}</button>
              {categories.map((c) => <button key={c.id} className="chip" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{pickName(c, lang)}</button>)}
              {hasUncategorized && <button className="chip" aria-pressed={cat === "none"} onClick={() => setCat("none")}>{L("อื่น ๆ", "Other")}</button>}
            </div>
          )}

          {products.length === 0 ? (
            <div className="card empty">
              <p>{L("ยังไม่มีสินค้า/เมนูในร้านนี้", "This shop has no products yet")}</p>
              {canManage && <Link className="btn" href="/products">{L("เพิ่มสินค้า/เมนู", "Add products")}</Link>}
            </div>
          ) : (
            <div className="grid-items">
              {shown.map((p) => (
                <button key={p.id} className={`item-btn${p.soldOut ? " sold-out" : ""}${p.img ? " has-img" : ""}`} onClick={() => tap(p)} disabled={p.soldOut && !soldOutMode}>
                  {!!qtyOf.get(p.id) && <span className="qty-pill">{qtyOf.get(p.id)}</span>}
                  {p.img && <img src={p.img} alt="" className="item-img" loading="lazy" draggable={false} />}
                  <span className="nm">{pickName(p, lang)}</span>
                  {p.groupIds.length > 0 && <span className="opt-mark">{L("มีตัวเลือก", "Options")}</span>}
                  <span className="row between">
                    <span className="pr num">{fmtBaht(p.price)}</span>
                    {p.soldOut && <span className="tag">{L("หมด", "Sold out")}</span>}
                  </span>
                </button>
              ))}
              {!soldOutMode && (
                <button className="item-btn custom" onClick={() => setCustom(true)}>
                  <span className="nm"><Plus size={16} style={{ verticalAlign: -3 }} /> {L("ใส่ราคาเอง", "Custom amount")}</span>
                  <span className="muted small">{L("รายการที่ไม่มีในเมนู", "Item not on the menu")}</span>
                </button>
              )}
              {shown.length === 0 && <div className="muted" style={{ gridColumn: "1 / -1", padding: 12 }}>{L("ไม่พบสินค้าที่ค้นหา", "No matching products")}</div>}
            </div>
          )}
        </div>

        {cartOpen && <div className="cart-back no-print" onClick={() => setCartOpen(false)} aria-hidden="true" />}
        <aside className={`cart${cartOpen ? " open" : ""}`} aria-label={L("ตะกร้า", "Cart")}>
          <div className="cart-head">
            <h2>{L("รายการขาย", "Current sale")} {count > 0 && <span className="badge brand">{count}</span>}</h2>
            {cart.length > 0 && <button className="link-btn" onClick={() => { if (confirm(L("ล้างรายการทั้งหมด?", "Clear the whole sale?"))) reset(); }}>{L("ล้าง", "Clear")}</button>}
            <button className="btn ghost sm btn-icon cart-close" onClick={() => setCartOpen(false)} aria-label={L("ปิด", "Close")} style={{ display: cartOpen ? undefined : "none" }}><X size={16} /></button>
          </div>
          <div className="cart-lines">
            {cart.length === 0 && <div className="empty small">{retail ? <><ScanBarcode size={22} /><br />{L("สแกนหรือแตะสินค้าเพื่อเริ่มขาย", "Scan or tap a product to start")}</> : L("แตะเมนูเพื่อเริ่มขาย", "Tap an item to start")}</div>}
            {cart.map((l) => (
              <div className="cart-line" key={l.key}>
                <div>
                  <div className="nm">{pickName(l, lang)}</div>
                  {l.options && <div className="item-opts">{l.options}</div>}
                  <div className="muted small num">{fmtBaht(l.price)} × {l.qty} = <b>{fmtBaht(l.price * l.qty)}</b></div>
                  <button className="link-btn" onClick={() => editNote(l.key)}>{l.note ? L("แก้หมายเหตุ", "Edit note") : L("+ หมายเหตุ", "+ Note")}</button>
                </div>
                <div className="stepper">
                  <button onClick={() => setQty(l.key, -1)} aria-label={L("ลด", "Less")}>{l.qty === 1 ? <Trash2 size={15} /> : "−"}</button>
                  <span className="num">{l.qty}</span>
                  <button onClick={() => setQty(l.key, 1)} aria-label={L("เพิ่ม", "More")}>+</button>
                </div>
                {l.note && <div className="note">※ {l.note}</div>}
              </div>
            ))}
          </div>
          <div className="cart-foot">
            {!retail && (
              <div className={`form-grid${tables.length > 0 ? " two" : ""}`}>
                {tables.length > 0 && (
                  <select value={tableId} onChange={(e) => setTableId(e.target.value)} aria-label={L("โต๊ะ", "Table")}>
                    <option value="">{L("ไม่ระบุโต๊ะ / กลับบ้าน", "No table / takeaway")}</option>
                    {tables.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                )}
                <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder={L("หมายเหตุบิล", "Order note")} aria-label={L("หมายเหตุบิล", "Order note")} />
              </div>
            )}
            <div className="total-row">
              <span className="muted">{L("รวม", "Total")}</span>
              <span className="big num">{fmtBaht(total)}</span>
            </div>
            {err && <div className="alert error">{err}</div>}
            <div className="row" style={{ flexWrap: "nowrap" }}>
              {payLater && (
                <button className="btn ghost lg grow" disabled={cart.length === 0 || busy} onClick={openBill}>
                  {shop.useKitchen ? L("ส่งครัว จ่ายทีหลัง", "Send, pay later") : L("เปิดบิล จ่ายทีหลัง", "Open bill")}
                </button>
              )}
              <button className="btn lg grow" disabled={cart.length === 0 || busy} onClick={() => { setErr(""); setPaying(true); }}>{L("รับเงิน", "Pay")}</button>
            </div>
          </div>
        </aside>
      </div>

      {count > 0 && !cartOpen && (
        <button className="btn lg cart-fab no-print" onClick={() => setCartOpen(true)}>
          <span className="row"><ShoppingCart size={20} /> {count} {L("รายการ", "items")}</span>
          <span className="num">{fmtBaht(total)}</span>
        </button>
      )}

      {paying && (
        <PayModal lang={lang} title={L("รับเงิน", "Take payment")} subtotal={total} hasPromptpay={shop.hasPromptpay} onConfirm={submit} onClose={() => setPaying(false)} />
      )}

      {picking && (
        <OptionPicker
          lang={lang}
          title={pickName(picking, lang)}
          basePrice={picking.price}
          groups={groupsOf(picking)}
          onClose={() => setPicking(null)}
          onAdd={(c, n) => { add(picking, c, n); setPicking(null); if (retail) searchRef.current?.focus(); }}
        />
      )}

      {custom && (
        <CustomItem
          lang={lang}
          onClose={() => setCustom(false)}
          onAdd={(name, price) => {
            setCart((prev) => [...prev, { key: `c-${Date.now()}`, name, nameEn: "", price, qty: 1, note: "", optionIds: [], options: "" }]);
            setCustom(false);
          }}
        />
      )}

      {done && (
        <div className="modal-back">
          <div className="modal center">
            <div className="ezy-pop"><Ezy mood="saved" tone="happy" col size={72}>{done.paid ? L("บันทึกออเดอร์เรียบร้อยครับ 💚", "Order saved! 💚") : L("เปิดบิลให้แล้วครับ 💚", "Bill opened! 💚")}</Ezy></div>
            <h2>{done.paid ? L("รับเงินแล้ว", "Payment taken") : L("เปิดบิลแล้ว", "Bill opened")} {orderNo(done.number)}</h2>
            {done.queueNo !== null && <div className="stack" style={{ gap: 0, alignItems: "center" }}><span className="muted small">{L("เลขคิว", "Queue no.")}</span><span className="queue-big num">{done.queueNo}</span></div>}
            <div className="pay-total">
              <div className="amt num">{fmtBaht(done.total)}</div>
              {done.change !== null && done.change > 0 && <div className="change-box"><span>{L("เงินทอน", "Change")}</span><span className="num">{fmtBaht(done.change)}</span></div>}
            </div>
            <div className="row" style={{ justifyContent: "center" }}>
              {done.paid && <button className="btn ghost" onClick={() => print(done.orderId, "receipt")}><Printer size={17} /> {L("ใบเสร็จ", "Receipt")}</button>}
              {!retail && <button className="btn ghost" onClick={() => print(done.orderId, "kitchen")}><Printer size={17} /> {L("ใบครัว", "Kitchen slip")}</button>}
            </div>
            <div className="modal-actions">
              <button className="btn lg" autoFocus onClick={() => { setDone(null); if (retail) searchRef.current?.focus(); }}>{L("ขายต่อ", "Next sale")}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function CustomItem({ lang, onAdd, onClose }: { lang: Lang; onAdd: (name: string, price: number) => void; onClose: () => void }) {
  const L = makeL(lang);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const p = round2(Number(price));
  const valid = name.trim().length > 0 && price !== "" && Number.isFinite(p) && p >= 0 && p <= 1_000_000;
  return (
    <div className="modal-back" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form className="modal" onSubmit={(e) => { e.preventDefault(); if (valid) onAdd(name.trim().slice(0, 80), p); }}>
        <h2>{L("ใส่ราคาเอง", "Custom amount")}</h2>
        <div className="form-grid">
          <div>
            <label htmlFor="cname">{L("ชื่อรายการ", "Item name")}</label>
            <input id="cname" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoFocus />
          </div>
          <div>
            <label htmlFor="cprice">{L("ราคา (บาท)", "Price (THB)")}</label>
            <input id="cprice" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9.]/g, ""))} />
          </div>
        </div>
        <div className="modal-actions">
          <button type="button" className="btn ghost" onClick={onClose}>{L("ยกเลิก", "Cancel")}</button>
          <button className="btn" disabled={!valid}>{L("ใส่ตะกร้า", "Add")}</button>
        </div>
      </form>
    </div>
  );
}
