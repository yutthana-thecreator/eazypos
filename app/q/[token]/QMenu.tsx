"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import LanguageToggle from "../../LanguageToggle";
import { api } from "@/lib/client";
import { makeL, pickName, type Lang } from "@/lib/i18n";
import { fmtBaht, round2 } from "@/lib/money";
import { orderNo } from "@/lib/orderDto";
import OptionPicker from "../../components/OptionPicker";
import type { OptChoice, OptGroup } from "@/lib/optionTypes";

type Product = { id: string; name: string; nameEn: string; price: number; categoryId: string | null; soldOut: boolean; img: string | null; groupIds: string[] };
/** บรรทัดในตะกร้า — เมนูไม่มีตัวเลือก key = productId · มีตัวเลือก key แยกตามชุดตัวเลือก */
type CartLine = { key: string; productId: string; qty: number; optionIds: string[]; options: string; extra: number };
type Status = { id: string; number: number; queueNo: number | null; status: string; kitchenStatus: string; total: number; payIntent: string | null; payClaimedAt: string | null; items: { name: string; nameEn: string; qty: number }[] };
type Props = {
  lang: Lang; token: string; shopName: string; tableName: string; categories: { id: string; name: string; nameEn: string }[]; products: Product[];
  /** ร้านตั้งให้จ่ายก่อนส่งครัว */
  prepay: boolean;
  hasPromptpay: boolean;
  optionGroups: OptGroup[];
};
type PayIntent = "promptpay" | "cash";

