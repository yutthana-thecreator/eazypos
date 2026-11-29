# CLAUDE.md — อ่านให้จบก่อนแตะโค้ด

**สถานะล่าสุดของโปรเจกต์อยู่ที่ `docs/STATUS.md`** — จบงานแล้วอัปเดตไฟล์นั้น

---

## 1. โปรเจกต์คืออะไร

**EzyPOS** (ezypos.co · เดิมชื่อ EazyPOS — repo/Vercel/DB ยังใช้ชื่อ eazypos) — SaaS ระบบขายหน้าร้าน (POS) แบบ multi-tenant เก็บค่าบริการรายเดือน
กลุ่มเป้าหมาย: ร้านอาหาร, คาเฟ่/ร้านเครื่องดื่ม และร้านค้าปลีก ขนาดเล็ก–กลาง · `Shop.shopType` = `restaurant | cafe | retail` (ค่าเริ่มต้นแต่ละแบบที่ `lib/shopTypes.ts`)

ที่มา: ต่อยอดจากสองโปรเจกต์ของเจ้าของเดียวกัน
- **Foodville** (`taokonnex/foodvile-kohtao`) — ระบบฟู้ดคอร์ทร้านเดียว → นำ "แนวคิดหน้าจอและบทเรียน" มาใช้ (ปุ่มเมนู, จอครัว, QR สั่งอาหาร, ตัดสต็อก, บัญชี)
- **OneCloudStay** (`yutthana-thecreator/HMS`) — SaaS โรงแรม → นำ "โครง SaaS" มาใช้ (ล็อกอิน, แพ็กรายเดือน, PromptPay, แอดมินระบบ)

EzyPOS เป็นโค้ดชุดใหม่ ไม่แชร์ฐานข้อมูลหรือ deploy กับสองระบบนั้น

| | |
|---|---|
| Framework | Next.js 15 App Router · React 19 · TypeScript (ไม่ใช้ Tailwind — CSS ล้วนใน `app/globals.css`) |
| ORM / DB | Prisma 6 · PostgreSQL (Supabase) |
| ภาษา UI | ไทย/อังกฤษ — เขียนคู่กันตรงจุดที่ใช้: `const L = makeL(lang); L("ขาย", "Sell")` (`lib/i18n.ts`) |
| คอมเมนต์/commit | ภาษาไทย |
| ธีม/แบรนด์ | "Friendly Buddy · Playful" — สีเป็นตัวแปรใน `:root` (`app/globals.css`) ห้ามใส่สีตรง ๆ ใหม่ · มาสคอต "น้อง Ezy" ใช้ `<Ezy mood=…>` จาก `app/components/Ezy.tsx` · ข้อความเป็นมิตร ไม่ใช้ศัพท์เทคนิค |

---

## 2. กฎแยกข้อมูลระหว่างร้าน (สำคัญที่สุด)

ทุกร้านอยู่ฐานข้อมูลเดียวกัน แยกด้วย `shopId` — **query ทุกตัวที่แตะข้อมูลร้านต้องกรอง `shopId` ของผู้เรียกเสมอ**

- หน้า (server component): `const ctx = await requirePage("manage")` → ใช้ `ctx.shop.id`
- API route: `const g = await requireApi("sell"); if (g.error) return g.error;` → ใช้ `g.ctx.shop.id`
- แก้/ลบด้วย id ที่ client ส่งมา: ใช้ `updateMany/deleteMany({ where: { id, shopId } })` แล้วเช็ค `count === 0` → 404
  (ห้ามใช้ `update({ where: { id } })` ตรง ๆ กับ id จาก client)
- id ของตารางลูกที่ client ส่งมา (categoryId, productId ในสูตรสต็อก, tableId) ต้องตรวจว่าเป็นของร้านเดียวกันก่อนใช้

`lib/context.ts` คือด่านเดียว: ล็อกอิน → ไม่ถูกระงับ → แพ็กยังใช้ได้ → มีสิทธิ์ตามบทบาท

## 3. ผู้ใช้และสิทธิ์

