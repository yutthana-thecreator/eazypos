"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Printer } from "lucide-react";
import PayModal, { type PayChoice } from "../components/PayModal";
import { api } from "@/lib/client";
import { makeL, pickName, type Lang } from "@/lib/i18n";
import { fmtBaht, round2 } from "@/lib/money";
import { orderNo, type OrderDTO } from "@/lib/orderDto";
import { alertSound, announcePaid, usePageSound } from "@/lib/sound";

type Props = {
  lang: Lang;
  tab: "open" | "history";
  date: string;
  today: string;
  initialOpen: OrderDTO[];
  history: OrderDTO[];
  canVoid: boolean;
  hasPromptpay: boolean;
  useKitchen: boolean;
};

const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" });
const print = (id: string, type: "receipt" | "kitchen") => window.open(`/receipt/${id}?type=${type}&auto=1`, "_blank", "width=420,height=700");

export default function BillsClient(p: Props) {
  const L = makeL(p.lang);
  const router = useRouter();
  const [open, setOpen] = useState(p.initialOpen);
  // acceptFirst = ออเดอร์ QR ที่รอรับ → รับเงินแล้วส่งครัวในขั้นเดียว
  const [pay, setPay] = useState<{ orders: OrderDTO[]; title: string; acceptFirst?: boolean; method?: PayChoice["method"]; note?: string } | null>(null);
  const [paid, setPaid] = useState<{ firstOrderId: string; total: number; change: number | null } | null>(null);
  const [err, setErr] = useState("");
  const [busyId, setBusyId] = useState("");
  usePageSound(); // ปลดล็อกเสียงตอนแตะจอครั้งแรก (สวิตช์เปิด/ปิดอยู่ที่หน้าขาย จำต่อเครื่อง)
  // ออเดอร์ QR ใหม่ที่รอรับ → ปี๊บเตือน (ไม่ดังตอนเปิดหน้าครั้งแรก)
  const seenPending = useRef<Set<string> | null>(null);
  useEffect(() => {
    const ids = open.filter((o) => o.kitchenStatus === "pending").map((o) => o.id);
    if (seenPending.current && ids.some((id) => !seenPending.current!.has(id))) alertSound();
    seenPending.current = new Set([...(seenPending.current ?? []), ...ids]);
  }, [open]);

  const reload = useCallback(async () => {
    const r = await api<{ orders: OrderDTO[] }>("/api/orders/open");
    if (r.ok && r.orders) setOpen(r.orders);
  }, []);

  useEffect(() => setOpen(p.initialOpen), [p.initialOpen]);
  // บิลค้างจ่ายเปลี่ยนได้จากเครื่องอื่น/ลูกค้าสั่งผ่าน QR → ดึงใหม่ทุก 8 วินาที (หยุดตอนเปิดหน้าต่างรับเงิน)
  useEffect(() => {
    if (p.tab !== "open" || pay) return;
    const t = setInterval(reload, 8000);
    return () => clearInterval(t);
  }, [p.tab, pay, reload]);

  // จัดกลุ่มตามโต๊ะ: โต๊ะเดียวกันหลายบิล → รับเงินรวมได้
  const groups = useMemo(() => {
    const m = new Map<string, OrderDTO[]>();
    for (const o of open) {
      const key = o.tableName ? `t:${o.tableName}` : `o:${o.id}`;
      m.set(key, [...(m.get(key) ?? []), o]);
    }
    return [...m.values()];
  }, [open]);

  async function kitchen(o: OrderDTO, action: "accept" | "reject") {
    const warnPaid = o.payClaimedAt ? L("\nลูกค้าแจ้งโอนแล้ว — ถ้าเงินเข้าแล้วต้องคืนเงินให้ลูกค้าเอง", "\nThe customer says they paid — refund them yourself if the money arrived") : "";
    if (action === "reject" && !confirm(L(`ปฏิเสธออเดอร์ ${orderNo(o.number)}?`, `Reject order ${orderNo(o.number)}?`) + warnPaid)) return;
    setBusyId(o.id);
    setErr("");
    const r = await api(`/api/orders/${o.id}/kitchen`, "POST", { action });
    setBusyId("");
    if (!r.ok) setErr(r.message ?? "error");
    await reload();
  }

  async function voidBill(o: OrderDTO) {
    const reason = prompt(L(`เหตุผลที่ยกเลิกบิล ${orderNo(o.number)}`, `Reason for voiding bill ${orderNo(o.number)}`));
    if (reason === null) return;
    if (!reason.trim()) return setErr(L("ต้องใส่เหตุผลที่ยกเลิก", "A reason is required"));
    setBusyId(o.id);
    setErr("");
    const r = await api(`/api/orders/${o.id}/void`, "POST", { reason });
    setBusyId("");
    if (!r.ok) return setErr(r.message ?? "error");
    await reload();
    router.refresh();
  }

  async function confirmPay(c: PayChoice): Promise<string | null> {
    if (!pay) return null;
    const r = await api<{ firstOrderId: string; total: number; change: number | null }>("/api/orders/pay", "POST", {
      orderIds: pay.orders.map((o) => o.id),
      method: c.method,
      discount: c.discount,
      cashReceived: c.cashReceived,
      ...(pay.acceptFirst ? { acceptFirst: true } : {}),
    });
    if (!r.ok || !r.firstOrderId) {
      await reload();
      return r.message ?? "error";
    }
    setPay(null);
    setPaid({ firstOrderId: r.firstOrderId, total: r.total ?? 0, change: r.change ?? null });
    announcePaid(r.total ?? 0);
    await reload();
    router.refresh();
    return null;
  }

  const methodLabel = (m: string | null) =>
    m === "cash" ? L("เงินสด", "Cash") : m === "promptpay" ? "PromptPay" : m === "transfer" ? L("โอน", "Transfer") : m === "card" ? L("บัตร", "Card") : "-";

  const renderItems = (o: OrderDTO) => (
    <ul className="bill-items">
      {o.items.map((i) => (
        <li key={i.id}>
          <span>{i.qty} × {pickName(i, p.lang)}{i.options && <span className="item-opts"> ({i.options})</span>}{i.note && <span className="note"> ※ {i.note}</span>}</span>
          <span className="num">{fmtBaht(i.price * i.qty)}</span>
        </li>
      ))}
      {o.note && <li className="note">※ {o.note}</li>}
    </ul>
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{L("บิล", "Bills")}</h1>
          <p className="sub">{L("บิลค้างจ่าย รับเงิน และบิลย้อนหลัง", "Open bills, payments and bill history")}</p>
        </div>
      </div>
      <div className="tabs" role="tablist">
        <Link className="tab" href="/bills" aria-current={p.tab === "open" ? "page" : undefined}>{L("ค้างจ่าย", "Open")} <span className="badge">{open.length}</span></Link>
        <Link className="tab" href={`/bills?tab=history&date=${p.date}`} aria-current={p.tab === "history" ? "page" : undefined}>{L("บิลย้อนหลัง", "History")}</Link>
      </div>
      {err && <div className="alert error" style={{ marginBottom: 12 }}>{err}</div>}

      {p.tab === "open" && (
        open.length === 0 ? (
          <div className="card empty">{L("ไม่มีบิลค้างจ่าย", "No open bills")}</div>
        ) : (
          <div className="cards">
            {groups.map((g) => {
              const payable = g.filter((o) => o.kitchenStatus !== "pending");
              const sum = round2(payable.reduce((s, o) => s + o.subtotal, 0));
              return (
                <div key={g[0].id} className="stack" style={{ gap: 8 }}>
                  {g.length > 1 && (
                    <div className="row between card flat" style={{ padding: "8px 12px" }}>
                      <b>{g[0].tableName} · {g.length} {L("บิล", "bills")}</b>
                      {payable.length > 1 && (
                        <button className="btn sm" onClick={() => setPay({ orders: payable, title: `${L("รับเงินทั้งโต๊ะ", "Pay whole table")} ${g[0].tableName}` })}>
                          {L("รับเงินรวม", "Pay all")} {fmtBaht(sum)}
                        </button>
                      )}
                    </div>
                  )}
                  {g.map((o) => {
                    const pending = o.kitchenStatus === "pending";
                    return (
                      <div key={o.id} className={`bill${pending ? " pending" : ""}`}>
                        <div className="bill-head">
                          <span className="no">{orderNo(o.number)}</span>
                          {o.queueNo !== null && <span className="queue-badge">{L("คิว", "Q")} {o.queueNo}</span>}
                          {o.tableName && <span className="badge brand">{o.tableName}</span>}
                          {o.source === "qr" && <span className="badge warn">QR</span>}
                          <span className="muted small" style={{ marginLeft: "auto" }}>{hhmm(o.createdAt)}</span>
                        </div>
                        {renderItems(o)}
                        <div className="total-row"><span className="muted">{L("รวม", "Total")}</span><b className="num" style={{ fontSize: 18 }}>{fmtBaht(o.subtotal)}</b></div>
                        {pending && o.payIntent ? (
                          <>
                            <div className={`bill-pay-note${o.payClaimedAt ? " claimed" : ""}`}>
                              {o.payIntent === "cash"
                                ? L("ลูกค้าเลือกจ่ายเงินสดที่เคาน์เตอร์ — รับเงินแล้วออเดอร์จะเข้าครัว", "Customer will pay cash at the counter — take payment to send it to the kitchen")
                                : o.payClaimedAt
                                  ? L(`ลูกค้าแจ้งโอน PromptPay แล้ว (${hhmm(o.payClaimedAt)}) — ตรวจยอดเข้าบัญชีก่อนยืนยัน`, `Customer says PromptPay is paid (${hhmm(o.payClaimedAt)}) — check your bank before confirming`)
                                  : L("ลูกค้าเลือกจ่าย PromptPay — ยังไม่ได้แจ้งโอน", "Customer chose PromptPay — not marked as paid yet")}
                            </div>
                            <div className="row">
                              <button className="btn grow" disabled={busyId === o.id} onClick={() => setPay({
                                orders: [o], acceptFirst: true, method: o.payIntent === "promptpay" ? "promptpay" : "cash",
                                title: `${L("รับเงินและส่งครัว", "Take payment & send")} ${orderNo(o.number)}`,
                                note: o.payIntent === "promptpay" ? L("ตรวจว่ายอดเข้าบัญชีร้านจริงก่อนกดยืนยัน", "Make sure the money is in your account before confirming") : undefined,
                              })}>{L("รับเงินและส่งครัว", "Take payment & send")}</button>
                              <button className="btn danger ghost" disabled={busyId === o.id} onClick={() => kitchen(o, "reject")}>{L("ปฏิเสธ", "Reject")}</button>
                            </div>
                          </>
                        ) : pending ? (
                          <div className="row">
                            <button className="btn grow" disabled={busyId === o.id} onClick={() => kitchen(o, "accept")}>{L("รับออเดอร์", "Accept")}</button>
                            <button className="btn danger ghost" disabled={busyId === o.id} onClick={() => kitchen(o, "reject")}>{L("ปฏิเสธ", "Reject")}</button>
                          </div>
                        ) : (
                          <div className="row">
                            <button className="btn grow" onClick={() => setPay({ orders: [o], title: `${L("รับเงินบิล", "Pay bill")} ${orderNo(o.number)}` })}>{L("รับเงิน", "Pay")}</button>
                            <button className="btn ghost btn-icon" onClick={() => print(o.id, "kitchen")} title={L("พิมพ์ใบครัว", "Print kitchen slip")}><Printer size={17} /></button>
                            {p.canVoid && <button className="btn danger ghost sm" disabled={busyId === o.id} onClick={() => voidBill(o)}>{L("ยกเลิก", "Void")}</button>}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )
      )}

      {p.tab === "history" && (
        <>
          <form className="filter-bar" action="/bills">
            <input type="hidden" name="tab" value="history" />
            <div>
              <label htmlFor="date">{L("วันที่", "Date")}</label>
              <input id="date" type="date" name="date" defaultValue={p.date} max={p.today} />
            </div>
            <button className="btn ghost">{L("ดู", "View")}</button>
          </form>
          <div className="card">
            {p.history.length === 0 ? (
              <div className="empty">{L("ไม่มีบิลในวันนี้", "No bills on this date")}</div>
            ) : (
              <div className="table-scroll">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>{L("บิล", "Bill")}</th><th>{L("เวลา", "Time")}</th><th>{L("โต๊ะ", "Table")}</th><th>{L("รายการ", "Items")}</th>
                      <th className="right">{L("ยอดสุทธิ", "Total")}</th><th>{L("ชำระด้วย", "Paid by")}</th><th>{L("พนักงาน", "Staff")}</th><th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {p.history.map((o) => (
                      <tr key={o.id} style={o.status === "void" ? { opacity: 0.6 } : undefined}>
                        <td className="nowrap"><b>{orderNo(o.number)}</b> {o.status === "void" && <span className="badge danger">{L("ยกเลิก", "Void")}</span>}</td>
                        <td className="nowrap">{hhmm(o.paidAt ?? o.createdAt)}</td>
                        <td>{o.tableName || "-"}</td>
                        <td className="small">
                          {o.items.map((i) => `${pickName(i, p.lang)} ×${i.qty}`).join(", ")}
                          {o.status === "void" && o.voidReason && <div className="muted">{L("เหตุผล", "Reason")}: {o.voidReason}</div>}
                        </td>
                        <td className="right num nowrap">{fmtBaht(o.total)}{o.discount > 0 && <div className="muted small">−{fmtBaht(o.discount)}</div>}</td>
                        <td>{o.status === "paid" ? methodLabel(o.paymentMethod) : "-"}</td>
                        <td>{o.staffName || "-"}</td>
                        <td className="nowrap right">
                          {o.status === "paid" && <button className="btn ghost sm btn-icon" onClick={() => print(o.id, "receipt")} title={L("พิมพ์ใบเสร็จ", "Print receipt")}><Printer size={15} /></button>}{" "}
                          {o.status === "paid" && p.canVoid && <button className="btn danger ghost sm" disabled={busyId === o.id} onClick={() => voidBill(o)}>{L("ยกเลิก", "Void")}</button>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {pay && (
        <PayModal
          lang={p.lang}
          title={pay.title}
          subtotal={round2(pay.orders.reduce((s, o) => s + o.subtotal, 0))}
          hasPromptpay={p.hasPromptpay}
          initialMethod={pay.method}
          note={pay.note}
          onConfirm={confirmPay}
          onClose={() => setPay(null)}
        />
      )}

      {paid && (
        <div className="modal-back">
          <div className="modal center">
            <h2>{L("รับเงินแล้ว", "Payment taken")}</h2>
            <div className="pay-total">
              <div className="amt num">{fmtBaht(paid.total)}</div>
              {paid.change !== null && paid.change > 0 && <div className="change-box"><span>{L("เงินทอน", "Change")}</span><span className="num">{fmtBaht(paid.change)}</span></div>}
            </div>
            <button className="btn ghost" onClick={() => print(paid.firstOrderId, "receipt")}><Printer size={17} /> {L("พิมพ์ใบเสร็จ", "Print receipt")}</button>
            <div className="modal-actions"><button className="btn lg" autoFocus onClick={() => setPaid(null)}>{L("ปิด", "Done")}</button></div>
          </div>
        </div>
      )}
    </>
  );
}
