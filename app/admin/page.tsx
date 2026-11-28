import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { bkkDate, bkkDateTime } from "@/lib/dates";
import { fmtBaht } from "@/lib/money";
import { daysLeft, getPlan, PLANS, PLAN_IDS, subscriptionState } from "@/lib/plans";
import { platformPromptpayId, validPromptpayId } from "@/lib/promptpay";
import { emailConfigured } from "@/lib/email";
import { AdminLogout, OrgActions, PaymentActions } from "./AdminActions";

export const dynamic = "force-dynamic";

// หน้าแอดมินระบบ (ภาษาไทยอย่างเดียว — ใช้เฉพาะเจ้าของ EazyPOS)
export default async function AdminPage() {
  if (!(await isAdmin())) redirect("/login");

  const [pending, orgs, lastPaid, audit] = await Promise.all([
    prisma.paymentRequest.findMany({ where: { status: "pending" }, include: { organization: true }, orderBy: { createdAt: "asc" } }),
    prisma.organization.findMany({
      orderBy: { createdAt: "desc" },
      take: 500,
      include: { users: { where: { role: "owner" }, select: { email: true }, take: 1 }, shops: { select: { id: true, name: true } } },
    }),
    // บิลที่รับเงินล่าสุดของแต่ละร้าน → ดูว่าร้านไหนยังใช้งานอยู่
    prisma.order.groupBy({ by: ["shopId"], where: { status: "paid" }, _max: { paidAt: true }, _count: { _all: true } }),
    prisma.adminAuditLog.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
  ]);
  const lastByShop = new Map(lastPaid.map((r) => [r.shopId, r]));
  const stateLabel = { trialing: "ทดลองใช้", active: "ใช้งาน", grace: "ผ่อนผัน", expired: "หมดอายุ" } as const;
  const stateClass = { trialing: "brand", active: "ok", grace: "warn", expired: "danger" } as const;
  const counts = { trialing: 0, active: 0, grace: 0, expired: 0 };
  for (const o of orgs) counts[subscriptionState(o)]++;
  const mrr = orgs.filter((o) => ["active", "grace"].includes(subscriptionState(o))).reduce((s, o) => s + getPlan(o.plan).priceTHB, 0);

  return (
    <div className="main" style={{ maxWidth: 1200, margin: "0 auto" }}>
      <div className="page-head">
        <div>
          <h1>ผู้ดูแลระบบ EazyPOS</h1>
          <p className="sub">บัญชีร้านทั้งหมด {orgs.length} · รายได้ต่อเดือนโดยประมาณ {fmtBaht(mrr)}</p>
        </div>
        <AdminLogout />
      </div>

      {!validPromptpayId(platformPromptpayId()) && <div className="alert error" style={{ marginBottom: 12 }}>ยังไม่ได้ตั้ง env PROMPTPAY_ID — ร้านค้าจ่ายค่าแพ็กไม่ได้</div>}
      {!emailConfigured() && <div className="alert warn" style={{ marginBottom: 12 }}>ยังไม่ได้ตั้ง env RESEND_API_KEY — ลูกค้าขอลิงก์ลืมรหัสผ่านไม่ได้ และไม่มีอีเมลแจ้งเมื่อร้านแจ้งโอน</div>}

      <div className="stats">
        <div className="stat"><div className="k">ทดลองใช้</div><div className="v">{counts.trialing}</div></div>
        <div className="stat"><div className="k">จ่ายแล้ว</div><div className="v">{counts.active}</div></div>
        <div className="stat"><div className="k">ผ่อนผัน</div><div className="v">{counts.grace}</div></div>
        <div className="stat"><div className="k">หมดอายุ</div><div className="v">{counts.expired}</div></div>
      </div>

      <div className="card" style={{ marginBottom: 14 }}>
        <h2>รอยืนยันการชำระ <span className="badge">{pending.length}</span></h2>
        {pending.length === 0 ? <div className="muted">ไม่มีคำขอค้าง</div> : (
          <div className="table-scroll">
            <table className="tbl">
              <thead><tr><th>วันที่แจ้ง</th><th>ร้าน</th><th>แพ็ก</th><th className="right">ยอดที่ต้องเข้า</th><th></th></tr></thead>
              <tbody>
                {pending.map((p) => (
                  <tr key={p.id}>
                    <td>{bkkDate(p.createdAt)}</td>
                    <td><b>{p.organization.name}</b></td>
                    <td>{getPlan(p.plan).name.th} · {p.cycle === "yearly" ? "รายปี" : "รายเดือน"}</td>
                    <td className="right num"><b>{fmtBaht(p.amount)}</b></td>
                    <td className="right"><PaymentActions id={p.id} label={`${p.organization.name} ${fmtBaht(p.amount)}`} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <h2>บัญชีร้าน</h2>
        <div className="table-scroll">
          <table className="tbl">
            <thead><tr><th>ร้าน / อีเมลเจ้าของ</th><th>สมัคร</th><th>แพ็ก</th><th>สถานะ</th><th>สาขา</th><th>บิลล่าสุด</th><th></th></tr></thead>
            <tbody>
              {orgs.map((o) => {
                const st = subscriptionState(o);
                const left = daysLeft(o);
                const paidRows = o.shops.map((s) => lastByShop.get(s.id)).filter((x) => !!x);
                const last = paidRows.reduce<Date | null>((m, r) => (r!._max.paidAt && (!m || r!._max.paidAt > m) ? r!._max.paidAt : m), null);
                const bills = paidRows.reduce((n, r) => n + r!._count._all, 0);
                return (
                  <tr key={o.id}>
                    <td><b>{o.name}</b>{o.suspended && <span className="badge danger" style={{ marginLeft: 6 }}>ระงับ</span>}<div className="muted small">{o.users[0]?.email ?? "-"}</div></td>
                    <td className="small nowrap">{bkkDate(o.createdAt)}</td>
                    <td>{getPlan(o.plan).name.th}</td>
                    <td><span className={`badge ${stateClass[st]}`}>{stateLabel[st]}</span>{left !== null && st !== "expired" && <div className="muted small">เหลือ {left} วัน</div>}</td>
                    <td className="num">{o.shops.length}</td>
                    <td className="small">{last ? bkkDate(last) : "-"}<div className="muted">{bills.toLocaleString("th-TH")} บิล</div></td>
                    <td className="right"><OrgActions id={o.id} name={o.name} suspended={o.suspended} plans={PLAN_IDS.map((id) => ({ id, name: PLANS[id].name.th }))} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <div className="card" style={{ marginTop: 14 }}>
        <h2>บันทึกการเข้าจัดการร้าน (50 รายการล่าสุด)</h2>
        <p className="muted small">กด &quot;เข้าจัดการร้าน&quot; = เข้าระบบในสิทธิ์เจ้าของร้านนั้น 1 ชม. ตั้งเมนู/ร้าน/พนักงาน/โต๊ะแทนได้ · บันทึกทุกการแก้ไข</p>
        {audit.length === 0 ? <div className="muted">ยังไม่มีรายการ</div> : (
          <div className="table-scroll">
            <table className="tbl">
              <thead><tr><th>เวลา</th><th>ร้าน</th><th>การกระทำ</th><th>รายละเอียด</th></tr></thead>
              <tbody>
                {audit.map((a) => (
                  <tr key={a.id}>
                    <td className="small nowrap">{bkkDateTime(a.createdAt)}</td>
                    <td>{a.orgName}</td>
                    <td>{a.action === "impersonate_start" ? "เริ่มเข้าจัดการ" : a.action === "impersonate_end" ? "กลับหน้าแอดมิน" : "แก้ข้อมูล"}</td>
                    <td className="small">{[a.method, a.path].filter(Boolean).join(" ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
