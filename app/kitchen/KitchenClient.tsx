"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import { makeL, pickName, type Lang } from "@/lib/i18n";
import { orderNo, type OrderDTO } from "@/lib/orderDto";

const LATE_MIN = 15; // ตั๋วที่ค้างเกินนี้ขึ้นกรอบแดง

export default function KitchenClient({ lang, useKitchen }: { lang: Lang; useKitchen: boolean }) {
  const L = makeL(lang);
  const [orders, setOrders] = useState<OrderDTO[] | null>(null);
  const [now, setNow] = useState(Date.now());
  const [err, setErr] = useState("");
  const [busyId, setBusyId] = useState("");
  const [sound, setSound] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const seen = useRef<Set<string> | null>(null);

  const beep = useCallback(() => {
    const ctx = audio.current;
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.2, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.5);
  }, []);

  const load = useCallback(async () => {
    const r = await api<{ orders: OrderDTO[]; now: string }>("/api/kitchen");
    if (!r.ok || !r.orders) return setErr(r.message ?? "error");
    setErr("");
    // มีตั๋วใหม่ที่ยังไม่เคยเห็น → ส่งเสียง (ไม่ดังตอนโหลดครั้งแรก)
    const ids = new Set(r.orders.map((o) => o.id));
    if (seen.current && r.orders.some((o) => !seen.current!.has(o.id))) beep();
    seen.current = ids;
    setOrders(r.orders);
    setNow(r.now ? new Date(r.now).getTime() : Date.now());
  }, [beep]);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  async function act(o: OrderDTO, action: string) {
    if (action === "reject" && !confirm(L(`ปฏิเสธออเดอร์ ${orderNo(o.number)}?`, `Reject order ${orderNo(o.number)}?`))) return;
    setBusyId(o.id);
    const r = await api(`/api/orders/${o.id}/kitchen`, "POST", { action });
    setBusyId("");
    if (!r.ok) setErr(r.message ?? "error");
    await load();
  }

  function enableSound() {
    try {
      audio.current = new AudioContext();
      setSound(true);
      beep();
    } catch {
      setSound(false);
    }
  }

  const statusLabel: Record<string, string> = {
    pending: L("รอรับ (QR)", "Waiting (QR)"),
    new: L("ใหม่", "New"),
    preparing: L("กำลังทำ", "Preparing"),
    ready: L("พร้อมเสิร์ฟ", "Ready"),
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{L("จอครัว", "Kitchen")}</h1>
          <p className="sub">{L("อัปเดตเองทุก 5 วินาที", "Refreshes every 5 seconds")}</p>
        </div>
        <button className={`btn sm ${sound ? "ghost" : ""}`} onClick={enableSound} disabled={sound}>{sound ? L("เสียงแจ้งเตือน: เปิด", "Alert sound: on") : L("เปิดเสียงแจ้งเตือน", "Turn on alert sound")}</button>
      </div>
      {!useKitchen && <div className="alert info" style={{ marginBottom: 12 }}>{L("ร้านนี้ปิดการส่งออเดอร์ขึ้นจอครัว — จะเห็นเฉพาะออเดอร์ QR ที่รอรับ", "Kitchen display is off for this shop — only QR orders waiting to be accepted appear here")}</div>}
      {err && <div className="alert error" style={{ marginBottom: 12 }}>{err}</div>}
      {orders === null ? (
        <div className="empty">...</div>
      ) : orders.length === 0 ? (
        <div className="card empty">{L("ไม่มีออเดอร์ค้าง", "No active orders")}</div>
      ) : (
        <div className="kds">
          {orders.map((o) => {
            const mins = Math.max(0, Math.floor((now - new Date(o.createdAt).getTime()) / 60000));
            const late = mins >= LATE_MIN && o.kitchenStatus !== "ready";
            return (
              <div key={o.id} className={`ticket ${o.kitchenStatus}${late ? " late" : ""}`}>
                <div className="ticket-head">
                  <span className="no">{o.queueNo !== null ? <>{L("คิว", "Q")} {o.queueNo}</> : orderNo(o.number)}</span>
                  {o.tableName && <span className="tb">{o.tableName}</span>}
                  <span className="age">{mins} {L("นาที", "min")}</span>
                </div>
                <div className="row" style={{ marginBottom: 6 }}>
                  <span className={`badge ${o.kitchenStatus === "pending" ? "warn" : o.kitchenStatus === "ready" ? "ok" : "brand"}`}>{statusLabel[o.kitchenStatus] ?? o.kitchenStatus}</span>
                  {o.status === "paid" && <span className="badge ok">{L("จ่ายแล้ว", "Paid")}</span>}
                  {o.status === "open" && o.kitchenStatus === "pending" && o.payIntent && <span className="badge danger">{L("รอชำระเงิน", "Awaiting payment")}</span>}
                </div>
                <ul>
                  {o.items.map((i) => (
                    <li key={i.id}><b>{i.qty}×</b> {pickName(i, lang)}{i.options && <span className="note opt">{i.options}</span>}{i.note && <span className="note">※ {i.note}</span>}</li>
                  ))}
                </ul>
                {o.note && <div className="order-note">※ {o.note}</div>}
                <div className="row">
                  {o.kitchenStatus === "pending" && o.payIntent && (
                    <>
                      <div className="grow small muted">{L("รอลูกค้าชำระเงิน — ยังไม่ต้องทำ (แคชเชียร์กด \"รับเงินและส่งครัว\" ที่หน้าบิล)", "Waiting for payment — don't start yet (cashier takes payment on Bills)")}</div>
                      <button className="btn danger ghost sm" disabled={busyId === o.id} onClick={() => act(o, "reject")}>{L("ปฏิเสธ", "Reject")}</button>
                    </>
                  )}
                  {o.kitchenStatus === "pending" && !o.payIntent && (
                    <>
                      <button className="btn grow" disabled={busyId === o.id} onClick={() => act(o, "accept")}>{L("รับออเดอร์", "Accept")}</button>
                      <button className="btn danger ghost" disabled={busyId === o.id} onClick={() => act(o, "reject")}>{L("ปฏิเสธ", "Reject")}</button>
                    </>
                  )}
                  {o.kitchenStatus === "new" && <button className="btn grow" disabled={busyId === o.id} onClick={() => act(o, "start")}>{L("เริ่มทำ", "Start")}</button>}
                  {o.kitchenStatus === "preparing" && <button className="btn grow" disabled={busyId === o.id} onClick={() => act(o, "ready")}>{L("ทำเสร็จ", "Ready")}</button>}
                  {o.kitchenStatus === "ready" && <button className="btn grow" disabled={busyId === o.id} onClick={() => act(o, "done")}>{L("เสิร์ฟแล้ว", "Served")}</button>}
                  {o.kitchenStatus === "new" && <button className="btn ghost" disabled={busyId === o.id} onClick={() => act(o, "ready")}>{L("เสร็จเลย", "Ready now")}</button>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