- **เจ้าของ** ล็อกอินด้วยอีเมล (ตาราง `AppUser` + `Session`) — 1 ครั้งต่อเครื่อง
- **พนักงาน** (`Staff`) เข้า "โหมดพนักงาน" ด้วย PIN บนเครื่องที่เจ้าของล็อกอินไว้ → เก็บที่ `Session.staffId` ฝั่งเซิร์ฟเวอร์
  (ห้ามย้ายไปเก็บใน cookie แยก — พนักงานลบ cookie แล้วจะได้สิทธิ์เจ้าของ)
- บทบาทและสิทธิ์นิยามที่ `lib/roles.ts` ที่เดียว (`CAN`) — ใช้ทั้งซ่อนเมนูและกันที่หน้า/API
- **แอดมินระบบ** = env `ADMIN_EMAIL`/`ADMIN_PASSWORD` เข้า `/admin` (คุกกี้หมดอายุ 12 ชม.)
  - ปุ่ม **"เข้าจัดการร้าน"** = เซสชันในนามเจ้าของร้าน (`Session.impersonatedBy`) อายุ 1 ชม. ไม่ต่อ · ใช้ได้เฉพาะตอนมีคุกกี้แอดมิน
  - ระหว่างจัดการแทน: ข้ามเช็คระงับ/แพ็กหมดอายุ · ทุกคำขอที่แก้ข้อมูลบันทึกที่ `AdminAuditLog` (`lib/adminAudit.ts`) · ชื่อผู้ทำรายการ = "แอดมิน (อีเมล)"

## 4. ออเดอร์ / เงิน / สต็อก — แก้ที่ `lib/orders.ts` ที่เดียว

- ทุกฟังก์ชันทำงานใน `prisma.$transaction` และ **ล็อกแถวด้วย `FOR UPDATE` ก่อนเปลี่ยนสถานะ** (รับเงิน/ยกเลิก/รับออเดอร์) — กดพร้อมกันหลายเครื่องต้องสำเร็จครั้งเดียว
- เลขบิล: `Shop.orderSeq` เพิ่มด้วย `UPDATE ... RETURNING` (Foodville เคยเลขซ้ำเพราะอ่านแล้วค่อยเขียน)
- **ราคา/ชื่อ/ต้นทุนอ่านจากฐานข้อมูลฝั่งเซิร์ฟเวอร์** ไม่เชื่อค่าจาก client — ยกเว้นรายการ "ใส่ราคาเอง" ที่หน้าขาย (ลูกค้า QR ทำไม่ได้)
- ออเดอร์จาก QR เข้าเป็น `kitchenStatus = pending` → พนักงานกดรับ จึงตัดสต็อกและเข้าครัว · รับเงินก่อนกดรับไม่ได้
- สต็อกติดลบได้ (ไม่บล็อกการขาย) · ยกเลิกบิลคืนสต็อกครั้งเดียว (`Order.stockDeducted`)
- ตัวเลือกเสริม (OptionGroup/Option ผูกสินค้าด้วย ProductOptionGroup): ราคาบวกเพิ่มคิดฝั่งเซิร์ฟเวอร์ที่ `lib/options.ts` (`applyOptions`) · ข้อความตัวเลือกเก็บใน `OrderItem.options`
- เลขคิว (`Shop.useQueue`): `Order.queueNo` เริ่ม 1 ทุกวัน เพิ่มด้วย `UPDATE ... RETURNING` (`nextQueueNo`) · จอ `/queue`
- เงินเก็บเป็น Float → ปัดด้วย `round2()` ทุกครั้งที่คำนวณ (`lib/money.ts`)
- วันที่ทำการเก็บเป็น String `YYYY-MM-DD` เวลาไทย (`lib/dates.ts`) · รายงานยอดขายนับตาม `paidDate`

## 5. แพ็กเกจและการเก็บเงิน

