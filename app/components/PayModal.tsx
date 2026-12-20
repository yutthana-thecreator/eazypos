"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import { makeL, type Lang } from "@/lib/i18n";
import { fmtBaht, round2 } from "@/lib/money";

export type PayChoice = { method: "cash" | "promptpay" | "transfer" | "card"; discount: number; cashReceived: number | null };

type Props = {
  lang: Lang;
  title: string;
  subtotal: number;
  hasPromptpay: boolean;
  /** คืนข้อความ error (หรือ null ถ้าสำเร็จ — ผู้เรียกปิด modal เอง) */
  onConfirm: (c: PayChoice) => Promise<string | null>;
  onClose: () => void;
  /** วิธีชำระที่เลือกไว้ก่อน (เช่น ลูกค้าเลือกมาจาก QR) */
  initialMethod?: PayChoice["method"];
  /** ข้อความเตือนด้านบน (เช่น ลูกค้าแจ้งโอนแล้ว) */
  note?: string;
};

// ปุ่มเงินสดด่วน: พอดี + ธนบัตรที่ปัดขึ้นจากยอด
function quickCash(total: number): number[] {
  const out = new Set<number>();
  for (const step of [20, 50, 100, 500, 1000]) {
    const v = Math.ceil(total / step) * step;
    if (v > total) out.add(v);
  }
  return [...out].sort((a, b) => a - b).slice(0, 3);
}

