"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";
import { makeL, type Lang } from "@/lib/i18n";
import { fmtBaht } from "@/lib/money";
import type { Plan, SubState } from "@/lib/plans";

type Props = {
  lang: Lang;
  isOwner: boolean;
  state: SubState;
  daysLeft: number | null;
  endDate: string | null;
  currentPlan: string;
  currentCycle: string;
  plans: Plan[];
  freePlan: Plan;
  /** บิลเดือนนี้ (เฉพาะตอนใช้แพ็กฟรี) */
  freeUsed: number;
  yearlyMonths: number;
  paymentReady: boolean;
  pending: { plan: string; cycle: string; amount: number; date: string } | null;
  history: { id: string; plan: string; cycle: string; amount: number; status: string; date: string }[];
};

export default function BillingClient(p: Props) {
  const L = makeL(p.lang);
  const router = useRouter();
  const [plan, setPlan] = useState(p.pending?.plan ?? (p.currentPlan === "free" ? p.plans[0].id : p.currentPlan));
  const [cycle, setCycle] = useState<"monthly" | "yearly">((p.pending?.cycle ?? p.currentCycle) === "yearly" ? "yearly" : "monthly");
  const [qr, setQr] = useState<{ amount: number; url: string } | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [claimed, setClaimed] = useState(false);

  const planName = (id: string) => {
    const x = [...p.plans, p.freePlan].find((pl) => pl.id === id);
    return x ? (p.lang === "en" ? x.name.en : x.name.th) : id;
  };
  const cycleName = (c: string) => (c === "yearly" ? L("รายปี", "Yearly") : L("รายเดือน", "Monthly"));
  const price = (pl: Plan) => (cycle === "yearly" ? pl.priceTHB * p.yearlyMonths : pl.priceTHB);

  const stateText = {
    trialing: L(`ทดลองใช้ฟรี — เหลือ ${p.daysLeft ?? "-"} วัน`, `Free trial — ${p.daysLeft ?? "-"} days left`),
    active: p.endDate ? L(`ใช้งานได้ถึง ${p.endDate}`, `Active until ${p.endDate}`) : L("ใช้งานได้ (ไม่กำหนดวันหมด)", "Active (no end date)"),
    grace: L(`แพ็กหมดอายุเมื่อ ${p.endDate} — ใช้ต่อได้อีก ${p.daysLeft} วัน`, `Plan expired on ${p.endDate} — ${p.daysLeft} grace days left`),
    free: L(
      `ใช้แพ็กฟรีอยู่ — ขายต่อได้ แต่จำกัด ${p.freePlan.maxShops} ร้าน · พนักงาน ${p.freePlan.maxStaff} คน · โต๊ะ QR ${p.freePlan.maxTables} จุด · สินค้า ${p.freePlan.maxProducts} รายการ · ${p.freePlan.maxOrdersPerMonth} บิลต่อเดือน (เดือนนี้ใช้ไป ${p.freeUsed})`,
      `On the Free plan — you can keep selling, limited to ${p.freePlan.maxShops} shop · ${p.freePlan.maxStaff} staff · ${p.freePlan.maxTables} QR tables · ${p.freePlan.maxProducts} products · ${p.freePlan.maxOrdersPerMonth} bills a month (${p.freeUsed} used this month)`,
    ),
  }[p.state];

  async function showQr() {
    setBusy(true);
    setErr("");
    const r = await api<{ amount: number; qrDataUrl: string }>("/api/billing/qr", "POST", { plan, cycle });
    setBusy(false);
    if (!r.ok || !r.qrDataUrl) return setErr(r.message ?? "error");
    setQr({ amount: r.amount ?? 0, url: r.qrDataUrl });
  }

  async function claim() {
    setBusy(true);
    setErr("");
    const r = await api("/api/billing/claim", "POST", { plan, cycle });
    setBusy(false);
    if (!r.ok) return setErr(r.message ?? "error");
    setQr(null);
    setClaimed(true);
    router.refresh();
  }

  if (!p.isOwner) {
    return (
      <div className="card" style={{ maxWidth: 520 }}>
        <h1>{L("แพ็กเกจ", "Plan")}</h1>
        <div className={`alert ${p.state === "free" ? "warn" : "info"}`}>{stateText}</div>
        <p className="muted" style={{ marginTop: 10 }}>{L("การต่ออายุแพ็กเกจต้องทำโดยเจ้าของร้าน — ออกจากโหมดพนักงานก่อน", "Only the owner can renew the plan — leave staff mode first")}</p>
      </div>
    );
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{L("แพ็กเกจ", "Plan")}</h1>
          <p className="sub">{L("แพ็กปัจจุบัน", "Current plan")}: <b>{planName(p.currentPlan)}</b></p>
        </div>
      </div>
      <div className={`alert ${p.state === "free" || p.state === "grace" ? "warn" : "info"}`} style={{ marginBottom: 14 }}>{stateText}</div>

      {(p.pending || claimed) && (
        <div className="alert success" style={{ marginBottom: 14 }}>
          {L("ได้รับแจ้งโอนแล้ว รอผู้ดูแลระบบตรวจยอดและยืนยัน", "Transfer reported. Waiting for the admin to check and confirm.")}
          {p.pending && <> · {planName(p.pending.plan)} {cycleName(p.pending.cycle)} {fmtBaht(p.pending.amount)} ({p.pending.date})</>}
        </div>
      )}

      <div className="seg" style={{ maxWidth: 320, marginBottom: 12 }} role="group" aria-label={L("รอบบิล", "Billing cycle")}>
        <button type="button" aria-pressed={cycle === "monthly"} onClick={() => { setCycle("monthly"); setQr(null); }}>{L("รายเดือน", "Monthly")}</button>
        <button type="button" aria-pressed={cycle === "yearly"} onClick={() => { setCycle("yearly"); setQr(null); }}>{L(`รายปี (จ่าย ${p.yearlyMonths} เดือน)`, `Yearly (pay ${p.yearlyMonths} months)`)}</button>
      </div>

      <div className="plans" style={{ padding: 0, margin: "0 0 14px" }}>
        {p.plans.map((pl) => (
          <button key={pl.id} type="button" className={`plan${plan === pl.id ? " selected" : ""}`} style={{ textAlign: "left", font: "inherit", cursor: "pointer", color: "inherit" }} onClick={() => { setPlan(pl.id); setQr(null); }} aria-pressed={plan === pl.id}>
            <h2>{p.lang === "en" ? pl.name.en : pl.name.th} {p.currentPlan === pl.id && <span className="badge brand">{L("แพ็กปัจจุบัน", "Current")}</span>}</h2>
            <div className="price num">{fmtBaht(price(pl))}<span className="muted small"> / {cycle === "yearly" ? L("ปี", "year") : L("เดือน", "month")}</span></div>
            <ul>
              <li>{L(`${pl.maxShops} ร้าน/สาขา`, `${pl.maxShops} shop${pl.maxShops > 1 ? "s" : ""}`)}</li>
              <li>{L(`พนักงาน ${pl.maxStaff} คนต่อร้าน`, `${pl.maxStaff} staff per shop`)}</li>
              <li>{L(`โต๊ะ/จุด QR ${pl.maxTables} จุดต่อร้าน`, `${pl.maxTables} QR tables per shop`)}</li>
              <li>{L("ทุกฟีเจอร์: ขาย ครัว QR สต็อก บัญชี รายงาน", "All features: sell, kitchen, QR, stock, accounting, reports")}</li>
            </ul>
          </button>
        ))}
      </div>

      <div className="card" style={{ maxWidth: 520 }}>
        <h2>{L("ชำระเงิน", "Pay")}</h2>
        {!p.paymentReady ? (
          <div className="alert warn">{L("ระบบชำระเงินยังไม่ได้ตั้งค่า กรุณาติดต่อผู้ดูแลระบบ", "Payments are not set up yet. Please contact support.")}</div>
        ) : qr ? (
          <div className="qr-box">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr.url} alt={`PromptPay QR ${qr.amount}`} />
            <div className="pay-total"><div className="amt num">{fmtBaht(qr.amount)}</div><div className="muted small">{planName(plan)} · {cycleName(cycle)}</div></div>
            <p className="muted small">{L("สแกนจ่ายด้วยแอปธนาคาร แล้วกดปุ่มด้านล่าง ผู้ดูแลระบบจะตรวจยอดและเปิดใช้งานให้", "Scan with your banking app, then press the button below. The admin will check the transfer and activate your plan.")}</p>
            <button className="btn lg block" disabled={busy} onClick={claim}>{busy ? "..." : L("โอนแล้ว แจ้งผู้ดูแลระบบ", "I've paid — notify admin")}</button>
          </div>
        ) : (
          <button className="btn lg" disabled={busy} onClick={showQr}>{busy ? "..." : L("แสดง QR ชำระเงิน", "Show payment QR")}</button>
        )}
        {err && <div className="alert error" style={{ marginTop: 10 }}>{err}</div>}
      </div>

      {p.history.length > 0 && (
        <div className="card" style={{ marginTop: 14, maxWidth: 720 }}>
          <h2>{L("ประวัติการชำระ", "Payment history")}</h2>
          <table className="tbl">
            <thead><tr><th>{L("วันที่", "Date")}</th><th>{L("แพ็ก", "Plan")}</th><th className="right">{L("ยอด", "Amount")}</th><th>{L("สถานะ", "Status")}</th></tr></thead>
            <tbody>
              {p.history.map((h) => (
                <tr key={h.id}>
                  <td>{h.date}</td>
                  <td>{planName(h.plan)} · {cycleName(h.cycle)}</td>
                  <td className="right num">{fmtBaht(h.amount)}</td>
                  <td>{h.status === "confirmed" ? <span className="badge ok">{L("ยืนยันแล้ว", "Confirmed")}</span> : <span className="badge danger">{L("ไม่ผ่าน", "Rejected")}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
