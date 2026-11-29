import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// โฟลเดอร์ชั้นแรกใน app/ ที่ต้องล็อกอิน — เพิ่มหน้าใหม่ที่ต้องล็อกอินต้องเพิ่มชื่อที่นี่ด้วย
// (หน้าเองตรวจสิทธิ์จริงอีกชั้นด้วย requirePage · middleware แค่ส่งคนที่ไม่มีคุกกี้ไป /login ให้เร็ว)
const PROTECTED_SECTIONS = new Set([
  "pos", "bills", "kitchen", "products", "stock", "accounting", "reports", "tables", "staff",
  "settings", "billing", "receipt", "suspended", "admin", "help", "queue",
]);

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // ส่ง pathname ให้ layout รู้ว่าอยู่หน้าไหน (ซ่อนเมนูในหน้าลูกค้า/หน้าพิมพ์) — ตั้งทับค่าที่ client ส่งมาเสมอ กันปลอม
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-pathname", pathname);
  requestHeaders.set("x-method", req.method); // API guard ใช้บันทึก log ตอนแอดมินเข้าจัดการแทน

  // API ไม่ redirect — แต่ละเส้นตรวจสิทธิ์เอง (requireApi / isAdmin / โทเคนโต๊ะ)
  if (!pathname.startsWith("/api")) {
    const section = pathname.split("/")[1] ?? "";
    const hasCookie = req.cookies.get("ep_session")?.value || req.cookies.get("ep_admin")?.value;
    if (!hasCookie && PROTECTED_SECTIONS.has(section)) {
      return NextResponse.redirect(new URL("/login", req.url));
    }
  }
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt).*)"],
};
