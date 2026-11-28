"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/client";
import { makeL, type Lang } from "@/lib/i18n";
import { fmtBaht } from "@/lib/money";
import type { ProfitReport } from "@/lib/reports";

type Cat = { key: string; th: string; en: string };
type Entry = { id: string; date: string; type: string; category: string; amount: number; note: string; byName: string };
type Props = { lang: Lang; from: string; to: string; today: string; profit: ProfitReport; entries: Entry[]; expenseCategories: Cat[]; incomeCategories: Cat[] };

export default function AccountingClient(p: Props) {
  const L = makeL(p.lang);
  const router = useRouter();
  const [type, setType] = useState<"expense" | "income">("expense");
  const [date, setDate] = useState(p.today);
  const [category, setCategory] = useState(p.expenseCategories[0].key);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const cats = type === "expense" ? p.expenseCategories : p.incomeCategories;
  const label = (key: string) => {
    const c = [...p.expenseCategories, ...p.incomeCategories].find((x) => x.key === key);
    return c ? (p.lang === "en" ? c.en : c.th) : key;
  };

  function switchType(t: "expense" | "income") {
    setType(t);
    setCategory((t === "expense" ? p.expenseCategories : p.incomeCategories)[0].key);
  }

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const r = await api("/api/accounts", "POST", { type, date, category, amount, note });
    setBusy(false);
    if (!r.ok) return setErr(r.message ?? "error");
    setAmount("");
    setNote("");
    router.refresh();
  }

  async function remove(e: Entry) {
    if (!confirm(L(`ลบรายการ ${label(e.category)} ${fmtBaht(e.amount)}?`, `Delete ${label(e.category)} ${fmtBaht(e.amount)}?`))) return;
    const r = await api(`/api/accounts/${e.id}`, "DELETE");
    if (!r.ok) return alert(r.message);
    router.refresh();
  }

  const expenseRows = p.profit.byCategory.filter((c) => c.type === "expense");

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{L("บัญชีรายรับ-รายจ่าย", "Income & expenses")}</h1>
          <p className="sub">{p.from === p.to ? p.from : `${p.from} → ${p.to}`} · {L("ยอดขายดึงจากบิลอัตโนมัติ คุณกรอกเฉพาะรายจ่ายและรายรับอื่น", "Sales come from your bills automatically; you only enter expenses and other income")}</p>
        </div>
      </div>

      <form className="filter-bar" action="/accounting">
        <div><label htmlFor="from">{L("จาก", "From")}</label><input id="from" type="date" name="from" defaultValue={p.from} /></div>
        <div><label htmlFor="to">{L("ถึง", "To")}</label><input id="to" type="date" name="to" defaultValue={p.to} /></div>
        <button className="btn ghost">{L("ดู", "View")}</button>
      </form>

      <div className="stats">
        <div className="stat"><div className="k">{L("ยอดขาย", "Sales")}</div><div className="v num">{fmtBaht(p.profit.sales)}</div></div>
        <div className="stat"><div className="k">{L("รายรับอื่น", "Other income")}</div><div className="v num">{fmtBaht(p.profit.otherIncome)}</div></div>
        <div className="stat"><div className="k">{L("รายจ่าย", "Expenses")}</div><div className="v num">{fmtBaht(p.profit.expense)}</div></div>
        <div className="stat hero" style={p.profit.profit < 0 ? { background: "var(--danger)", borderColor: "var(--danger)" } : undefined}>
          <div className="k">{p.profit.profit < 0 ? L("ขาดทุน", "Loss") : L("กำไรสุทธิ", "Net profit")}</div>
          <div className="v num">{fmtBaht(Math.abs(p.profit.profit))}</div>
        </div>
      </div>

      <div className="cols-2">
        <form className="card stack" onSubmit={add}>
          <h2>{L("เพิ่มรายการ", "Add an entry")}</h2>
          <div className="seg" role="group" aria-label={L("ประเภท", "Type")}>
            <button type="button" aria-pressed={type === "expense"} onClick={() => switchType("expense")}>{L("รายจ่าย", "Expense")}</button>
            <button type="button" aria-pressed={type === "income"} onClick={() => switchType("income")}>{L("รายรับอื่น", "Other income")}</button>
          </div>
          <div className="form-grid two">
            <div><label htmlFor="adate">{L("วันที่", "Date")}</label><input id="adate" type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></div>
            <div>
              <label htmlFor="acat">{L("หมวด", "Category")}</label>
              <select id="acat" value={category} onChange={(e) => setCategory(e.target.value)}>
                {cats.map((c) => <option key={c.key} value={c.key}>{p.lang === "en" ? c.en : c.th}</option>)}
              </select>
            </div>
            <div><label htmlFor="aamount">{L("จำนวนเงิน (บาท)", "Amount (THB)")}</label><input id="aamount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} required /></div>
            <div><label htmlFor="anote">{L("หมายเหตุ", "Note")}</label><input id="anote" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} /></div>
          </div>
          {err && <div className="alert error">{err}</div>}
          <div><button className="btn" disabled={busy}><Plus size={17} /> {busy ? "..." : L("บันทึก", "Save")}</button></div>
        </form>

        <div className="card">
          <h2>{L("รายจ่ายตามหมวด", "Expenses by category")}</h2>
          {expenseRows.length === 0 ? <div className="muted">{L("ยังไม่มีรายจ่ายในช่วงนี้", "No expenses in this period")}</div> : expenseRows.map((c) => (
            <div className="bar-row" key={c.category} style={{ gridTemplateColumns: "140px 1fr auto" }}>
              <span>{label(c.category)}</span>
              <div className="bar-track"><div className="bar" style={{ width: `${(c.amount / Math.max(1, p.profit.expense)) * 100}%`, background: "var(--accent)" }} /></div>
              <span className="num">{fmtBaht(c.amount)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <h2>{L("รายการที่กรอก", "Entries")} <span className="badge">{p.entries.length}</span></h2>
        {p.entries.length === 0 ? <div className="empty">{L("ยังไม่มีรายการในช่วงนี้", "No entries in this period")}</div> : (
          <div className="table-scroll">
            <table className="tbl">
              <thead><tr><th>{L("วันที่", "Date")}</th><th>{L("ประเภท", "Type")}</th><th>{L("หมวด", "Category")}</th><th>{L("หมายเหตุ", "Note")}</th><th className="right">{L("จำนวนเงิน", "Amount")}</th><th></th></tr></thead>
              <tbody>
                {p.entries.map((e) => (
                  <tr key={e.id}>
                    <td className="nowrap">{e.date}</td>
                    <td>{e.type === "income" ? <span className="badge ok">{L("รายรับ", "Income")}</span> : <span className="badge warn">{L("รายจ่าย", "Expense")}</span>}</td>
                    <td>{label(e.category)}</td>
                    <td className="small">{e.note}{e.byName && <span className="muted"> · {e.byName}</span>}</td>
                    <td className="right num"><b>{fmtBaht(e.amount)}</b></td>
                    <td className="right"><button className="btn danger ghost sm btn-icon" onClick={() => remove(e)} aria-label={L("ลบ", "Delete")}><Trash2 size={15} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
