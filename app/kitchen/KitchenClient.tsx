"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import { makeL, pickName, type Lang } from "@/lib/i18n";
import { orderNo, type OrderDTO } from "@/lib/orderDto";
import { alertSound, usePageSound } from "@/lib/sound";

const LATE_MIN = 15; // ตั๋วที่ค้างเกินนี้ขึ้นกรอบแดง

export default function KitchenClient({ lang, useKitchen }: { lang: Lang; useKitchen: boolean }) {
  const L = makeL(lang);
  const [orders, setOrders] = useState<OrderDTO[] | null>(null);
  const [now, setNow] = useState(Date.now());
  const [err, setErr] = useState("");
  const [busyId, setBusyId] = useState("");
  // เสียง: ปี๊บ 3 ครั้งซ้ำทุก 2.5 วิ จนกว่าตั๋วใหม่ทุกใบถูกกด "เริ่มทำ/รับ" (แบบ Foodville) · สวิตช์จำต่อเครื่อง
  const { soundOn, setSoundOn, locked: soundLocked } = usePageSound();
  const seen = useRef<Set<string> | null>(null);
  const [unacked, setUnacked] = useState<Set<string>>(new Set());
  const beep = alertSound;

  const load = useCallback(async () => {
    const r = await api<{ orders: OrderDTO[]; now: string }>("/api/kitchen");
    if (!r.ok || !r.orders) return setErr(r.message ?? "error");
    setErr("");
    // มีตั๋วใหม่ที่ยังไม่เคยเห็น → ส่งเสียง (ไม่ดังตอนโหลดครั้งแรก)
    const list = r.orders;
    const ids = new Set(list.map((o) => o.id));
    if (seen.current) {
      const needsAck = (o: OrderDTO) => o.kitchenStatus === "new" || (o.kitchenStatus === "pending" && !o.payIntent);
      const fresh = r.orders.filter((o) => !seen.current!.has(o.id) && needsAck(o)).map((o) => o.id);
      if (fresh.length) beep();
      // ตั๋วที่ยังเป็น "ใหม่/รอรับ" และยังไม่ได้กด → เตือนซ้ำ
      setUnacked((prev) => new Set([...prev, ...fresh].filter((id) => list.some((o) => o.id === id && needsAck(o)))));
    }
    seen.current = ids;
    setOrders(r.orders);
    setNow(r.now ? new Date(r.now).getTime() : Date.now());
  }, [beep]);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    if (!soundOn || unacked.size === 0) return;
    const t = setInterval(beep, 2500);
    return () => clearInterval(t);
  }, [soundOn, unacked, beep]);

  async function act(o: OrderDTO, action: string) {
    setUnacked((prev) => { const n = new Set(prev); n.delete(o.id); return n; });
    if (action === "reject" && !confirm(L(`ปฏิเสธออเดอร์ ${orderNo(o.number)}?`, `Reject order ${orderNo(o.number)}?`))) return;
    setBusyId(o.id);
    const r = await api(`/api/orders/${o.id}/kitchen`, "POST", { action });
    setBusyId("");
    if (!r.ok) setErr(r.message ?? "error");
    await load();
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
        <button className={`btn sm ${soundOn ? "ghost" : ""}`} onClick={() => setSoundOn(!soundOn)}>{soundOn ? L("🔊 เสียงแจ้งเตือน: เปิด", "🔊 Alert sound: on") : L("🔇 เปิดเสียงแจ้งเตือน", "🔇 Turn on alert sound")}</button>
      </div>
      {soundOn && soundLocked && <div className="alert info" style={{ marginBottom: 12 }}>{L("แตะจอ 1 ครั้งเพื่อให้เสียงแจ้งเตือนทำงาน", "Tap the screen once so alert sounds can play")}</div>}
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
