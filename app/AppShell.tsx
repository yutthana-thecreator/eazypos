"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ShoppingCart, Receipt, ChefHat, Package, Boxes, Wallet, ChartColumn, QrCode, Users, Settings, CreditCard, LogOut, Menu, Lock, LockOpen, X, LifeBuoy, MonitorPlay
} from "lucide-react";
import LanguageToggle from "./LanguageToggle";
import PinPad from "./PinPad";
import Ezy, { EzyAvatar, type EzyMood } from "./components/Ezy";
import { api } from "@/lib/client";
import { makeL, type Lang } from "@/lib/i18n";
import { can, type Capability, type Role } from "@/lib/roles";

type StaffLite = { id: string; name: string; role: string };

type Props = {
  lang: Lang;
  role: Role;
  shopId: string;
  shopName: string;
  useKitchen: boolean;
  useQueue: boolean;
  shopType: string;
  qrOrdering: boolean;
  shops: { id: string; name: string }[];
  staffList: StaffLite[];
  actorName: string;
  staffMode: boolean;
  banner: string | null;
  /** ชื่อร้านที่แอดมินระบบกำลังเข้าจัดการแทน (null = ไม่ได้เข้าจัดการแทน) */
  impersonating: string | null;
  children: React.ReactNode;
};

export default function AppShell(p: Props) {
  const L = makeL(p.lang);
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [modal, setModal] = useState<null | "enter" | "exit">(null);
  const [pending, setPending] = useState(0);

  // จำนวนออเดอร์ QR ที่รอรับ → จุดแจ้งเตือนที่เมนู (ดึงทุก 15 วินาที)
  useEffect(() => {
    if (p.role === "kitchen" && !p.useKitchen) return;
    let alive = true;
    const load = async () => {
      const r = await api<{ pending: number }>("/api/orders/pending");
      if (alive && r.ok) setPending(r.pending ?? 0);
    };
    load();
    const t = setInterval(load, 15000);
    return () => { alive = false; clearInterval(t); };
  }, [p.role, p.useKitchen, p.shopId]);

  useEffect(() => setOpen(false), [pathname]);

  // มือถือ: เมนูเปิดอยู่ → กด Esc ปิด + ล็อกไม่ให้หน้าหลังเลื่อน
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open]);

  // ปัดซ้ายบนเมนูหรือพื้นหลังมืด → ปิดเมนู (ปัดแนวตั้งยังเลื่อนรายการเมนูได้ตามปกติ)
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => { const t = e.touches[0]; swipe.current = { x: t.clientX, y: t.clientY }; };
  const onTouchEnd = (e: React.TouchEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - s.x;
    if (dx < -50 && Math.abs(dx) > Math.abs(t.clientY - s.y)) setOpen(false);
  };

  const items: { href: string; label: string; icon: React.ReactNode; cap: Capability; dot?: number; hide?: boolean }[] = [
    { href: "/pos", label: L("ขาย", "Sell"), icon: <ShoppingCart size={19} />, cap: "sell" },
    { href: "/bills", label: L("บิล", "Bills"), icon: <Receipt size={19} />, cap: "sell", dot: p.useKitchen ? 0 : pending },
    { href: "/kitchen", label: p.shopType === "cafe" ? L("จอบาร์", "Bar") : L("ครัว", "Kitchen"), icon: <ChefHat size={19} />, cap: "kitchen", dot: pending, hide: !p.useKitchen },
    { href: "/queue", label: L("จอเรียกคิว", "Queue screen"), icon: <MonitorPlay size={19} />, cap: "kitchen", hide: !p.useQueue || !p.useKitchen },
    { href: "/products", label: L("สินค้า/เมนู", "Products"), icon: <Package size={19} />, cap: "manage" },
    { href: "/stock", label: L("สต็อก", "Stock"), icon: <Boxes size={19} />, cap: "manage" },
    { href: "/tables", label: L("โต๊ะ & QR", "Tables & QR"), icon: <QrCode size={19} />, cap: "manage", hide: p.shopType === "retail" && !p.qrOrdering },
    { href: "/reports", label: L("รายงาน", "Reports"), icon: <ChartColumn size={19} />, cap: "manage" },
    { href: "/accounting", label: L("บัญชี", "Accounting"), icon: <Wallet size={19} />, cap: "manage" },
    { href: "/staff", label: L("พนักงาน", "Staff"), icon: <Users size={19} />, cap: "admin" },
    { href: "/settings", label: L("ตั้งค่าร้าน", "Settings"), icon: <Settings size={19} />, cap: "admin" },
    { href: "/billing", label: L("แพ็กเกจ", "Plan"), icon: <CreditCard size={19} />, cap: "admin" },
    { href: "/help", label: L("ช่วยเหลือ", "Help"), icon: <LifeBuoy size={19} />, cap: "kitchen" }, // ทุกบทบาทเห็น
  ];
  const visible = items.filter((i) => !i.hide && can(p.role, i.cap));
  const current = visible.find((i) => pathname === i.href || pathname.startsWith(i.href + "/"));

  async function switchShop(id: string) {
    const r = await api("/api/shops/switch", "POST", { shopId: id });
    if (r.ok) window.location.href = "/pos";
  }

  async function backToAdmin() {
    await api("/api/admin/impersonate/stop", "POST");
    window.location.href = "/admin";
  }

  async function logout() {
    if (!confirm(L("ออกจากระบบบนเครื่องนี้?", "Log out on this device?"))) return;
    await api("/api/auth/logout", "POST");
    window.location.href = "/login";
  }

  const roleLabel: Record<Role, string> = {
    owner: L("เจ้าของ", "Owner"),
    manager: L("ผู้จัดการ", "Manager"),
    cashier: L("แคชเชียร์", "Cashier"),
    kitchen: L("ครัว", "Kitchen"),
  };

  return (
    <div className="shell">
      {open && <div className="side-back no-print" onClick={() => setOpen(false)} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} aria-hidden="true" />}
      <aside className={`side no-print${open ? " open" : ""}`} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div className="side-top">
          <Link href="/pos" className="logo" onClick={() => setOpen(false)}>
            <EzyAvatar mood="hello" size={36} />
            <span>Eazy<b>POS</b></span>
          </Link>
          <button className="side-close" onClick={() => setOpen(false)} aria-label={L("ปิดเมนู", "Close menu")}><X size={20} /></button>
        </div>
        <div className="side-shop">
          <strong>{p.shopName}</strong>
          {p.shops.length > 1 && (
            <select value={p.shopId} onChange={(e) => switchShop(e.target.value)} aria-label={L("เลือกสาขา", "Switch branch")}>
              {p.shops.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
        </div>
        {visible.map((i) => (
          <Link key={i.href} href={i.href} className="nav-link" aria-current={current?.href === i.href ? "page" : undefined} onClick={() => setOpen(false)}>
            {i.icon}
            <span>{i.label}</span>
            {!!i.dot && <span className="nav-dot">{i.dot}</span>}
          </Link>
        ))}
        <div className="side-foot">
          {can(p.role, "sell") && <BuddyNote lang={p.lang} />}
          <div className="who">
            <strong>{p.actorName}</strong>
            {roleLabel[p.role]}
          </div>
          {p.staffMode ? (
            <button className="side-btn" onClick={() => setModal("exit")}><LockOpen size={16} /> {L("ออกจากโหมดพนักงาน", "Exit staff mode")}</button>
          ) : (
            p.staffList.length > 0 && (
              <button className="side-btn" onClick={() => setModal("enter")}><Lock size={16} /> {L("เข้าโหมดพนักงาน", "Staff mode")}</button>
            )
          )}
          {p.staffMode && p.staffList.length > 1 && (
            <button className="side-btn" onClick={() => setModal("enter")}><Users size={16} /> {L("เปลี่ยนพนักงาน", "Switch staff")}</button>
          )}
          {p.impersonating ? (
            <button className="side-btn" onClick={backToAdmin}><LogOut size={16} /> {L("กลับหน้าแอดมิน", "Back to admin")}</button>
          ) : (
            !p.staffMode && <button className="side-btn" onClick={logout}><LogOut size={16} /> {L("ออกจากระบบ", "Log out")}</button>
          )}
          <LanguageToggle lang={p.lang} />
        </div>
      </aside>
      <div>
        <div className="topbar no-print">
          <button onClick={() => setOpen(true)} aria-label={L("เมนู", "Menu")}><Menu size={20} /></button>
          <div className="title">{current?.label ?? "EazyPOS"} · {p.shopName}</div>
          {/* คนที่ใช้งานอยู่ (โหมดพนักงาน = ชื่อพนักงาน) · แตะเพื่อเปิดเมนูเปลี่ยนพนักงาน/ออกจากระบบ */}
          <button className={`topbar-who${p.staffMode ? " staff" : ""}`} onClick={() => setOpen(true)} aria-label={`${L("ผู้ใช้งาน", "Signed in as")}: ${p.actorName} (${roleLabel[p.role]})`}>
            <strong>{p.actorName}</strong>
            <span>{roleLabel[p.role]}</span>
          </button>
          {pending > 0 && <Link href={p.useKitchen ? "/kitchen" : "/bills"} className="nav-dot" style={{ textDecoration: "none" }}>{pending}</Link>}
        </div>
        <main className="main">
          {p.impersonating && (
            <div className="banner impersonate no-print">
              {L(`ผู้ดูแลระบบกำลังจัดการแทนร้าน "${p.impersonating}" — ทุกการแก้ไขถูกบันทึก · หมดเวลาใน 1 ชม.`, `Admin is managing "${p.impersonating}" — every change is logged · expires in 1 hour`)}{" "}
              <button className="link-btn" onClick={backToAdmin}>{L("กลับหน้าแอดมิน", "Back to admin")}</button>
            </div>
          )}
          {p.banner && can(p.role, "admin") && (
            <div className="banner no-print">{p.banner} · <Link href="/billing">{L("ดูแพ็กเกจ", "View plan")}</Link></div>
          )}
          {p.children}
        </main>
      </div>
      {modal === "enter" && <EnterStaff lang={p.lang} staffList={p.staffList} onClose={() => setModal(null)} />}
      {modal === "exit" && <ExitStaff lang={p.lang} onClose={() => setModal(null)} />}
    </div>
  );
}

function EnterStaff({ lang, staffList, onClose }: { lang: Lang; staffList: StaffLite[]; onClose: () => void }) {
  const L = makeL(lang);
  const [who, setWho] = useState<StaffLite | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(pin: string) {
    if (!who) return;
    setBusy(true);
    setErr("");
    const r = await api<{ home: string }>("/api/staff/enter", "POST", { staffId: who.id, pin });
    setBusy(false);
    if (r.ok) window.location.href = r.home ?? "/pos";
    else setErr(r.message ?? "error");
  }

  return (
    <div className="modal-back" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <h2>{who ? `${who.name} — ${L("ใส่ PIN", "Enter PIN")}` : L("เลือกพนักงาน", "Choose staff")}</h2>
        {!who ? (
          <div className="staff-list">
            {staffList.map((s) => (
              <button key={s.id} className="btn ghost" onClick={() => setWho(s)}>{s.name}</button>
            ))}
          </div>
        ) : (
          <PinPad key={who.id} busy={busy} onSubmit={submit} />
        )}
        {err && <div className="alert error" style={{ marginTop: 10 }}>{err}</div>}
        <div className="modal-actions">
          {who && <button className="btn ghost" onClick={() => { setWho(null); setErr(""); }}>{L("ย้อนกลับ", "Back")}</button>}
          <button className="btn ghost" onClick={onClose}>{L("ปิด", "Close")}</button>
        </div>
      </div>
    </div>
  );
}

function ExitStaff({ lang, onClose }: { lang: Lang; onClose: () => void }) {
  const L = makeL(lang);
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const r = await api("/api/staff/exit", "POST", { password });
    setBusy(false);
    if (r.ok) window.location.href = "/pos";
    else setErr(r.message ?? "error");
  }

  return (
    <div className="modal-back" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form className="modal" onSubmit={submit}>
        <h2>{L("ออกจากโหมดพนักงาน", "Exit staff mode")}</h2>
        <p className="muted small">{L("ใส่รหัสผ่านบัญชีเจ้าของร้านเพื่อกลับสู่สิทธิ์เจ้าของ", "Enter the owner account password to return to owner access")}</p>
        <label>{L("รหัสผ่านเจ้าของ", "Owner password")}</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus autoComplete="current-password" />
        {err && <div className="alert error" style={{ marginTop: 10 }}>{err}</div>}
        <div className="modal-actions">
          <button type="button" className="btn ghost" onClick={onClose}>{L("ยกเลิก", "Cancel")}</button>
          <button className="btn" disabled={busy || !password}>{L("ยืนยัน", "Confirm")}</button>
        </div>
      </form>
    </div>
  );
}

