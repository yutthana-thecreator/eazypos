"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Plus } from "lucide-react";
import { api } from "@/lib/client";
import { makeL, type Lang } from "@/lib/i18n";
import { SHOP_TYPES, SHOP_TYPE_LABEL, shopDefaults, type ShopType } from "@/lib/shopTypes";

type Shop = {
  useQueue: boolean;
  id: string; name: string; shopType: string; address: string; phone: string; taxId: string; promptpayId: string;
  receiptFooter: string; paperWidth: number; vatRate: number; useKitchen: boolean; qrOrdering: boolean; qrPayMode: string;
};

export default function SettingsClient({ lang, shop, shops, maxShops }: { lang: Lang; shop: Shop; shops: { id: string; name: string }[]; maxShops: number }) {
  const L = makeL(lang);
  const router = useRouter();
  const [f, setF] = useState(shop);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState("restaurant");
  const [branchErr, setBranchErr] = useState("");

  const set = <K extends keyof Shop>(k: K, v: Shop[K]) => setF((x) => ({ ...x, [k]: v }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const r = await api("/api/shop", "PATCH", f);
    setBusy(false);
    setMsg(r.ok ? { ok: true, text: L("บันทึกแล้ว", "Saved") } : { ok: false, text: r.message ?? "error" });
    if (r.ok) router.refresh();
  }

  async function addBranch(e: React.FormEvent) {
    e.preventDefault();
    setBranchErr("");
    const r = await api("/api/shops", "POST", { name: newName, shopType: newType });
    if (!r.ok) return setBranchErr(r.message ?? "error");
    window.location.href = "/settings";
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{L("ตั้งค่าร้าน", "Shop settings")}</h1>
          <p className="sub">{f.name}</p>
        </div>
      </div>
      <div className="cols-2">
        <form className="card stack" onSubmit={save}>
          <h2>{L("ข้อมูลร้าน (แสดงบนใบเสร็จ)", "Shop details (printed on receipts)")}</h2>
          <div className="form-grid two">
            <div>
              <label htmlFor="name">{L("ชื่อร้าน", "Shop name")}</label>
              <input id="name" value={f.name} onChange={(e) => set("name", e.target.value)} maxLength={80} required />
            </div>
            <div>
              <label htmlFor="type">{L("ประเภทร้าน", "Shop type")}</label>
              <select id="type" value={f.shopType} onChange={(e) => { const t = e.target.value as ShopType; setF((x) => ({ ...x, shopType: t, ...shopDefaults(t) })); }}>
                {SHOP_TYPES.map((t) => <option key={t} value={t}>{L(SHOP_TYPE_LABEL[t].th, SHOP_TYPE_LABEL[t].en)}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="phone">{L("เบอร์โทร", "Phone")}</label>
              <input id="phone" value={f.phone} onChange={(e) => set("phone", e.target.value)} maxLength={30} />
            </div>
            <div>
              <label htmlFor="taxId">{L("เลขประจำตัวผู้เสียภาษี (ถ้ามี)", "Tax ID (if any)")}</label>
              <input id="taxId" value={f.taxId} onChange={(e) => set("taxId", e.target.value)} maxLength={20} />
            </div>
          </div>
          <div>
            <label htmlFor="address">{L("ที่อยู่", "Address")}</label>
            <textarea id="address" value={f.address} onChange={(e) => set("address", e.target.value)} maxLength={300} />
          </div>

          <h2 style={{ marginTop: 6 }}>{L("รับเงิน", "Payments")}</h2>
          <div className="form-grid two">
            <div>
              <label htmlFor="pp">{L("เลข PromptPay หรือรหัส QR รับเงิน K SHOP", "PromptPay ID or K SHOP payment QR code")}</label>
              <input id="pp" value={f.promptpayId} onChange={(e) => { const v = e.target.value.replace(/\s+/g, ""); set("promptpayId", v.startsWith("000201") ? v.slice(0, 512) : v.replace(/\D/g, "").slice(0, 13)); }} placeholder={L("เบอร์มือถือ 10 หลัก, เลข 13 หลัก หรือรหัส QR ที่ขึ้นต้น 000201", "10-digit mobile, 13-digit ID, or a QR code starting 000201")} />
              <div className="muted small" style={{ marginTop: 4 }}>
                {f.promptpayId.startsWith("000201")
                  ? L("ใช้ QR รับเงินของร้าน (K SHOP) — ระบบใส่ยอดบิลให้ ลูกค้าสแกนแล้วเงินเข้าบัญชีร้านค้า แอป K SHOP แจ้งเตือนยอดเอง", "Uses your shop's payment QR (K SHOP) with the bill amount filled in. K SHOP alerts you when money arrives.")
                  : L("ใช้สร้าง QR ตามยอดบิลให้ลูกค้าสแกน เงินเข้าบัญชีร้านโดยตรง · ร้านที่มี K SHOP วางรหัส QR รับเงินได้ (สแกน QR ร้านด้วยแอปอ่าน QR แล้วคัดลอกข้อความมาวาง)", "Used to show a QR for the bill amount. Money goes straight to your account. K SHOP shops can paste their payment QR text instead.")}
              </div>
            </div>
            <div>
              <label htmlFor="vat">VAT</label>
              <select id="vat" value={f.vatRate} onChange={(e) => set("vatRate", Number(e.target.value))}>
                <option value={0}>{L("ไม่จด VAT", "Not VAT registered")}</option>
                <option value={7}>{L("7% (ราคาขายรวม VAT แล้ว)", "7% (prices include VAT)")}</option>
              </select>
            </div>
          </div>

          <h2 style={{ marginTop: 6 }}>{L("ใบเสร็จ", "Receipts")}</h2>
          <div className="form-grid two">
            <div>
              <label htmlFor="paper">{L("ขนาดกระดาษ", "Paper width")}</label>
              <select id="paper" value={f.paperWidth} onChange={(e) => set("paperWidth", Number(e.target.value))}>
                <option value={80}>80 mm</option>
                <option value={58}>58 mm</option>
              </select>
            </div>
            <div>
              <label htmlFor="footer">{L("ข้อความท้ายใบเสร็จ", "Receipt footer")}</label>
              <input id="footer" value={f.receiptFooter} onChange={(e) => set("receiptFooter", e.target.value)} maxLength={200} placeholder={L("ขอบคุณที่ใช้บริการ", "Thank you")} />
            </div>
          </div>

          <h2 style={{ marginTop: 6 }}>{L("การทำงาน", "Workflow")}</h2>
          <label className="check"><input type="checkbox" checked={f.useKitchen} onChange={(e) => set("useKitchen", e.target.checked)} /> {L("ส่งออเดอร์ขึ้นจอครัว / จอบาร์", "Send orders to the kitchen / bar display")}</label>
          <label className="check"><input type="checkbox" checked={f.useQueue} onChange={(e) => set("useQueue", e.target.checked)} /> {L("ใช้เลขคิว (พิมพ์บนใบเสร็จ + จอเรียกคิวให้ลูกค้าดู)", "Use queue numbers (on receipts + a customer queue screen)")}</label>
          {f.useQueue && !f.useKitchen && <div className="muted small">{L("จอเรียกคิวต้องเปิดจอครัวด้วย — ครัว/บาร์กด \"ทำเสร็จ\" แล้วเลขคิวจะขึ้นว่า พร้อมรับ", "The queue screen needs the kitchen display — numbers show as ready when the kitchen/bar marks them done")}</div>}
          <label className="check"><input type="checkbox" checked={f.qrOrdering} onChange={(e) => set("qrOrdering", e.target.checked)} /> {L("เปิดให้ลูกค้าสแกน QR สั่งเอง", "Let customers order by scanning a QR")}</label>
          {f.qrOrdering && (
            <div style={{ maxWidth: 460 }}>
              <label htmlFor="qrpay">{L("การชำระเงินของออเดอร์ QR", "Payment for QR orders")}</label>
              <select id="qrpay" value={f.qrPayMode} onChange={(e) => set("qrPayMode", e.target.value)}>
                <option value="later">{L("จ่ายทีหลัง — พนักงานรับออเดอร์ แล้วเก็บเงินตอนท้าย", "Pay later — staff accept, collect payment at the end")}</option>
                <option value="before">{L("จ่ายก่อนส่งครัว — ลูกค้าสแกนจ่าย PromptPay หรือจ่ายเงินสดที่เคาน์เตอร์ก่อน", "Pay first — customer pays by PromptPay or cash at the counter before cooking")}</option>
              </select>
              {f.qrPayMode === "before" && (
                <div className="muted small" style={{ marginTop: 4 }}>
                  {f.promptpayId
                    ? L("ลูกค้าเลือกได้ทั้ง PromptPay และเงินสด · พนักงานกด \"รับเงินและส่งครัว\" ที่หน้าบิลหลังตรวจยอด", "Customers choose PromptPay or cash · staff press \"Take payment & send\" on Bills after checking")
                    : L("ยังไม่ได้ตั้งเลข PromptPay ด้านบน — ลูกค้าจะเลือกได้แค่เงินสดที่เคาน์เตอร์", "No PromptPay number set above — customers can only choose cash at the counter")}
                </div>
              )}
            </div>
          )}

          {msg && <div className={`alert ${msg.ok ? "success" : "error"}`}>{msg.text}</div>}
          <div><button className="btn" disabled={busy}>{busy ? "..." : L("บันทึก", "Save")}</button></div>
        </form>

        <div className="stack">
          <div className="card">
            <h2>{L("ร้าน / สาขา", "Shops / branches")} <span className="badge">{shops.length}/{maxShops}</span></h2>
            <ul style={{ margin: "0 0 12px", paddingLeft: 18 }}>
              {shops.map((s) => <li key={s.id}>{s.name}{s.id === shop.id && <span className="badge brand" style={{ marginLeft: 6 }}>{L("กำลังดู", "Current")}</span>}</li>)}
            </ul>
            {shops.length < maxShops ? (
              <form className="form-grid" onSubmit={addBranch}>
                <div>
                  <label htmlFor="bname">{L("ชื่อสาขาใหม่", "New branch name")}</label>
                  <input id="bname" value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={80} required />
                </div>
                <div>
                  <label htmlFor="btype">{L("ประเภท", "Type")}</label>
                  <select id="btype" value={newType} onChange={(e) => setNewType(e.target.value)}>
                    {SHOP_TYPES.map((t) => <option key={t} value={t}>{L(SHOP_TYPE_LABEL[t].th, SHOP_TYPE_LABEL[t].en)}</option>)}
                  </select>
                </div>
                {branchErr && <div className="alert error">{branchErr}</div>}
                <div><button className="btn ghost"><Plus size={17} /> {L("เพิ่มสาขา", "Add branch")}</button></div>
              </form>
            ) : (
              <p className="muted small">{L("ถึงลิมิตของแพ็กแล้ว — อัปเกรดแพ็กเพื่อเพิ่มสาขา", "Plan limit reached — upgrade to add branches")}</p>
            )}
            <p className="muted small" style={{ marginTop: 10 }}>{L("แต่ละสาขามีสินค้า สต็อก พนักงาน และรายงานแยกกัน · สลับสาขาได้ที่เมนูซ้ายบน", "Each branch has its own products, stock, staff and reports. Switch branches from the top of the menu.")}</p>
          </div>
          <div className="card">
            <h2>{L("การพิมพ์ใบเสร็จ", "Printing receipts")}</h2>
            <p className="small muted" style={{ margin: 0 }}>
              {L(
                "EzyPOS พิมพ์ผ่านหน้าต่างพิมพ์ของเบราว์เซอร์ ใช้ได้กับเครื่องพิมพ์ความร้อน 58/80 มม. ที่ติดตั้งไว้ในเครื่อง (USB / Bluetooth / Wi-Fi) ตั้งเครื่องพิมพ์นั้นเป็นค่าเริ่มต้น และตั้งขอบกระดาษเป็น \"ไม่มี\" ในหน้าต่างพิมพ์ครั้งแรก",
                "EzyPOS prints through the browser print dialog and works with any 58/80 mm thermal printer installed on the device (USB / Bluetooth / Wi-Fi). Make it the default printer and set margins to \"None\" the first time.",
              )}
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