export default function PayModal({ lang, title, subtotal, hasPromptpay, onConfirm, onClose, initialMethod, note }: Props) {
  const L = makeL(lang);
  const [method, setMethod] = useState<PayChoice["method"]>(initialMethod ?? "cash");
  const [discountText, setDiscountText] = useState("");
  const [cashText, setCashText] = useState("");
  const [qr, setQr] = useState<{ amount: number; url: string; merchant: string } | null>(null);
  const [qrErr, setQrErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const discount = useMemo(() => {
    const d = round2(Number(discountText) || 0);
    return d > 0 ? Math.min(d, subtotal) : 0;
  }, [discountText, subtotal]);
  const total = round2(subtotal - discount);
  const cash = cashText === "" ? total : round2(Number(cashText) || 0);
  const change = round2(cash - total);

  // PromptPay: สร้าง QR ตามยอดสุทธิ (สร้างใหม่เมื่อยอดเปลี่ยน)
  useEffect(() => {
    if (method !== "promptpay" || total <= 0) return;
    let alive = true;
    setQr(null);
    setQrErr("");
    const t = setTimeout(async () => {
      const r = await api<{ qrDataUrl: string; amount: number; merchant?: string }>("/api/promptpay/qr", "POST", { amount: total });
      if (!alive) return;
      if (r.ok && r.qrDataUrl) setQr({ amount: r.amount ?? total, url: r.qrDataUrl, merchant: r.merchant ?? "" });
      else setQrErr(r.message ?? "error");
    }, 250);
    return () => { alive = false; clearTimeout(t); };
  }, [method, total]);

  async function confirm() {
    setBusy(true);
    setErr("");
    const e = await onConfirm({ method, discount, cashReceived: method === "cash" ? cash : null });
    if (e) {
      setErr(e);
      setBusy(false);
    }
  }

  const methods: { id: PayChoice["method"]; label: string }[] = [
    { id: "cash", label: L("เงินสด", "Cash") },
    { id: "promptpay", label: "PromptPay" },
    { id: "transfer", label: L("โอน", "Transfer") },
    { id: "card", label: L("บัตร", "Card") },
  ];
  const cashShort = method === "cash" && change < 0;

  return (
    <div className="modal-back">
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <h2>{title}</h2>
        {note && <div className="alert warn" style={{ marginBottom: 8 }}>{note}</div>}
        <div className="pay-total">
          <div className="muted small">{L("ยอดที่ต้องชำระ", "Amount due")}</div>
          <div className="amt num">{fmtBaht(total)}</div>
          {discount > 0 && <div className="muted small num">{fmtBaht(subtotal)} − {fmtBaht(discount)}</div>}
        </div>

        <div className="seg" role="group" aria-label={L("วิธีชำระ", "Payment method")}>
          {methods.map((m) => (
            <button key={m.id} type="button" aria-pressed={method === m.id} onClick={() => setMethod(m.id)}>{m.label}</button>
          ))}
        </div>

        {method === "cash" && (
          <div style={{ marginTop: 12 }}>
            <label htmlFor="cash">{L("รับเงินมา (บาท)", "Cash received (THB)")}</label>
            <input id="cash" inputMode="decimal" value={cashText} placeholder={String(total)} onChange={(e) => setCashText(e.target.value.replace(/[^0-9.]/g, ""))} />
            <div className="quick-cash">
              <button type="button" onClick={() => setCashText("")}>{L("พอดี", "Exact")}</button>
              {quickCash(total).map((v) => <button key={v} type="button" onClick={() => setCashText(String(v))}>{v.toLocaleString("th-TH")}</button>)}
            </div>
            <div className={`change-box${cashShort ? " short" : ""}`}>
              <span>{cashShort ? L("ยังขาด", "Short by") : L("เงินทอน", "Change")}</span>
              <span className="num">{fmtBaht(Math.abs(change))}</span>
            </div>
          </div>
        )}

        {method === "promptpay" && (
          <div className="qr-box" style={{ marginTop: 12 }}>
            {!hasPromptpay ? (
              <div className="alert warn">{L("ยังไม่ได้ตั้งเลข PromptPay ของร้าน — ตั้งได้ที่เมนู ตั้งค่าร้าน", "No PromptPay ID set for this shop yet — add it under Settings")}</div>
            ) : qrErr ? (
              <div className="alert error">{qrErr}</div>
            ) : qr ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qr.url} alt={`PromptPay QR ${qr.amount}`} />
                {qr.merchant && <div className="small"><b>K SHOP · {qr.merchant}</b></div>}
                <div className="muted small">{qr.merchant
                  ? L("ให้ลูกค้าสแกน รอแอป K SHOP แจ้งเงินเข้าตรงยอด แล้วกดยืนยัน", "Let the customer scan, wait for K SHOP to announce the amount, then confirm")
                  : L("ให้ลูกค้าสแกน แล้วตรวจยอดเข้าบัญชีก่อนกดยืนยัน", "Let the customer scan, then check the money arrived before confirming")}</div>
              </>
            ) : (
              <div className="muted">...</div>
            )}
          </div>
        )}

        {(method === "transfer" || method === "card") && (
          <div className="alert info" style={{ marginTop: 12 }}>
            {L("ระบบบันทึกวิธีชำระไว้เท่านั้น — ตรวจยอดเข้าเองก่อนกดยืนยัน", "EzyPOS only records the method — check the payment yourself before confirming")}
          </div>
        )}

        <div style={{ marginTop: 12 }}>
          <label htmlFor="discount">{L("ส่วนลด (บาท)", "Discount (THB)")}</label>
          <input id="discount" inputMode="decimal" value={discountText} placeholder="0" onChange={(e) => setDiscountText(e.target.value.replace(/[^0-9.]/g, ""))} />
        </div>

        {err && <div className="alert error" style={{ marginTop: 10 }}>{err}</div>}
        <div className="modal-actions">
          <button type="button" className="btn ghost" onClick={onClose} disabled={busy}>{L("ยกเลิก", "Cancel")}</button>
          <button type="button" className="btn lg" onClick={confirm} disabled={busy || cashShort || (method === "promptpay" && !hasPromptpay)}>
            {busy ? "..." : method === "cash" ? L("รับเงิน", "Take payment") : L("ได้รับเงินแล้ว", "Payment received")}
          </button>
        </div>
      </div>
    </div>
  );
}