type BuddyData = { low: string[]; lowCount: number; sales: { today: number; orders: number; avg7: number } | null; hour: number };

/** น้อง Ezy ทักในเมนูข้าง: ของใกล้หมด > ปิดร้าน (หลัง 2 ทุ่ม) > ยอดดีกว่าค่าเฉลี่ย 7 วัน > ทักทาย · โหลดใหม่ทุก 5 นาที */
function BuddyNote({ lang }: { lang: Lang }) {
  const L = makeL(lang);
  const [d, setD] = useState<BuddyData | null>(null);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      const r = await api<BuddyData>("/api/buddy");
      if (alive && r.ok) setD({ low: r.low ?? [], lowCount: r.lowCount ?? 0, sales: r.sales ?? null, hour: r.hour ?? 12 });
    };
    load();
    const t = setInterval(load, 5 * 60_000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  if (!d) return null;
  const baht = (n: number) => "฿" + n.toLocaleString("th-TH", { maximumFractionDigits: 2 });
  let mood: EzyMood = "hello";
  let tone: "happy" | "warn" | undefined;
  let msg: React.ReactNode = L("สวัสดีครับ วันนี้ร้านพร้อมขายแล้ว!", "Hi! The shop is ready to sell today!");
  if (d.lowCount > 0) {
    mood = "worried"; tone = "warn";
    const more = d.lowCount - 1;
    msg = <>{L("ระวังนะครับ ", "Heads up — ")}<b>{d.low[0]}</b>{L(" ใกล้หมดแล้ว", " is running low")}{more > 0 && L(` และอีก ${more} รายการ`, ` (+${more} more)`)} · <Link href="/stock">{L("ดูสต็อก", "Stock")}</Link></>;
  } else if (d.hour >= 20 || d.hour < 4) {
    mood = "sleepy";
    msg = <>{L("วันนี้เหนื่อยหน่อยนะครับ ปิดร้านกันเถอะ", "Long day! Time to close up.")}{d.sales && d.sales.orders > 0 && <> · {L("ยอดวันนี้", "Today")} <b>{baht(d.sales.today)}</b></>}</>;
  } else if (d.sales && d.sales.today > 0 && d.sales.avg7 > 0 && d.sales.today >= d.sales.avg7) {
    mood = "happy"; tone = "happy";
    msg = <>{L("เยี่ยมเลย! วันนี้ยอดขายดีมาก", "Great job! Sales are strong today")} <b>{baht(d.sales.today)}</b></>;
  }
  return <Ezy mood={mood} tone={tone} size={38}>{msg}</Ezy>;
}