- ราคา/ลิมิต นิยามที่ `lib/plans.ts` ที่เดียว (ขาย 2 แพ็ก: small / medium + `free` ที่ซื้อไม่ได้) · ลิมิตบังคับที่ `lib/http.ts` + `lib/billing.ts` — **ใช้ `effectivePlan(org)` เสมอ** ห้ามอ่าน `PLANS[org.plan]` ตรง ๆ
- ร้านจ่ายค่าแพ็ก: สแกน PromptPay QR ของระบบ (env `PROMPTPAY_ID`) → กด "โอนแล้ว" → แอดมินตรวจยอดแล้วยืนยันที่ `/admin`
- แพ็กหมดอายุ/หมดทดลอง: ผ่อนผัน `GRACE_DAYS` วัน แล้วลดเป็น **แพ็กฟรี** (state `free`) — ไม่ล็อกระบบ · ใช้ได้เฉพาะสาขา/พนักงาน/โต๊ะแรก ๆ ตามลิมิต + จำกัดสินค้าและบิลต่อเดือน (`productLimit`, `orderQuota`)
- เส้นทางจ่ายเงินต้องใช้ `allowInactive: true` — ไม่งั้นร้านที่หมดอายุจ่ายต่ออายุไม่ได้

## 6. สคีมาฐานข้อมูล

- สคีมาจริง = `prisma/schema.prisma`
- เปลี่ยนสคีมา: แก้ schema → สร้าง SQL จากส่วนต่าง **ห้ามเขียน SQL เอง**
  ```bash
  git show <commit ก่อนแก้>:prisma/schema.prisma > /tmp/old.prisma
  npx prisma migrate diff --from-schema-datamodel /tmp/old.prisma --to-schema-datamodel prisma/schema.prisma --script
  ```
  → เซฟที่ `db/sql/YYYY-MM-DD-<ชื่อ>.sql` ปรับให้รันซ้ำได้ → เจ้าของรันเองที่ Supabase → SQL Editor
- **ห้าม**ให้ build/CI แก้ฐานข้อมูล production · `npm run db:push` ใช้เฉพาะเครื่อง dev

## 7. ของที่ตั้งใจยังไม่ทำในเฟสแรก (อย่าเข้าใจว่าลืม)

- พิมพ์เงียบไม่ผ่านหน้าต่างพิมพ์ (ต้องมีโปรแกรมเสริมบนเครื่องร้าน — Foodville ใช้ print-hub ที่ถือ service key ของฐานข้อมูล ซึ่งใช้กับหลายร้านไม่ได้)
- ตรวจสลิป/ยืนยันยอด PromptPay อัตโนมัติ (ตอนนี้พนักงานตรวจยอดเองแล้วกดยืนยัน)
- ตัดบัตรอัตโนมัติรายเดือน (Stripe) · คูปองเงินสด · wallet · ไรเดอร์ · แจ้งเตือน LINE
- แก้รายการในบิลที่เปิดแล้ว (ตอนนี้: ยกเลิกแล้วเปิดใหม่ หรือเปิดบิลเพิ่มที่โต๊ะเดิมแล้วจ่ายรวม)
- ข้อความ error จาก API เป็นภาษาไทยอย่างเดียว (หน้าจอเป็น 2 ภาษาแล้ว)
- หน้าเงื่อนไขการใช้บริการ / นโยบายความเป็นส่วนตัว — **ต้องมีก่อนเปิดขายจริง**

## 8. วิธีทำงานที่เจ้าของต้องการ

- ตอบภาษาไทย สั้น ทีละ step สำหรับงานที่เจ้าของต้องทำเอง (Supabase, Vercel, GitHub) — เครื่องเจ้าของเป็น Windows + PowerShell 5.1
- ทำเฉพาะสิ่งที่ขอ · อ่านของเดิมก่อนลงมือ · ไม่แน่ใจให้ถาม อย่าเดา
- พัฒนาบน branch `claude/*` แล้ว merge เข้า `main` เมื่อเจ้าของสั่งเท่านั้น
- ก่อน commit: `npx tsc --noEmit` และ `npx next build` ต้องผ่าน

## 9. คำสั่ง

```bash
npx tsc --noEmit      # typecheck
npx next build        # build
npx prisma generate   # หลังแก้ schema
npm run db:push       # dev เท่านั้น
```

## 10. Environment variables

ดูคำอธิบายที่ `.env.example`:
`DATABASE_URL` · `DIRECT_URL` · `AUTH_SECRET` · `CRON_SECRET` · `ADMIN_EMAIL` · `ADMIN_PASSWORD` · `PROMPTPAY_ID` · `NEXT_PUBLIC_APP_URL` · `RESEND_API_KEY` · `EMAIL_FROM`
