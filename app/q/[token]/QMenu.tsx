"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import LanguageToggle from "../../LanguageToggle";
import { api } from "@/lib/client";
import { makeL, pickName, type Lang } from "@/lib/i18n";
import { fmtBaht, round2 } from "@/lib/money";
import { orderNo } from "@/lib/orderDto";

type Product = { id: string; name: string; nameEn: string; price: number; categoryId: string | null; soldOut: boolean; img: string | null };
type Status = { id: string; number: number; status: string; kitchenStatus: string; total: number; items: { name: string; nameEn: string; qty: number }[] };
type Props = { lang: Lang; token: string; shopName: string; tableName: string; categories: { id: string; name: string; nameEn: string }[]; products: Product[] };

export default function QMenu({ lang, token, shopName, tableName, categories, products }: Props) {
  const L = makeL(lang);
  const storeKey = `ep_q_${token}`;
  const [cart, setCart] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [orders, setOrders] = useState<Status[]>([]);

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const lines = Object.entries(cart).filter(([id, q]) => q > 0 && byId.has(id)).map(([id, qty]) => ({ p: byId.get(id)!, qty }));
  const total = round2(lines.reduce((s, l) => s + l.p.price * l.qty, 0));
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

  const change = (id: string, d: number) => setCart((c) => ({ ...c, [id]: Math.max(0, Math.min(99, (c[id] ?? 0) + d)) }));

  async function send() {
    setBusy(true);
    setErr("");
    const r = await api<{ orderId: string }>(`/api/q/${token}/order`, "POST", {
      lines: lines.map((l) => ({ productId: l.p.id, qty: l.qty, note: notes[l.p.id] ?? "" })),
      note,
    });
    setBusy(false);
    if (!r.ok || !r.orderId) return setErr(r.message ?? "error");
    try {
      const ids = JSON.parse(localStorage.getItem(storeKey) ?? "[]");
      localStorage.setItem(storeKey, JSON.stringify([...(Array.isArray(ids) ? ids : []), r.orderId].slice(-20)));
    } catch { /* เครื่องปิด storage — สั่งสำเร็จแล้ว แค่ดูสถานะย้อนหลังไม่ได้ */ }
    setCart({});
    setNotes({});
    setNote("");
    setReview(false);
    await loadStatus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const statusText = (o: Status) => {
    if (o.status === "void") return { text: L("ร้านไม่รับออเดอร์นี้ กรุณาสอบถามพนักงาน", "The shop could not take this order — please ask the staff"), cls: "danger" };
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
                <div className="row between"><b>{L("ออเดอร์", "Order")} {orderNo(o.number)}</b><span className={`badge ${s.cls}`}>{s.text}</span></div>
                <div className="muted small">{o.items.map((i) => `${pickName(i, lang)} ×${i.qty}`).join(", ")} · {fmtBaht(o.total)}</div>
              </div>
            );
          })}
          <div className="muted small">{L("ชำระเงินกับพนักงานหรือที่เคาน์เตอร์", "Please pay the staff or at the counter")}</div>
        </div>
      )}

      {products.length === 0 && <div className="card empty">{L("ร้านยังไม่ได้ใส่เมนู กรุณาสั่งกับพนักงาน", "The menu is not set up yet — please order with the staff")}</div>}

      {groups.map((g) => (
        <section key={g.id || "other"}>
          {g.name && <div className="q-cat">{g.name}</div>}
          {g.items.map((p) => {
            const qty = cart[p.id] ?? 0;
            return (
              <div className={`q-item${p.img ? " has-img" : ""}`} key={p.id} style={p.soldOut ? { opacity: 0.5 } : undefined}>
                {p.img && <img src={p.img} alt="" className="q-img" loading="lazy" />}
                <div>
                  <div className="nm">{pickName(p, lang)}</div>
                  <div className="pr num">{fmtBaht(p.price)}</div>
                </div>
                {p.soldOut ? (
                  <span className="badge danger">{L("หมด", "Sold out")}</span>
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
                <div key={l.p.id}>
                  <div className="row between">
                    <span><b>{l.qty} ×</b> {pickName(l.p, lang)}</span>
                    <span className="num">{fmtBaht(l.p.price * l.qty)}</span>
                  </div>
                  <input
                    style={{ minHeight: 38, marginTop: 4 }}
                    value={notes[l.p.id] ?? ""}
                    onChange={(e) => setNotes((n) => ({ ...n, [l.p.id]: e.target.value }))}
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
            </div>
            {err && <div className="alert error" style={{ marginTop: 10 }}>{err}</div>}
            <div className="modal-actions">
              <button className="btn ghost" onClick={() => setReview(false)} disabled={busy}>{L("แก้ไข", "Edit")}</button>
              <button className="btn lg" onClick={send} disabled={busy || lines.length === 0}>{busy ? "..." : L("ส่งออเดอร์", "Send order")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