export default function QMenu({ lang, token, shopName, tableName, categories, products, prepay, hasPromptpay, optionGroups }: Props) {
  const L = makeL(lang);
  const storeKey = `ep_q_${token}`;
  const [cart, setCart] = useState<CartLine[]>([]);
  const [picking, setPicking] = useState<Product | null>(null);
  const groupById = useMemo(() => new Map(optionGroups.map((g) => [g.id, g])), [optionGroups]);
  const groupsOf = (p: Product) => p.groupIds.map((id) => groupById.get(id)).filter((g): g is OptGroup => !!g && g.options.length > 0);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [orders, setOrders] = useState<Status[]>([]);
  const [payWith, setPayWith] = useState<PayIntent>(hasPromptpay ? "promptpay" : "cash");
  const [payQr, setPayQr] = useState<string | null>(null); // orderId ที่กำลังแสดง QR จ่ายเงิน

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const lines = cart.filter((l) => l.qty > 0 && byId.has(l.productId)).map((l) => ({ ...l, p: byId.get(l.productId)!, unit: round2(byId.get(l.productId)!.price + l.extra) }));
  const total = round2(lines.reduce((s, l) => s + l.unit * l.qty, 0));
  const qtyOf = (id: string) => cart.filter((l) => l.productId === id).reduce((n, l) => n + l.qty, 0);
  const count = lines.reduce((n, l) => n + l.qty, 0);

  // ออเดอร์ที่สั่งจากเครื่องนี้ (จำ id ไว้ในเครื่อง) → ถามสถานะทุก 8 วินาที
  const loadStatus = useCallback(async () => {
    let ids: string[] = [];
    try { ids = JSON.parse(localStorage.getItem(storeKey) ?? "[]"); } catch { /* เครื่องปิด storage */ }
    if (!Array.isArray(ids) || ids.length === 0) return;
    const r = await api<{ orders: Status[] }>(`/api/q/${token}/status?ids=${ids.slice(-20).join(",")}`);
    if (r.ok && r.orders) setOrders(r.orders);
  }, [storeKey, token]);

  useEffect(() => {
    loadStatus();
    const t = setInterval(loadStatus, 8000);
    return () => clearInterval(t);
  }, [loadStatus]);

  // เปลี่ยนจำนวนของบรรทัด (key) · เมนูไม่มีตัวเลือกใช้ key = productId
  const change = (key: string, d: number) =>
    setCart((c) => {
      const has = c.some((l) => l.key === key);
      const next = has ? c.map((l) => (l.key === key ? { ...l, qty: Math.max(0, Math.min(99, l.qty + d)) } : l)) : d > 0 ? [...c, { key, productId: key, qty: d, optionIds: [], options: "", extra: 0 }] : c;
      return next.filter((l) => l.qty > 0);
    });
  const addWithOptions = (p: Product, ch: OptChoice, qty: number) =>
    setCart((c) => {
      const key = `${p.id}|${[...ch.optionIds].sort().join(",")}`;
      if (c.some((l) => l.key === key)) return c.map((l) => (l.key === key ? { ...l, qty: Math.min(99, l.qty + qty) } : l));
      return [...c, { key, productId: p.id, qty, optionIds: ch.optionIds, options: ch.text, extra: ch.extra }];
    });

  async function send() {
    setBusy(true);
    setErr("");
    const r = await api<{ orderId: string }>(`/api/q/${token}/order`, "POST", {
      lines: lines.map((l) => ({ productId: l.p.id, qty: l.qty, note: notes[l.key] ?? "", optionIds: l.optionIds })),
      note,
      ...(prepay ? { payIntent: payWith } : {}),
    });
    setBusy(false);
    if (!r.ok || !r.orderId) return setErr(r.message ?? "error");
    try {
      const ids = JSON.parse(localStorage.getItem(storeKey) ?? "[]");
      localStorage.setItem(storeKey, JSON.stringify([...(Array.isArray(ids) ? ids : []), r.orderId].slice(-20)));
    } catch { /* เครื่องปิด storage — สั่งสำเร็จแล้ว แค่ดูสถานะย้อนหลังไม่ได้ */ }
    setCart([]);
    setNotes({});
    setNote("");
    setReview(false);
    await loadStatus();
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (prepay && payWith === "promptpay") setPayQr(r.orderId);
  }

  // ออเดอร์จ่ายก่อน: แจ้งโอน / เปลี่ยนวิธีจ่าย / ยกเลิก
  async function payAction(orderId: string, action: "claim" | "cash" | "promptpay" | "cancel") {
    if (action === "cancel" && !confirm(L("ยกเลิกออเดอร์นี้?", "Cancel this order?"))) return;
    const r = await api(`/api/q/${token}/pay`, "POST", { orderId, action });
    if (!r.ok) alert(r.message ?? "error");
    if (action !== "promptpay") setPayQr(null);
    else if (r.ok) setPayQr(orderId);
    await loadStatus();
  }

  const statusText = (o: Status) => {
    if (o.status === "void") return { text: L("ร้านไม่รับออเดอร์นี้ กรุณาสอบถามพนักงาน", "The shop could not take this order — please ask the staff"), cls: "danger" };
    if (o.kitchenStatus === "pending" && o.payIntent === "promptpay") {
      return o.payClaimedAt
        ? { text: L("แจ้งโอนแล้ว รอร้านตรวจยอด", "Payment sent — shop is checking"), cls: "warn" }
        : { text: L("รอชำระเงิน (PromptPay)", "Waiting for payment (PromptPay)"), cls: "danger" };
    }
    if (o.kitchenStatus === "pending" && o.payIntent === "cash") return { text: L("รอชำระเงินสดที่เคาน์เตอร์", "Pay cash at the counter"), cls: "danger" };
    if (o.kitchenStatus === "pending") return { text: L("ส่งแล้ว รอร้านรับออเดอร์", "Sent — waiting for the shop to accept"), cls: "warn" };
    if (o.kitchenStatus === "new") return { text: L("ร้านรับออเดอร์แล้ว", "Order accepted"), cls: "brand" };
    if (o.kitchenStatus === "preparing") return { text: L("กำลังทำ", "Being prepared"), cls: "brand" };
    if (o.kitchenStatus === "ready") return { text: L("พร้อมเสิร์ฟ", "Ready"), cls: "ok" };
    if (o.status === "paid") return { text: L("ชำระเงินแล้ว", "Paid"), cls: "ok" };
    return { text: L("ร้านรับออเดอร์แล้ว", "Order accepted"), cls: "ok" };
  };

  const groups = [
    ...categories.map((c) => ({ id: c.id, name: pickName(c, lang), items: products.filter((p) => p.categoryId === c.id) })),
    { id: "", name: categories.length ? L("อื่น ๆ", "Other") : "", items: products.filter((p) => !p.categoryId || !categories.some((c) => c.id === p.categoryId)) },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="q-page">
      <div className="q-head">
        <div className="row between">
          <div>
            <h1>{shopName}</h1>
            <div className="muted">{tableName}</div>
          </div>
          <LanguageToggle lang={lang} />
        </div>
      </div>

      {orders.length > 0 && (
        <div style={{ marginBottom: 10 }}>
          {orders.map((o) => {
            const s = statusText(o);
            return (
              <div className="q-status" key={o.id}>
                <div className="row between"><b>{L("ออเดอร์", "Order")} {orderNo(o.number)}{o.queueNo !== null && <span className="queue-badge" style={{ marginLeft: 6 }}>{L("คิว", "Queue")} {o.queueNo}</span>}</b><span className={`badge ${s.cls}`}>{s.text}</span></div>
                <div className="muted small">{o.items.map((i) => `${pickName(i, lang)} ×${i.qty}`).join(", ")} · {fmtBaht(o.total)}</div>
                {o.status === "paid" && ["new", "preparing", "ready"].includes(o.kitchenStatus) && <div className="small" style={{ marginTop: 4 }}><span className="badge ok">{L("ชำระเงินแล้ว", "Paid")}</span></div>}
                {o.status === "open" && o.kitchenStatus === "pending" && o.payIntent && (
                  <div className="q-pay-box">
                    {o.payIntent === "cash" ? (
                      <p>{L(`กรุณาชำระเงินสด ${fmtBaht(o.total)} ที่เคาน์เตอร์ แจ้งเลขออเดอร์ ${orderNo(o.number)} — ร้านจะเริ่มทำหลังรับเงิน`, `Please pay ${fmtBaht(o.total)} cash at the counter and quote order ${orderNo(o.number)} — we start cooking once paid`)}</p>
                    ) : o.payClaimedAt ? (
                      <p>{L("ได้รับแจ้งโอนแล้ว ร้านกำลังตรวจยอด จะเริ่มทำทันทีที่ยืนยัน", "We got your payment notice — the shop is checking and will start once confirmed")}</p>
                    ) : (
                      <p>{L(`สแกน QR PromptPay จ่าย ${fmtBaht(o.total)} แล้วกด "โอนแล้ว" — ร้านจะเริ่มทำหลังตรวจยอด`, `Scan the PromptPay QR to pay ${fmtBaht(o.total)}, then tap "I've paid" — we start once it's confirmed`)}</p>
                    )}
                    <div className="row" style={{ flexWrap: "wrap" }}>
                      {o.payIntent === "promptpay" && !o.payClaimedAt && <button className="btn sm" onClick={() => setPayQr(o.id)}>{L("แสดง QR จ่ายเงิน", "Show payment QR")}</button>}
                      {o.payIntent === "promptpay" && !o.payClaimedAt && <button className="btn ghost sm" onClick={() => payAction(o.id, "cash")}>{L("จ่ายเงินสดแทน", "Pay cash instead")}</button>}
                      {o.payIntent === "cash" && hasPromptpay && <button className="btn ghost sm" onClick={() => payAction(o.id, "promptpay")}>{L("จ่ายผ่าน PromptPay แทน", "Pay by PromptPay instead")}</button>}
                      {!o.payClaimedAt && <button className="btn danger ghost sm" onClick={() => payAction(o.id, "cancel")}>{L("ยกเลิกออเดอร์", "Cancel order")}</button>}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {!prepay && <div className="muted small">{L("ชำระเงินกับพนักงานหรือที่เคาน์เตอร์", "Please pay the staff or at the counter")}</div>}
        </div>
      )}

      {products.length === 0 && <div className="card empty">{L("ร้านยังไม่ได้ใส่เมนู กรุณาสั่งกับพนักงาน", "The menu is not set up yet — please order with the staff")}</div>}

      {groups.map((g) => (
        <section key={g.id || "other"}>
          {g.name && <div className="q-cat">{g.name}</div>}
          {g.items.map((p) => {
            const hasOpts = groupsOf(p).length > 0;
            const qty = qtyOf(p.id);
            return (
              <div className={`q-item${p.img ? " has-img" : ""}`} key={p.id} style={p.soldOut ? { opacity: 0.5 } : undefined}>
                {p.img && <img src={p.img} alt="" className="q-img" loading="lazy" />}
                <div>
                  <div className="nm">{pickName(p, lang)}</div>
                  <div className="pr num">{fmtBaht(p.price)}</div>
                </div>
                {p.soldOut ? (
                  <span className="badge danger">{L("หมด", "Sold out")}</span>
                ) : hasOpts ? (
                  <button className="btn sm" onClick={() => setPicking(p)}>{qty > 0 ? L(`เพิ่ม (${qty})`, `Add (${qty})`) : L("เลือก", "Choose")}</button>
                ) : qty === 0 ? (
                  <button className="btn sm" onClick={() => change(p.id, 1)}>{L("เพิ่ม", "Add")}</button>
                ) : (
                  <div className="stepper">
                    <button onClick={() => change(p.id, -1)} aria-label={L("ลด", "Less")}>−</button>
                    <span className="num">{qty}</span>
                    <button onClick={() => change(p.id, 1)} aria-label={L("เพิ่ม", "More")}>+</button>
                  </div>
                )}
              </div>
            );
          })}
        </section>
      ))}

      {count > 0 && !review && (
        <div className="q-bar">
          <div className="inner">
            <button className="btn lg block" style={{ justifyContent: "space-between" }} onClick={() => { setErr(""); setReview(true); }}>
              <span>{L("ดูรายการ", "Review order")} ({count})</span><span className="num">{fmtBaht(total)}</span>
            </button>
          </div>
        </div>
      )}

      {review && (
        <div className="modal-back">
          <div className="modal">
            <h2>{L("ยืนยันรายการ", "Confirm your order")} · {tableName}</h2>
            <div className="stack" style={{ gap: 10 }}>
              {lines.map((l) => (
                <div key={l.key}>
                  <div className="row between" style={{ flexWrap: "nowrap" }}>
                    <span className="grow">{pickName(l.p, lang)}{l.options && <div className="item-opts">{l.options}</div>}</span>
                    <div className="stepper">
                      <button onClick={() => change(l.key, -1)} aria-label={L("ลด", "Less")}>−</button>
                      <span className="num">{l.qty}</span>
                      <button onClick={() => change(l.key, 1)} aria-label={L("เพิ่ม", "More")}>+</button>
                    </div>
                    <span className="num" style={{ minWidth: 64, textAlign: "right" }}>{fmtBaht(l.unit * l.qty)}</span>
                  </div>
                  <input
                    style={{ minHeight: 38, marginTop: 4 }}
                    value={notes[l.key] ?? ""}
                    onChange={(e) => setNotes((n) => ({ ...n, [l.key]: e.target.value }))}
                    maxLength={120}
                    placeholder={L("หมายเหตุ เช่น ไม่เผ็ด (ไม่บังคับ)", "Note, e.g. no chilli (optional)")}
                    aria-label={`${L("หมายเหตุ", "Note")} ${l.p.name}`}
                  />
                </div>
              ))}
              <div>
                <label htmlFor="qnote">{L("ข้อความถึงร้าน (ไม่บังคับ)", "Message to the shop (optional)")}</label>
                <input id="qnote" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
              </div>
              <div className="total-row"><span className="muted">{L("รวม", "Total")}</span><span className="big num">{fmtBaht(total)}</span></div>
              {prepay && (
                <div>
                  <label>{L("ชำระเงินก่อนร้านเริ่มทำ", "Pay before we start cooking")}</label>
                  <div className="seg" role="group" aria-label={L("วิธีชำระเงิน", "Payment method")}>
                    {hasPromptpay && <button type="button" aria-pressed={payWith === "promptpay"} onClick={() => setPayWith("promptpay")}>{L("สแกนจ่าย PromptPay", "PromptPay QR")}</button>}
                    <button type="button" aria-pressed={payWith === "cash"} onClick={() => setPayWith("cash")}>{L("เงินสดที่เคาน์เตอร์", "Cash at counter")}</button>
                  </div>
                  <div className="muted small" style={{ marginTop: 6 }}>
                    {payWith === "promptpay"
                      ? L("กดยืนยันแล้วจะขึ้น QR ให้สแกนจ่ายตามยอด", "After confirming you'll get a QR for the exact amount")
                      : L("กดยืนยันแล้วไปชำระที่เคาน์เตอร์ แจ้งเลขออเดอร์กับพนักงาน", "After confirming, pay at the counter and quote your order number")}
                  </div>
                </div>
              )}
            </div>
            {err && <div className="alert error" style={{ marginTop: 10 }}>{err}</div>}
            <div className="modal-actions">
              <button className="btn ghost" onClick={() => setReview(false)} disabled={busy}>{L("แก้ไข", "Edit")}</button>
              <button className="btn lg" onClick={send} disabled={busy || lines.length === 0}>
                {busy ? "..." : !prepay ? L("ส่งออเดอร์", "Send order") : payWith === "promptpay" ? L("ยืนยันและจ่าย", "Confirm & pay") : L("ยืนยันออเดอร์", "Confirm order")}
              </button>
            </div>
          </div>
        </div>
      )}

      {picking && (
        <OptionPicker lang={lang} title={pickName(picking, lang)} basePrice={picking.price} groups={groupsOf(picking)}
          onClose={() => setPicking(null)} onAdd={(c, n) => { addWithOptions(picking, c, n); setPicking(null); }} />
      )}

      {payQr && <PayQr lang={lang} token={token} orderId={payQr} onClose={() => setPayQr(null)} onAction={(a) => payAction(payQr, a)} />}
    </div>
  );
}

function PayQr({ lang, token, orderId, onClose, onAction }: { lang: Lang; token: string; orderId: string; onClose: () => void; onAction: (a: "claim" | "cash" | "cancel") => void }) {
  const L = makeL(lang);
  const [d, setD] = useState<{ qrDataUrl: string; amount: number; number: number } | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let alive = true;
    api<{ qrDataUrl: string; amount: number; number: number }>(`/api/q/${token}/pay?orderId=${encodeURIComponent(orderId)}`).then((r) => {
      if (!alive) return;
      if (r.ok && r.qrDataUrl) setD({ qrDataUrl: r.qrDataUrl, amount: r.amount ?? 0, number: r.number ?? 0 });
      else setErr(r.message ?? "error");
    });
    return () => { alive = false; };
  }, [token, orderId]);
  return (
    <div className="modal-back" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal center">
        <h2>{L("สแกนจ่าย PromptPay", "Pay with PromptPay")}{d && ` · ${orderNo(d.number)}`}</h2>
        {err ? <div className="alert error">{err}</div> : !d ? <div className="muted">...</div> : (
          <>
            <div className="pay-total"><div className="amt num">{fmtBaht(d.amount)}</div></div>
            <img src={d.qrDataUrl} alt="PromptPay QR" className="q-pay-qr" />
            <p className="muted small">{L("บันทึกภาพหน้าจอ แล้วเปิดแอปธนาคาร → สแกน → เลือกรูปนี้ ก็ได้ · ยอดตรงตามออเดอร์แล้ว", "You can screenshot this and pick it in your banking app · amount is pre-filled")}</p>
          </>
        )}
        <div className="stack" style={{ gap: 8, marginTop: 12 }}>
          {d && <button className="btn lg block" onClick={() => onAction("claim")}>{L("โอนแล้ว", "I've paid")}</button>}
          <button className="btn ghost block" onClick={() => onAction("cash")}>{L("เปลี่ยนเป็นจ่ายเงินสดที่เคาน์เตอร์", "Pay cash at the counter instead")}</button>
          <button className="btn ghost block" onClick={onClose}>{L("ปิด (เปิด QR อีกครั้งได้จากการ์ดออเดอร์)", "Close (reopen the QR from your order card)")}</button>
        </div>
      </div>
    </div>
  );
}
