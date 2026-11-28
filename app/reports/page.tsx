import Link from "next/link";
import { requirePage } from "@/lib/context";
import { addDays, bkkDate, monthStart, readRange } from "@/lib/dates";
import { makeL } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { fmtBaht, round2 } from "@/lib/money";
import { salesReport } from "@/lib/reports";

export const dynamic = "force-dynamic";

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const ctx = await requirePage("manage");
  const sp = await searchParams;
  const { from, to } = readRange(sp.from, sp.to);
  const lang = await getLang();
  const L = makeL(lang);
  const r = await salesReport(ctx.shop.id, from, to);

  const today = bkkDate();
  const presets = [
    { label: L("วันนี้", "Today"), from: today, to: today },
    { label: L("เมื่อวาน", "Yesterday"), from: addDays(today, -1), to: addDays(today, -1) },
    { label: L("7 วัน", "7 days"), from: addDays(today, -6), to: today },
    { label: L("เดือนนี้", "This month"), from: monthStart(today), to: today },
  ];
  const methodLabel = (m: string) =>
    m === "cash" ? L("เงินสด", "Cash") : m === "promptpay" ? "PromptPay" : m === "transfer" ? L("โอน", "Transfer") : m === "card" ? L("บัตร", "Card") : m;
  const maxDay = Math.max(1, ...r.byDay.map((d) => d.total));
  const maxHour = Math.max(1, ...r.byHour.map((h) => h.total));
  const maxStaff = Math.max(1, ...r.byStaff.map((s) => s.total));
  const maxItem =Math.max(1, ...r.topItems.map((i) => i.amount));
  const top = r.topItems.slice(0, 30);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{L("รายงานยอดขาย", "Sales report")}</h1>
          <p className="sub">{ctx.shop.name} · {from === to ? from : `${from} → ${to}`} · {L("นับตามวันที่รับเงิน", "by payment date")}</p>
        </div>
        <a className="btn ghost no-print" href={`/api/reports/csv?from=${from}&to=${to}`}>{L("ดาวน์โหลด CSV", "Download CSV")}</a>
      </div>

      <form className="filter-bar no-print" action="/reports">
        <div><label htmlFor="from">{L("จาก", "From")}</label><input id="from" type="date" name="from" defaultValue={from} max={today} /></div>
        <div><label htmlFor="to">{L("ถึง", "To")}</label><input id="to" type="date" name="to" defaultValue={to} max={today} /></div>
        <button className="btn">{L("ดูรายงาน", "View")}</button>
        {presets.map((p) => (
          <Link key={p.label} className="btn ghost sm" href={`/reports?from=${p.from}&to=${p.to}`} aria-current={from === p.from && to === p.to ? "true" : undefined}>{p.label}</Link>
        ))}
      </form>

      <div className="stats">
        <div className="stat hero"><div className="k">{L("ยอดขายสุทธิ", "Net sales")}</div><div className="v num">{fmtBaht(r.total)}</div></div>
        <div className="stat"><div className="k">{L("จำนวนบิล", "Bills")}</div><div className="v num">{r.orders.toLocaleString("th-TH")}</div></div>
        <div className="stat"><div className="k">{L("เฉลี่ยต่อบิล", "Average bill")}</div><div className="v num">{fmtBaht(r.avgBill)}</div></div>
        <div className="stat"><div className="k">{L("ส่วนลดรวม", "Discounts")}</div><div className="v num">{fmtBaht(r.discount)}</div></div>
        <div className="stat"><div className="k">{L("บิลที่ยกเลิก", "Voided bills")}</div><div className="v num">{r.voids.orders} <span className="muted small">({fmtBaht(r.voids.amount)})</span></div></div>
        {r.itemCost > 0 && (
          <div className="stat"><div className="k">{L("กำไรขั้นต้น (จากต้นทุนสินค้า)", "Gross profit (from item cost)")}</div><div className="v num">{fmtBaht(round2(r.total - r.itemCost))}</div></div>
        )}
      </div>

      {r.orders === 0 ? (
        <div className="card empty">{L("ไม่มียอดขายในช่วงนี้", "No sales in this period")}</div>
      ) : (
        <div className="cols-2">
          <div className="card">
            <h2>{L("แยกตามวิธีชำระ", "By payment method")}</h2>
            <table className="tbl">
              <thead><tr><th>{L("วิธีชำระ", "Method")}</th><th className="right">{L("บิล", "Bills")}</th><th className="right">{L("ยอด", "Amount")}</th></tr></thead>
              <tbody>
                {r.byMethod.map((m) => (
                  <tr key={m.method}><td>{methodLabel(m.method)}</td><td className="right num">{m.orders}</td><td className="right num"><b>{fmtBaht(m.total)}</b></td></tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card">
            <h2>{L("ยอดขายแยกตามพนักงาน", "Sales by staff")}</h2>
            <div className="table-scroll">
              <table className="tbl">
                <thead><tr><th>{L("พนักงาน", "Staff")}</th><th className="right">{L("บิล", "Bills")}</th><th className="right">{L("ส่วนลด", "Discount")}</th><th className="right">{L("ยอดสุทธิ", "Net")}</th></tr></thead>
                <tbody>
                  {r.byStaff.map((s) => (
                    <tr key={s.name || "-"}>
                      <td>{s.name || <span className="muted">{L("ไม่ระบุ", "Unknown")}</span>}<div className="bar-track" style={{ marginTop: 3 }}><div className="bar" style={{ width: `${(s.total / maxStaff) * 100}%`, height: 5 }} /></div></td>
                      <td className="right num">{s.orders.toLocaleString("th-TH")}</td>
                      <td className="right num muted">{s.discount ? fmtBaht(s.discount) : "-"}</td>
                      <td className="right num"><b>{fmtBaht(s.total)}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted small" style={{ margin: "8px 0 0" }}>{L("นับตามคนที่เปิดบิล (โหมดพนักงานใช้ชื่อพนักงาน ไม่เข้าโหมดใช้ชื่อเจ้าของ · ออเดอร์ QR ใช้ชื่อคนกดรับ)", "Counted by who opened the bill (staff mode uses the staff name, otherwise the owner · QR orders use whoever accepted them)")}</p>
          </div>

          <div className="card">
            <h2>{L("ยอดขายตามชั่วโมง", "Sales by hour")}</h2>
            {r.byHour.map((h) => (
              <div className="bar-row" key={h.hour}>
                <span className="num">{String(h.hour).padStart(2, "0")}:00</span>
                <div className="bar-track"><div className="bar" style={{ width: `${(h.total / maxHour) * 100}%` }} /></div>
                <span className="num">{fmtBaht(h.total)}</span>
              </div>
            ))}
          </div>

          {r.byDay.length > 1 && (
            <div className="card">
              <h2>{L("ยอดขายรายวัน", "Sales by day")}</h2>
              {r.byDay.map((d) => (
                <div className="bar-row" key={d.date}>
                  <Link href={`/bills?tab=history&date=${d.date}`} className="num">{d.date.slice(5)}</Link>
                  <div className="bar-track"><div className="bar" style={{ width: `${(d.total / maxDay) * 100}%` }} /></div>
                  <span className="num">{fmtBaht(d.total)} <span className="muted small">({d.orders})</span></span>
                </div>
              ))}
            </div>
          )}

          <div className="card">
            <h2>{L("สินค้าขายดี", "Top products")}</h2>
            <div className="table-scroll">
              <table className="tbl">
                <thead><tr><th>{L("สินค้า", "Product")}</th><th className="right">{L("จำนวน", "Qty")}</th><th className="right">{L("ยอดขาย", "Sales")}</th></tr></thead>
                <tbody>
                  {top.map((i) => (
                    <tr key={i.name}>
                      <td>{i.name}<div className="bar-track" style={{ marginTop: 3 }}><div className="bar" style={{ width: `${(i.amount / maxItem) * 100}%`, height: 5 }} /></div></td>
                      <td className="right num">{i.qty.toLocaleString("th-TH")}</td>
                      <td className="right num"><b>{fmtBaht(i.amount)}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted small" style={{ margin: "8px 0 0" }}>{L("ยอดต่อสินค้าเป็นยอดก่อนหักส่วนลดท้ายบิล", "Per-product sales are before bill-level discounts")}</p>
          </div>
        </div>
      )}
    </>
  );
}
