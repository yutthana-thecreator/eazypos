// ============================================================================
//  พิมพ์อัตโนมัติผ่าน PrintNode (แบบเดียวกับ Foodville ที่ร้าน Fresh Me Up ใช้อยู่)
//  - เปิดเฉพาะร้านที่ตั้งเครื่องพิมพ์ไว้ใน env PRINTNODE_PRINTERS = {"<shopId>":"<printerId>"} และมี PRINTNODE_API_KEY
//  - ไม่ได้ตั้ง = ไม่ทำอะไร (ร้านอื่นยังพิมพ์ผ่านหน้าใบเสร็จของเบราว์เซอร์เหมือนเดิม)
//  - สร้าง PDF กว้าง 80 มม. ฟอนต์ Sarabun (ภาษาไทย) ส่งแบบ pdf_base64
//  - best-effort: พิมพ์ไม่ได้ ไม่กระทบการขาย (log อย่างเดียว)
// ============================================================================
import { readFileSync } from "fs";
import { join } from "path";
import PDFDocument from "pdfkit";
import { prisma } from "./db";
import { orderNo } from "./orderDto";

const W = 227; // 80 มม.
const M = 12;
const CW = W - M * 2;

function printerFor(shopId: string): string | null {
  try {
    const map = JSON.parse(process.env.PRINTNODE_PRINTERS || "{}") as Record<string, string>;
    const id = String(map[shopId] ?? "").trim();
    return /^\d+$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

/** ร้านนี้เปิดพิมพ์อัตโนมัติไหม (ใช้ตัดสินใจฝั่ง API ก่อนโหลดข้อมูล) */
export function autoPrintEnabled(shopId: string): boolean {
  return !!process.env.PRINTNODE_API_KEY && !!printerFor(shopId);
}

const FONT_DIR = () => join(process.cwd(), "assets", "fonts");
let fonts: { r: Buffer; b: Buffer } | null = null;
function loadFonts() {
  if (!fonts) fonts = { r: readFileSync(join(FONT_DIR(), "Sarabun-Regular.ttf")), b: readFileSync(join(FONT_DIR(), "Sarabun-Bold.ttf")) };
  return fonts;
}

type SlipItem = { name: string; nameEn: string; qty: number; price: number; note: string; options: string };
type SlipData = {
  shopName: string;
  number: number;
  queueNo: number | null;
  tableName: string;
  createdAt: Date;
  items: SlipItem[];
  note: string;
  total: number;
  discount: number;
  paid: boolean;
  method: string | null;
};

const METHOD_LABEL: Record<string, string> = { cash: "เงินสด / Cash", promptpay: "PromptPay / QR", transfer: "โอน / Transfer", card: "บัตร / Card" };
const baht = (n: number) => `฿${Number.isInteger(n) ? n : n.toFixed(2)}`;

function render(doc: PDFKit.PDFDocument, d: SlipData) {
  const center = { width: CW, align: "center" as const };
  const hr = () => {
    doc.moveDown(0.3);
    doc.lineWidth(0.5).dash(2, { space: 2 }).moveTo(M, doc.y).lineTo(W - M, doc.y).stroke().undash();
    doc.moveDown(0.3);
  };
  doc.font("B").fontSize(15).text(d.shopName, M, M, center);
  doc.font("R").fontSize(8).text(d.paid ? "ใบออเดอร์ (ชำระแล้ว)" : "ใบออเดอร์", center);
  hr();
  if (d.queueNo !== null) {
    doc.font("R").fontSize(10).text("คิว / Queue", center);
    doc.font("B").fontSize(34).text(String(d.queueNo), center);
    doc.font("R").fontSize(9).text(orderNo(d.number), center);
  } else {
    doc.font("B").fontSize(28).text(orderNo(d.number), center);
  }
  doc.font("R").fontSize(8).text(d.createdAt.toLocaleString("th-TH", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }), center);
  if (d.tableName) doc.font("B").fontSize(14).text(`โต๊ะ / Table ${d.tableName}`, center);
  if (d.paid) {
    doc.moveDown(0.2);
    doc.font("B").fontSize(20).text("ชำระเงินแล้ว · PAID", center);
    if (d.method) doc.font("R").fontSize(9).text(METHOD_LABEL[d.method] ?? d.method, center);
  }
  hr();
  for (const it of d.items) {
    const prefix = `${it.qty}x `;
    doc.font("R").fontSize(14);
    const indent = doc.widthOfString(prefix);
    const y0 = doc.y;
    doc.text(prefix + it.name, M, y0, { width: CW - 52 });
    const yAfter = doc.y;
    doc.font("B").fontSize(13).text(baht(it.price * it.qty), M, y0, { width: CW, align: "right" });
    doc.y = Math.max(yAfter, doc.y);
    if (it.nameEn && it.nameEn !== it.name) doc.font("R").fontSize(11).fillColor("#555").text(it.nameEn, M + indent, doc.y, { width: CW - 52 - indent }).fillColor("#000");
    if (it.options) doc.font("R").fontSize(11).text(`(${it.options})`, M + indent, doc.y, { width: CW - indent });
    if (it.note) doc.font("B").fontSize(11).text(`* ${it.note}`, M + indent, doc.y, { width: CW - indent });
    doc.moveDown(0.15);
  }
  if (d.note) {
    doc.font("B").fontSize(11).text(`* ${d.note}`, M, doc.y, { width: CW });
  }
  hr();
  if (d.discount > 0) {
    const y = doc.y;
    doc.font("R").fontSize(10).text("ส่วนลด / Discount", M, y, { width: CW - 60 });
    doc.font("R").fontSize(10).text(`-${baht(d.discount)}`, M, y, { width: CW, align: "right" });
  }
  const yT = doc.y;
  doc.font("B").fontSize(14).text("รวม / Total", M, yT, { width: CW - 60 });
  doc.font("B").fontSize(14).text(baht(d.total), M, yT, { width: CW, align: "right" });
  hr();
  doc.font("R").fontSize(8).text("ขอบคุณที่ใช้บริการ / Thank you", center);
  doc.moveDown(1);
}

export async function pdfBase64(d: SlipData): Promise<string> {
  const f = loadFonts();
  const reg = (doc: PDFKit.PDFDocument) => { doc.registerFont("R", f.r); doc.registerFont("B", f.b); doc.font("R"); };
  // รอบแรกวัดความสูง แล้วสร้างจริงด้วยความยาวพอดี (ไม่เปลืองกระดาษ)
  // font: ตั้งฟอนต์เริ่มต้นเป็น Sarabun → pdfkit ไม่ต้องโหลด Helvetica (ไฟล์ .afm) ตอนรันบน Vercel
  const base = join(FONT_DIR(), "Sarabun-Regular.ttf");
  const measure = new PDFDocument({ size: [W, 4000], margin: 0, font: base });
  reg(measure);
  render(measure, d);
  const height = Math.ceil(measure.y) + M;
  measure.end();
  const doc = new PDFDocument({ size: [W, height], margin: 0, font: base });
  reg(doc);
  const chunks: Buffer[] = [];
  doc.on("data", (c: Buffer) => chunks.push(c));
  const done = new Promise<void>((res) => doc.on("end", () => res()));
  render(doc, d);
  doc.end();
  await done;
  return Buffer.concat(chunks).toString("base64");
}

/** สร้าง PDF ใบออเดอร์ของบิลนี้ (ใช้ทดสอบ + ส่งพิมพ์) */
export async function buildSlipPdf(shopId: string, orderId: string): Promise<{ title: string; content: string } | null> {
  const o = await prisma.order.findFirst({ where: { id: orderId, shopId }, include: { items: true, shop: { select: { name: true } } } });
  if (!o) return null;
  const content = await pdfBase64({
    shopName: o.shop.name,
    number: o.number,
    queueNo: o.queueNo,
    tableName: o.tableName,
    createdAt: o.createdAt,
    items: o.items.map((i) => ({ name: i.name, nameEn: i.nameEn, qty: i.qty, price: i.price, note: i.note, options: i.options })),
    note: o.note,
    total: o.total,
    discount: o.discount,
    paid: o.status === "paid",
    method: o.paymentMethod,
  });
  return { title: `EzyPOS ${o.shop.name} ${orderNo(o.number)}`, content };
}

/** ส่งใบออเดอร์ไปเครื่องพิมพ์ของร้าน (ถ้าตั้งไว้) · ไม่ throw */
export async function autoPrintOrders(shopId: string, orderIds: string[]): Promise<void> {
  const printerId = printerFor(shopId);
  const key = process.env.PRINTNODE_API_KEY;
  if (!printerId || !key) return;
  const auth = "Basic " + Buffer.from(key + ":").toString("base64");
  for (const id of orderIds) {
    try {
      const slip = await buildSlipPdf(shopId, id);
      if (!slip) continue;
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 8000);
      const r = await fetch("https://api.printnode.com/printjobs", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: auth },
        body: JSON.stringify({ printerId: Number(printerId), title: slip.title, contentType: "pdf_base64", content: slip.content, source: "EzyPOS" }),
        signal: ctl.signal,
      }).finally(() => clearTimeout(t));
      if (!r.ok) console.error("[autoPrint] PrintNode", r.status, (await r.text().catch(() => "")).slice(0, 200));
    } catch (e) {
      console.error("[autoPrint] failed:", e instanceof Error ? e.message : e);
    }
  }
}
