"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";

export function AdminLogout() {
  return (
    <button className="btn ghost sm" onClick={async () => { await api("/api/auth/logout", "POST"); window.location.href = "/login"; }}>ออกจากระบบ</button>
  );
}

export function PaymentActions({ id, label }: { id: string; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function act(action: "confirm" | "reject") {
    const q = action === "confirm" ? `ยืนยันว่าเงินเข้าแล้ว: ${label}?` : `ปฏิเสธคำขอ: ${label}?`;
    if (!confirm(q)) return;
    setBusy(true);
    const r = await api(`/api/admin/payments/${id}`, "POST", { action });
    setBusy(false);
    if (!r.ok) alert(r.message);
    router.refresh();
  }
  return (
    <span className="row" style={{ justifyContent: "flex-end", flexWrap: "nowrap" }}>
      <button className="btn sm" disabled={busy} onClick={() => act("confirm")}>เงินเข้าแล้ว ยืนยัน</button>
      <button className="btn danger ghost sm" disabled={busy} onClick={() => act("reject")}>ปฏิเสธ</button>
    </span>
  );
}

export function OrgActions({ id, name, suspended, plans }: { id: string; name: string; suspended: boolean; plans: { id: string; name: string }[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function post(body: Record<string, unknown>) {
    setBusy(true);
    const r = await api(`/api/admin/orgs/${id}`, "POST", body);
    setBusy(false);
    if (!r.ok) alert(r.message);
    router.refresh();
  }
  async function manage() {
    setBusy(true);
    const r = await api<{ home: string }>(`/api/admin/orgs/${id}/impersonate`, "POST");
    setBusy(false);
    if (!r.ok) return alert(r.message);
    window.location.href = r.home ?? "/products";
  }
  function trial() {
    const v = prompt(`ต่อวันทดลองให้ "${name}" กี่วัน?`, "7");
    if (v && Number(v) > 0) post({ action: "extendTrial", days: Number(v) });
  }
  function setPlan() {
    const plan = prompt(`ตั้งแพ็กให้ "${name}" (${plans.map((p) => `${p.id} = ${p.name}`).join(", ")})`, plans[0].id);
    if (!plan) return;
    const until = prompt("ใช้ได้ถึงวันที่ (YYYY-MM-DD)");
    if (until) post({ action: "setPlan", plan, until });
  }
  function suspend() {
    if (confirm(suspended ? `ปลดระงับ "${name}"?` : `ระงับ "${name}"? ร้านจะเข้าใช้งานไม่ได้`)) post({ action: suspended ? "unsuspend" : "suspend" });
  }
  return (
    <span className="row" style={{ justifyContent: "flex-end", flexWrap: "nowrap", gap: 6 }}>
      <button className="btn sm" disabled={busy} onClick={manage}>เข้าจัดการร้าน</button>
      <button className="btn ghost sm" disabled={busy} onClick={trial}>ต่อทดลอง</button>
      <button className="btn ghost sm" disabled={busy} onClick={setPlan}>ตั้งแพ็ก</button>
      <button className={`btn sm ${suspended ? "" : "danger ghost"}`} disabled={busy} onClick={suspend}>{suspended ? "ปลดระงับ" : "ระงับ"}</button>
    </span>
  );
}
