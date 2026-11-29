import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requirePage } from "@/lib/context";
import { bkkDateTime } from "@/lib/dates";
import { makeL } from "@/lib/i18n";
import { getLang } from "@/lib/i18n-server";
import { fmtBaht, round2 } from "@/lib/money";
import { orderNo } from "@/lib/orderDto";
import PrintBar from "./PrintBar";

export const dynamic = "force-dynamic";

// หน้าพิมพ์ใบเสร็จ / ใบครัว สำหรับเครื่องพิมพ์ความร้อน 58/80 มม. (พิมพ์ผ่านหน้าต่างพิมพ์ของเบราว์เซอร์)
//   ?type=receipt (ค่าเริ่มต้น) | kitchen · ?auto=1 = เปิดหน้าต่างพิมพ์ทันที
export default async function ReceiptPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ type?: string; auto?: string }> }) {
  const ctx = await requirePage("kitchen", { allowInactive: true });
  const { shop } = ctx;
  const { id } = await params;
  const sp = await searchParams;
  const kitchen = sp.type === "kitchen";
  const lang = await getLang();
  const L = makeL(lang);

  const first = await prisma.order.findFirst({ where: { id, shopId: shop.id }, include: { items: true } });
  if (!first) notFound();
  // จ่ายรวมหลายบิล (payRef) → ใบเสร็จรวมทุกบิลในกลุ่ม · ใบครัวพิมพ์เฉพาะบิลที่เลือก
  const orders =
    !kitchen && first.payRef
      ? await prisma.order.findMany({ where: { shopId: shop.id, payRef: first.payRef }, include: { items: true }, orderBy: { number: "asc" } })
      : [first];
  const head = orders.find((o) => o.id === first.payRef) ?? orders[0];
  const width = shop.paperWidth === 58 ? "w58" : "w80";

  if (kitchen) {
    return (
      <div className="receipt-screen">
        <PrintBar lang={lang} auto={sp.auto === "1"} />
        <div className={`receipt ${width}`}>
          <div className="kitchen-no">{first.queueNo !== null ? `${L("คิว", "Q")} ${first.queueNo}` : orderNo(first.number)}</div>
          {first.queueNo !== null && <div className="c">{orderNo(first.number)}</div>}
          <div className="c">{first.tableName || L("ไม่ระบุโต๊ะ", "No table")} · {bkkDateTime(first.createdAt)}</div>
          <hr />
          {first.items.map((i) => (
            <div key={i.id}>
              <div className="kitchen-item">{i.qty} × {i.name}</div>
              {i.options && <div className="note">{i.options}</div>}
              {i.note && <div className="note">※ {i.note}</div>}
            </div>
          ))}
          {first.note && (<><hr /><div>※ {first.note}</div></>)}
          <hr />
          <div className="c">{first.source === "qr" ? "QR" : first.staffName}</div>
        </div>
      </div>
    );
  }

  const items = orders.flatMap((o) => o.items);
  const subtotal = round2(orders.reduce((s, o) => s + o.subtotal, 0));
  const discount = round2(orders.reduce((s, o) => s + o.discount, 0));
  const total = round2(orders.reduce((s, o) => s + o.total, 0));
  const paid = orders.every((o) => o.status === "paid");
  const voided = orders.some((o) => o.status === "void");
  // ราคารวม VAT แล้ว → แยกแสดงยอดก่อน VAT และ VAT
  const vat = shop.vatRate > 0 ? round2((total * shop.vatRate) / (100 + shop.vatRate)) : 0;
  const method = head.paymentMethod;
  const methodLabel =
    method === "cash" ? L("เงินสด", "Cash") : method === "promptpay" ? "PromptPay" : method === "transfer" ? L("โอนเงิน", "Transfer") : method === "card" ? L("บัตร", "Card") : "-";

  return (
    <div className="receipt-screen">
      <PrintBar lang={lang} auto={sp.auto === "1"} />
      <div className={`receipt ${width}`}>
        <h1>{shop.name}</h1>
        {shop.address && <div className="c">{shop.address}</div>}
        {shop.phone && <div className="c">{L("โทร", "Tel")} {shop.phone}</div>}
        {shop.taxId && <div className="c">{L("เลขประจำตัวผู้เสียภาษี", "Tax ID")} {shop.taxId}</div>}
        <hr />
        <div className="c"><b>{paid ? L("ใบเสร็จรับเงิน", "Receipt") : L("ใบแจ้งยอด (ยังไม่ชำระ)", "Bill (unpaid)")}</b></div>
        {head.queueNo !== null && <div className="c"><div>{L("เลขคิว", "Queue no.")}</div><div className="kitchen-no">{head.queueNo}</div></div>}
        {voided && <div className="c"><b>*** {L("ยกเลิกแล้ว", "VOID")} ***</b></div>}
        <table>
          <tbody>
            <tr><td>{L("เลขที่", "No.")}</td><td className="r">{orders.map((o) => orderNo(o.number)).join(" ")}</td></tr>
            <tr><td>{L("วันที่", "Date")}</td><td className="r">{bkkDateTime(head.paidAt ?? head.createdAt)}</td></tr>
            {head.tableName && <tr><td>{L("โต๊ะ", "Table")}</td><td className="r">{head.tableName}</td></tr>}
            {head.staffName && <tr><td>{L("พนักงาน", "Staff")}</td><td className="r">{head.staffName}</td></tr>}
          </tbody>
        </table>
        <hr />
        <table>
          <tbody>
            {items.map((i) => (
              <tr key={i.id}>
                <td>{i.qty} × {lang === "en" && i.nameEn ? i.nameEn : i.name}{i.qty > 1 && <span> @{fmtBaht(i.price)}</span>}{i.options && <div className="note">{i.options}</div>}</td>
                <td className="r">{fmtBaht(i.price * i.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <hr />
        <table>
          <tbody>
            {discount > 0 && (
              <>
                <tr><td>{L("รวม", "Subtotal")}</td><td className="r">{fmtBaht(subtotal)}</td></tr>
                <tr><td>{L("ส่วนลด", "Discount")}</td><td className="r">−{fmtBaht(discount)}</td></tr>
              </>
            )}
            <tr className="tot"><td>{L("ยอดสุทธิ", "Total")}</td><td className="r">{fmtBaht(total)}</td></tr>
            {vat > 0 && (
              <>
                <tr><td>{L("มูลค่าก่อน VAT", "Before VAT")}</td><td className="r">{fmtBaht(round2(total - vat))}</td></tr>
                <tr><td>VAT {shop.vatRate}%</td><td className="r">{fmtBaht(vat)}</td></tr>
              </>
            )}
            {paid && <tr><td>{L("ชำระด้วย", "Paid by")}</td><td className="r">{methodLabel}</td></tr>}
            {paid && method === "cash" && head.cashReceived !== null && (
              <>
                <tr><td>{L("รับเงิน", "Cash")}</td><td className="r">{fmtBaht(head.cashReceived)}</td></tr>
                <tr><td>{L("เงินทอน", "Change")}</td><td className="r">{fmtBaht(head.changeAmount ?? 0)}</td></tr>
              </>
            )}
          </tbody>
        </table>
        <hr />
        <div className="c">{shop.receiptFooter || L("ขอบคุณที่ใช้บริการ", "Thank you")}</div>
      </div>
    </div>
  );
}
