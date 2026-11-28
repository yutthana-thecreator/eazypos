import { Mail, MessageCircle, Phone } from "lucide-react";
import { supportContact } from "@/lib/support";

// ปุ่มติดต่อทีมงานแบบสั้น — ใช้ในหน้าที่เปิดศูนย์ช่วยเหลือไม่ได้ (ถูกระงับ / ยังไม่ล็อกอิน) · ไม่ตั้ง env = ไม่แสดง
export default function SupportLinks({ title }: { title: string }) {
  const c = supportContact();
  if (!c.lineUrl && !c.phone && !c.email) return null;
  return (
    <div className="support-links">
      <div className="muted small">{title}</div>
      <div className="row" style={{ justifyContent: "center", flexWrap: "wrap" }}>
        {c.lineUrl && <a className="btn ghost sm" href={c.lineUrl} target="_blank" rel="noopener noreferrer"><MessageCircle size={15} /> LINE {c.lineId}</a>}
        {c.phone && <a className="btn ghost sm" href={`tel:${c.phone.replace(/[^0-9+]/g, "")}`}><Phone size={15} /> {c.phone}</a>}
        {c.email && <a className="btn ghost sm" href={`mailto:${c.email}`}><Mail size={15} /> {c.email}</a>}
      </div>
      {c.hours && <div className="muted small">{c.hours}</div>}
    </div>
  );
}
