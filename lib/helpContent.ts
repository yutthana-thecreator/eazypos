// เนื้อหาศูนย์ช่วยเหลือ (/help) — [ไทย, English] · เขียนตามปุ่มที่อยู่บนจอจริง แก้ฟีเจอร์แล้วต้องแก้ที่นี่ด้วย
// cap = แสดงเฉพาะบทบาทที่มีสิทธิ์นั้น (lib/roles.ts) · shop = แสดงเฉพาะประเภทร้าน
// ราคาแพ็กไม่เขียนตายตัวที่นี่ (ยังไม่ยืนยัน) — ชี้ไปหน้า "แพ็กเกจ" แทน
import type { Capability } from "./roles";

export type Txt = [string, string];
export type Guide = { id: string; title: Txt; cap?: Capability; shop?: "restaurant" | "retail"; intro?: Txt; steps: Txt[]; tips?: Txt[] };
export type Faq = { q: Txt; a: Txt; cap?: Capability };

export const GUIDES: Guide[] = [
  {
    id: "start",
    title: ["เริ่มต้นใช้งานใน 5 ขั้นตอน", "Get started in 5 steps"],
    cap: "admin",
    steps: [
      ["ไปที่ \"ตั้งค่าร้าน\" ใส่ชื่อร้าน ที่อยู่ เบอร์โทร (แสดงบนใบเสร็จ) และเลข PromptPay ของร้าน แล้วกด \"บันทึก\"", "Open \"Settings\": enter shop name, address, phone (printed on receipts) and your PromptPay number, then \"Save\""],
      ["ไปที่ \"สินค้า/เมนู\" กด \"เพิ่มสินค้า\" ใส่ชื่อ ราคา และรูป (ไม่บังคับ)", "Open \"Products\", tap \"Add product\", enter name, price and an optional photo"],
      ["(ร้านอาหาร) ไปที่ \"โต๊ะ & QR\" เพิ่มโต๊ะ แล้วกด \"พิมพ์ป้าย QR\" ไปติดที่โต๊ะ", "(Restaurants) Open \"Tables & QR\", add tables and \"Print QR labels\""],
      ["(ถ้ามีพนักงาน) ไปที่ \"พนักงาน\" เพิ่มชื่อ ตำแหน่ง และ PIN 4–6 หลัก", "(If you have staff) Open \"Staff\" and add name, role and a 4–6 digit PIN"],
      ["ไปที่ \"ขาย\" แตะสินค้า แล้วกด \"รับเงิน\" — เริ่มขายได้เลย", "Go to \"Sell\", tap items and press \"Pay\" — you're selling"],
    ],
    tips: [["ทดลองใช้ฟรี 14 วัน ทุกฟีเจอร์ ไม่ต้องใส่บัตร", "14-day free trial with every feature, no card needed"]],
  },
  {
    id: "products",
    title: ["เพิ่ม/แก้สินค้า หมวด และรูป", "Products, categories and photos"],
    cap: "manage",
    steps: [
      ["\"สินค้า/เมนู\" → \"เพิ่มสินค้า\" กรอก \"ชื่อ (ไทย)\" และ \"ราคาขาย (บาท)\" (ชื่ออังกฤษ ต้นทุน บาร์โค้ด ไม่บังคับ)", "\"Products\" → \"Add product\": fill name and price (English name, cost, barcode optional)"],
      ["แตะกรอบ \"ใส่รูป\" เพื่อถ่ายรูปหรือเลือกจากคลัง ระบบย่อรูปให้อัตโนมัติ กด \"ลบรูป\" ถ้าไม่ต้องการ", "Tap \"Add photo\" to take or pick a picture — it's resized automatically; \"Remove photo\" to clear it"],
      ["ติ๊ก \"เปิดขาย\" ให้ขึ้นหน้าขาย และ \"แสดงในเมนูที่ลูกค้าสแกน QR\" ให้ลูกค้าเห็น", "Tick \"On sale\" to show it on the sell screen, and \"Show on the customer QR menu\" for QR ordering"],
      ["\"จัดการหมวด\" เพิ่ม/แก้ชื่อ/เลื่อนลำดับหมวด — ลบหมวดแล้วสินค้าไม่หาย แค่กลายเป็น \"ไม่มีหมวด\"", "\"Categories\" to add, rename or reorder — deleting a category keeps its products"],
      ["แก้ไขกดไอคอนดินสอ · ลบกดไอคอนถังขยะ (บิลเก่าไม่กระทบ)", "Pencil icon to edit · bin icon to delete (old bills are not affected)"],
    ],
    tips: [
      ["ติ๊ก \"นับสต็อกสินค้านี้\" ถ้าต้องการให้ขาย 1 ชิ้น ตัดสต็อก 1 ชิ้น", "Tick \"Track stock\" to deduct 1 from stock for every 1 sold"],
      ["มีสินค้าเยอะ: กด \"นำเข้าจาก Excel\" เลือกไฟล์ .xlsx หรือ .csv (กด \"ไฟล์ตัวอย่าง\" ดูหัวตาราง) — สินค้าที่บาร์โค้ด/ชื่อตรงกับของเดิมจะอัปเดตราคา ใส่สต็อกได้ในไฟล์เดียวกัน", "Lots of products? Press \"Import from Excel\" and choose a .xlsx or .csv file (see \"Template\") — rows matching an existing barcode/name update it, and you can set stock in the same file"],
    ],
  },
  {
    id: "options",
    title: ["ตัวเลือกเสริมของเมนู (ความหวาน ขนาด ท็อปปิ้ง)", "Menu options (sweetness, size, toppings)"],
    cap: "manage",
    shop: "restaurant",
    steps: [
      ["\"สินค้า/เมนู\" → \"ตัวเลือกเสริม\" → กดกลุ่มสำเร็จรูป (ความหวาน / ขนาด / ท็อปปิ้ง) หรือ \"กลุ่มเอง\"", "\"Products\" → \"Options\" → pick a ready-made group (Sweetness / Size / Toppings) or \"Custom group\""],
      ["ใส่ชื่อตัวเลือกและ \"+บาท\" (เว้นว่าง = ไม่คิดเพิ่ม) · ติ๊ก \"ต้องเลือก\" หรือ \"เลือกได้หลายอย่าง\" ตามต้องการ แล้วกด \"บันทึก\"", "Enter choices and an extra price (blank = free) · tick \"Required\" or \"Allow several\" as needed, then \"Save\""],
      ["แก้เมนูที่ต้องการ (ไอคอนดินสอ) ติ๊กกลุ่มตัวเลือกที่ใช้กับเมนูนั้น แล้วกด \"บันทึก\"", "Edit an item (pencil icon), tick the option groups it uses, then \"Save\""],
      ["ตอนขาย แตะเมนูแล้วจะมีหน้าต่างให้เลือก ราคาบวกให้อัตโนมัติ — ลูกค้าที่สแกน QR ก็เลือกได้เหมือนกัน", "When selling, tapping the item opens the choices and the price adds up automatically — QR customers choose the same way"],
    ],
    tips: [["ตัวเลือกที่เลือกจะขึ้นบนจอครัว ใบครัว และใบเสร็จ", "The chosen options show on the kitchen screen, kitchen slip and receipt"]],
  },
  {
    id: "queue",
    title: ["เลขคิวและจอเรียกคิว (คาเฟ่)", "Queue numbers and the queue screen (cafés)"],
    cap: "kitchen",
    shop: "restaurant",
    steps: [
      ["เปิดที่ \"ตั้งค่าร้าน\" → \"ใช้เลขคิว\" (ร้านประเภทคาเฟ่เปิดให้แล้ว) — เลขคิวเริ่มที่ 1 ใหม่ทุกวัน", "Turn on in \"Settings\" → \"Use queue numbers\" (on by default for cafés) — numbers restart at 1 every day"],
      ["รับเงินแล้วระบบแสดงเลขคิว พิมพ์บนใบเสร็จและใบครัว ให้ลูกค้าถือไว้", "After payment the queue number is shown and printed on the receipt and kitchen slip"],
      ["เปิด \"จอเรียกคิว\" บนจอหรือแท็บเล็ตที่ลูกค้ามองเห็น (เครื่องที่ล็อกอินร้านไว้) กด \"เปิดเสียงเรียกคิว\"", "Open \"Queue screen\" on a display customers can see (a signed-in device) and press \"Turn on chime\""],
      ["บาร์กด \"ทำเสร็จ\" ที่จอบาร์ → เลขคิวย้ายไปช่อง \"พร้อมรับ\" พร้อมเสียง · ลูกค้ารับแล้วกด \"เสิร์ฟแล้ว\" เลขจะหายไป", "The bar presses \"Ready\" → the number moves to \"Ready to collect\" with a chime · press \"Served\" once collected"],
    ],
  },
  {
    id: "sell",
    title: ["ขายและรับเงิน", "Selling and taking payment"],
    cap: "sell",
    steps: [
      ["หน้า \"ขาย\" แตะสินค้าเพื่อใส่ตะกร้า ค้นหาหรือเลือกหมวดด้านบนได้", "On \"Sell\", tap items to add them; search or pick a category at the top"],
      ["ในตะกร้า กด +/− ปรับจำนวน · \"+ หมายเหตุ\" เช่น ไม่เผ็ด · บนมือถือกดแถบด้านล่างเพื่อเปิดตะกร้า", "In the cart use +/− for quantity and \"+ Note\" (e.g. no chilli) · on phones tap the bottom bar to open the cart"],
      ["กด \"รับเงิน\" เลือก \"เงินสด\" / \"PromptPay\" / \"โอน\" / \"บัตร\" ใส่ \"ส่วนลด (บาท)\" ได้", "Press \"Pay\", choose Cash / PromptPay / Transfer / Card; add a discount in baht if needed"],
      ["เงินสด: ใส่ \"รับเงินมา\" หรือกดปุ่มธนบัตรด่วน ระบบคำนวณ \"เงินทอน\" ให้ (เว้นว่าง = จ่ายพอดี)", "Cash: enter the amount received or tap a quick-cash button; change is calculated (blank = exact)"],
      ["PromptPay: ให้ลูกค้าสแกน QR บนจอ ตรวจว่าเงินเข้าบัญชีแล้วค่อยกด \"ได้รับเงินแล้ว\" · ร้านที่มี K SHOP ใส่รหัส QR รับเงินของร้านที่ \"ตั้งค่าร้าน\" ได้ QR จะใส่ยอดให้ และแอป K SHOP แจ้งเงินเข้า · รับเงินเสร็จระบบส่งเสียงติ๊ง-ด่องและพูดยอด (ปิดได้ที่ปุ่มลำโพงหน้าขาย)", "PromptPay: customer scans the on-screen QR — check the money arrived, then press \"Received\" · K SHOP shops can paste their payment QR code in \"Settings\": the QR gets the amount and K SHOP announces the payment · after each payment EzyPOS chimes and reads the amount (mute with the speaker button on Sell)"],
      ["เสร็จแล้วกด \"ใบเสร็จ\" เพื่อพิมพ์ หรือ \"ขายต่อ\"", "Then print the \"Receipt\" or press \"Next sale\""],
    ],
    tips: [
      ["สินค้าที่ไม่มีในเมนู ใช้ปุ่ม \"ใส่ราคาเอง\"", "For items not on the menu use \"Custom amount\""],
      ["ของหมดชั่วคราว: กดปุ่ม \"หมด\" แล้วแตะสินค้า กด \"หมด\" อีกครั้งเพื่อกลับไปขาย", "Temporarily out? Press \"Out\", tap the item, then press \"Out\" again to go back to selling"],
    ],
  },
  {
    id: "bills",
    title: ["เปิดบิลจ่ายทีหลัง และจ่ายรวมทั้งโต๊ะ", "Open bills and paying a whole table"],
    cap: "sell",
    shop: "restaurant",
    steps: [
      ["ที่หน้าขาย เลือกโต๊ะ (หรือ \"ไม่ระบุโต๊ะ / กลับบ้าน\") แล้วกด \"เปิดบิล จ่ายทีหลัง\" (ถ้าเปิดจอครัวจะเป็น \"ส่งครัว จ่ายทีหลัง\")", "On Sell, pick a table (or takeaway) and press \"Open bill\" (\"Send, pay later\" when the kitchen screen is on)"],
      ["สั่งเพิ่มภายหลัง = เปิดบิลใหม่ที่โต๊ะเดิม", "To add more later, open another bill on the same table"],
      ["ไปที่ \"บิล\" แท็บ \"ค้างจ่าย\" กด \"รับเงิน\" ทีละบิล หรือ \"รับเงินรวม\" เพื่อจ่ายทั้งโต๊ะในใบเสร็จเดียว", "Go to \"Bills\" → \"Unpaid\" and press \"Pay\" per bill, or \"Pay together\" for the whole table on one receipt"],
      ["แท็บ \"บิลย้อนหลัง\" เลือกวันที่ดูบิลเก่าและพิมพ์ใบเสร็จซ้ำได้", "\"History\" tab: pick a date to see past bills and reprint receipts"],
    ],
    tips: [["บิลที่เปิดแล้วแก้รายการไม่ได้ ให้ยกเลิกแล้วเปิดใหม่ หรือเปิดบิลเพิ่มแล้วจ่ายรวม", "Items in an open bill can't be edited — void and reopen, or add a bill and pay together"]],
  },
  {
    id: "void",
    title: ["ยกเลิกบิล", "Voiding a bill"],
    cap: "voidOrder",
    steps: [
      ["\"บิล\" → หาบิล (ค้างจ่าย หรือบิลย้อนหลัง) → กด \"ยกเลิก\"", "\"Bills\" → find the bill (unpaid or history) → \"Void\""],
      ["ใส่เหตุผล (บังคับ) แล้วยืนยัน ระบบคืนสต็อกให้อัตโนมัติ", "Enter a reason (required) and confirm — stock is returned automatically"],
    ],
    tips: [["ยกเลิกแล้วกู้คืนไม่ได้ · เฉพาะเจ้าของและผู้จัดการ", "Voids can't be undone · owners and managers only"]],
  },
  {
    id: "qr",
    title: ["ให้ลูกค้าสแกน QR สั่งอาหาร", "Customer QR ordering"],
    cap: "manage",
    shop: "restaurant",
    steps: [
      ["\"ตั้งค่าร้าน\" → ติ๊ก \"เปิดให้ลูกค้าสแกน QR สั่งเอง\" → \"บันทึก\"", "\"Settings\" → tick \"Let customers order by QR\" → Save"],
      ["\"โต๊ะ & QR\" → \"เพิ่มโต๊ะ\" (เพิ่มทีละหลายโต๊ะได้) → \"พิมพ์ป้าย QR\"", "\"Tables & QR\" → \"Add tables\" (many at once) → \"Print QR labels\""],
      ["ลูกค้าสแกน → เลือกเมนู → \"ส่งออเดอร์\" ออเดอร์จะขึ้นเป็น \"รอรับ\" พร้อมจุดแจ้งเตือนที่เมนู", "Customer scans → picks items → \"Send order\"; it arrives as \"Pending\" with a dot on the menu"],
      ["พนักงานกด \"รับออเดอร์\" (ตัดสต็อก/เข้าครัว) หรือ \"ปฏิเสธ\" ที่หน้า \"บิล\" หรือ \"ครัว\"", "Staff press \"Accept\" (deducts stock, goes to kitchen) or \"Reject\" on Bills or Kitchen"],
      ["ลูกค้าจ่ายเงินกับพนักงานตามปกติ (โหมด \"จ่ายทีหลัง\")", "Customers pay the staff as usual (\"Pay later\" mode)"],
    ],
    tips: [
      ["อยากให้ลูกค้าจ่ายก่อนค่อยทำ: \"ตั้งค่าร้าน\" → \"การชำระเงินของออเดอร์ QR\" → \"จ่ายก่อนส่งครัว\" ลูกค้าจะเลือกสแกนจ่าย PromptPay หรือจ่ายเงินสดที่เคาน์เตอร์ แล้วพนักงานกด \"รับเงินและส่งครัว\" ที่หน้า \"บิล\" หลังตรวจยอด", "Want payment before cooking? \"Settings\" → \"Payment for QR orders\" → \"Pay first\". Customers pay by PromptPay or cash at the counter; staff press \"Take payment & send\" on Bills after checking"],
      ["ป้ายหาย/ถูกถ่ายไปใช้: กด \"ออก QR ใหม่\" ที่โต๊ะนั้น ป้ายเก่าจะใช้ไม่ได้ทันที", "Lost or misused label? \"New QR\" on that table — the old one stops working"],
      ["ปิดโต๊ะชั่วคราวได้ด้วยปุ่ม \"ปิด\"", "Close a table temporarily with \"Close\""],
    ],
  },
  {
    id: "kitchen",
    title: ["จอครัว", "Kitchen screen"],
    cap: "kitchen",
    shop: "restaurant",
    steps: [
      ["เปิดใช้ที่ \"ตั้งค่าร้าน\" → \"ส่งออเดอร์ขึ้นจอครัว\" (เจ้าของ)", "Turn on in \"Settings\" → \"Send orders to the kitchen screen\" (owner)"],
      ["เปิดหน้า \"ครัว\" บนแท็บเล็ต/จอในครัว แล้วแตะจอ 1 ครั้งให้เสียงทำงาน · ออเดอร์ใหม่จะปี๊บซ้ำจนกด \"เริ่มทำ\" (ปิด/เปิดเสียงที่ปุ่มบนหน้า ระบบจำไว้ต่อเครื่อง)", "Open \"Kitchen\" on a kitchen tablet and tap the screen once to enable sound · new orders beep until you press \"Start\" (the sound switch is remembered per device)"],
      ["ออเดอร์ใหม่: \"เริ่มทำ\" → \"ทำเสร็จ\" → \"เสิร์ฟแล้ว\" (หรือ \"เสร็จเลย\")", "New order: \"Start\" → \"Done\" → \"Served\" (or \"Done now\")"],
    ],
    tips: [["ออเดอร์ที่ค้างเกิน 15 นาทีจะมีกรอบแดง", "Orders waiting 15+ minutes get a red border"]],
  },
  {
    id: "stock",
    title: ["สต็อกและสูตรตัดวัตถุดิบ", "Stock and recipes"],
    cap: "manage",
    steps: [
      ["\"สต็อก\" → \"เพิ่มรายการ\" ใส่ชื่อ หน่วย จำนวนเริ่มต้น และจุดเตือน", "\"Stock\" → \"Add item\" with name, unit, opening qty and alert level"],
      ["กด \"ผูกสินค้า\" เลือกสินค้าและ \"ตัดกี่หน่วย\" ต่อการขาย 1 ชิ้น (ใส่ทศนิยมได้ เช่น 0.2 กก.)", "\"Link product\": choose a product and how many units to deduct per sale (decimals OK)"],
      ["ของเข้า กด \"รับเข้า\" · ใช้/เสีย กด \"เบิก\" · นับจริงแล้วไม่ตรง กด \"นับใหม่\"", "\"Receive\" for deliveries · \"Use\" for waste · \"Recount\" to set the real count"],
    ],
    tips: [
      ["สต็อกติดลบได้ ไม่บล็อกการขาย · รายการใกล้หมด/ติดลบขึ้นเตือนด้านบน", "Stock can go negative without blocking sales · low/negative items are flagged at the top"],
      ["ยกเลิกบิลคืนสต็อกให้อัตโนมัติ", "Voiding a bill returns its stock"],
    ],
  },
  {
    id: "reports",
    title: ["รายงานยอดขาย", "Sales reports"],
    cap: "manage",
    steps: [
      ["\"รายงาน\" กดปุ่มลัด วันนี้ / เมื่อวาน / 7 วัน / เดือนนี้ หรือเลือกช่วงวันที่เอง", "\"Reports\": tap Today / Yesterday / 7 days / This month or pick dates"],
      ["ดูยอดสุทธิ จำนวนบิล แยกตามวิธีชำระ ตามพนักงาน ตามชั่วโมง และสินค้าขายดี", "See net sales, bills, and splits by payment, staff, hour and top products"],
      ["กด \"ดาวน์โหลด CSV\" เปิดใน Excel ได้ (ช่วงไม่เกิน 92 วัน)", "\"Download CSV\" opens in Excel (up to 92 days)"],
    ],
    tips: [["ยอดนับตามวันที่รับเงิน ไม่ใช่วันที่เปิดบิล", "Sales count on the payment date, not the date the bill was opened"]],
  },
  {
    id: "accounting",
    title: ["บัญชีรายรับ-รายจ่าย", "Income & expenses"],
    cap: "manage",
    steps: [
      ["\"บัญชี\" → เลือก \"รายจ่าย\" หรือ \"รายรับอื่น\" ใส่วันที่ หมวด จำนวนเงิน → \"บันทึก\"", "\"Accounting\" → choose Expense or Other income, date, category, amount → Save"],
      ["ยอดขายดึงจากบิลที่จ่ายแล้วให้อัตโนมัติ กำไรสุทธิ = ยอดขาย + รายรับอื่น − รายจ่าย", "Sales come from paid bills automatically; net profit = sales + other income − expenses"],
    ],
    tips: [["บันทึกผิดให้ลบแล้วบันทึกใหม่", "Made a mistake? Delete the entry and add it again"]],
  },
  {
    id: "staff",
    title: ["พนักงาน PIN และโหมดพนักงาน", "Staff, PINs and staff mode"],
    cap: "admin",
    intro: ["ล็อกอินอีเมลครั้งเดียวต่อเครื่อง แล้วให้พนักงานเข้าด้วย PIN — ทุกบิลจะบันทึกชื่อพนักงานที่ขาย", "Sign in with email once per device, then staff enter with a PIN — every bill records who sold it"],
    steps: [
      ["\"พนักงาน\" → เพิ่มชื่อ ตำแหน่ง (ผู้จัดการ / แคชเชียร์ / ครัว) และ PIN 4–6 หลัก", "\"Staff\" → add name, role (manager / cashier / kitchen) and a 4–6 digit PIN"],
      ["ที่เมนูด้านล่าง กด \"เข้าโหมดพนักงาน\" → พนักงานเลือกชื่อ → ใส่ PIN", "In the menu press \"Staff mode\" → staff picks their name → enters PIN"],
      ["เปลี่ยนคนขายกด \"เปลี่ยนพนักงาน\" · ชื่อคนที่ใช้งานอยู่แสดงที่มุมขวาบน (สีส้ม = โหมดพนักงาน)", "\"Switch staff\" to change seller · the current user shows top-right (orange = staff mode)"],
      ["กลับเป็นเจ้าของ: \"ออกจากโหมดพนักงาน\" แล้วใส่รหัสผ่านเจ้าของ", "Back to owner: \"Exit staff mode\" and enter the owner password"],
    ],
    tips: [
      ["แคชเชียร์: ขาย รับเงิน รับออเดอร์ QR · ผู้จัดการ: + ยกเลิกบิล สินค้า สต็อก โต๊ะ รายงาน บัญชี · ครัว: จอครัวอย่างเดียว", "Cashier: sell, pay, accept QR · Manager: + void, products, stock, tables, reports, accounting · Kitchen: kitchen screen only"],
      ["พนักงานลาออก: กด \"ปิดใช้\" ประวัติการขายยังอยู่ครบ", "Staff left? \"Deactivate\" — their sales history stays"],
    ],
  },
  {
    id: "print",
    title: ["พิมพ์ใบเสร็จและใบครัว", "Printing receipts and kitchen slips"],
    cap: "sell",
    steps: [
      ["ต่อเครื่องพิมพ์ความร้อน 58 หรือ 80 มม. (USB/Bluetooth/Wi-Fi) กับเครื่องขาย แล้วตั้งเป็นเครื่องพิมพ์ค่าเริ่มต้น", "Connect a 58 or 80 mm thermal printer (USB/Bluetooth/Wi-Fi) and set it as the default printer"],
      ["เจ้าของตั้ง \"ขนาดกระดาษ\" และ \"ข้อความท้ายใบเสร็จ\" ที่ \"ตั้งค่าร้าน\"", "Owner sets paper size and footer text in \"Settings\""],
      ["กด \"ใบเสร็จ\" หรือ \"ใบครัว\" → หน้าต่างพิมพ์เด้งขึ้น → ครั้งแรกตั้งขอบกระดาษเป็น \"ไม่มี\" แล้วกดพิมพ์", "Press \"Receipt\" or \"Kitchen slip\" → the print dialog opens → first time set margins to \"None\" → Print"],
    ],
    tips: [["ระบบยังไม่พิมพ์อัตโนมัติ ต้องกดพิมพ์ทุกครั้ง", "Printing is not automatic yet — press print each time"]],
  },
  {
    id: "barcode",
    title: ["ใช้เครื่องสแกนบาร์โค้ด", "Using a barcode scanner"],
    cap: "sell",
    shop: "retail",
    steps: [
      ["ใส่บาร์โค้ดให้สินค้า: เปิดฟอร์มสินค้า คลิกช่อง \"บาร์โค้ด\" แล้วยิงเครื่องสแกน", "Add barcodes: open the product form, click \"Barcode\" and scan"],
      ["หน้าขาย: ช่องค้นหาพร้อมรับเสมอ ยิงสแกนแล้วสินค้าเข้าตะกร้าทันที", "On Sell the search box is always ready — scan and the item goes straight into the cart"],
    ],
    tips: [["ใช้ได้กับเครื่องสแกนแบบ USB/Bluetooth ที่ทำงานเหมือนคีย์บอร์ดและกด Enter ท้ายรหัส", "Works with USB/Bluetooth keyboard-style scanners that send Enter after the code"]],
  },
  {
    id: "branches",
    title: ["หลายสาขา", "Multiple branches"],
    cap: "admin",
    steps: [
      ["\"ตั้งค่าร้าน\" → \"ร้าน / สาขา\" ใส่ \"ชื่อสาขาใหม่\" → \"เพิ่มสาขา\"", "\"Settings\" → \"Shops / branches\" → new branch name → \"Add branch\""],
      ["สลับสาขาจากช่องเลือกใต้ชื่อร้านในเมนูซ้าย", "Switch branch from the selector under the shop name in the menu"],
    ],
    tips: [["แต่ละสาขามีสินค้า สต็อก พนักงาน และรายงานแยกกัน · จำนวนสาขาขึ้นกับแพ็กเกจ", "Each branch has its own products, stock, staff and reports · branch count depends on your plan"]],
  },
  {
    id: "billing",
    title: ["แพ็กเกจและการชำระค่าบริการ", "Plan and paying for EzyPOS"],
    cap: "admin",
    steps: [
      ["\"แพ็กเกจ\" → เลือก \"รายเดือน\" หรือ \"รายปี\" (จ่าย 10 เดือน ใช้ 12) → เลือกแพ็ก", "\"Plan\" → choose monthly or yearly (pay 10 months, use 12) → pick a plan"],
      ["กด \"แสดง QR ชำระเงิน\" สแกนจ่ายด้วยแอปธนาคาร", "Press \"Show payment QR\" and pay with your banking app"],
      ["กด \"โอนแล้ว แจ้งผู้ดูแลระบบ\" ทีมงานตรวจยอดแล้วยืนยัน วันหมดอายุจะต่อให้อัตโนมัติ", "Press \"I've paid\" — we check and confirm, and your expiry date is extended"],
    ],
    tips: [
      ["ต่ออายุก่อนหมดได้ วันที่เหลือไม่หาย (ต่อจากวันหมดเดิม)", "Renew early without losing days — it extends from your current expiry"],
      ["ไม่ได้ต่ออายุ = ใช้ต่อได้ด้วยแพ็กฟรี (จำกัดจำนวนร้าน พนักงาน โต๊ะ สินค้า และบิลต่อเดือน — ดูตัวเลขที่หน้า \"แพ็กเกจ\") ข้อมูลไม่หาย", "If you don't renew you keep selling on the Free plan (limits on shops, staff, tables, products and bills per month — see \"Plan\"); no data is lost"],
    ],
  },
];

export const FAQ: Faq[] = [
  { q: ["ทดลองใช้ฟรีกี่วัน ต้องใส่บัตรไหม", "How long is the free trial? Do I need a card?"], a: ["ทดลองใช้ฟรี 14 วัน ใช้ได้ทุกฟีเจอร์ ไม่ต้องใส่บัตร หมดทดลองแล้วใช้ต่อได้ด้วยแพ็กฟรี (มีลิมิต) หรือสมัครแพ็กรายเดือนที่เมนู \"แพ็กเกจ\"", "14 days, every feature, no card. Afterwards you continue on the limited Free plan, or subscribe under \"Plan\""] },
  { q: ["แพ็กหมดอายุแล้วข้อมูลหายไหม", "Will I lose my data if my plan expires?"], a: ["ไม่หาย ข้อมูลยังอยู่ครบ และยังขายได้ด้วยแพ็กฟรี (แพ็กที่จ่ายแล้วมีช่วงผ่อนผัน 3 วันก่อน) · ส่วนที่เกินลิมิต เช่น สาขาที่ 2 หรือพนักงานคนที่ 2 จะใช้ไม่ได้ชั่วคราว จนกว่าจะต่ออายุ", "No. Your data is kept and you can keep selling on the Free plan (paid plans get 3 grace days first) · anything over the limits, such as a second branch or second staff member, pauses until you renew"] },
  { q: ["ลืมรหัสผ่านทำอย่างไร", "I forgot my password"], a: ["หน้าเข้าสู่ระบบกด \"ลืมรหัสผ่าน?\" ใส่อีเมล ระบบส่งลิงก์ตั้งรหัสใหม่ (ใช้ได้ 60 นาที) ถ้าไม่เห็นให้ดูในโฟลเดอร์สแปม", "On the sign-in page tap \"Forgot password?\" — we email a reset link valid for 60 minutes. Check spam if you don't see it"] },
  { q: ["ใช้หลายเครื่องพร้อมกันได้ไหม", "Can I use several devices at once?"], a: ["ได้ ล็อกอินบัญชีเดียวกันได้หลายเครื่อง ข้อมูลอัปเดตถึงกันภายในไม่กี่วินาที กดรับเงินบิลเดียวกันพร้อมกันระบบจะรับครั้งเดียว", "Yes. Sign in on each device; updates appear within seconds and the same bill can only be paid once"] },
  { q: ["ใช้กับมือถือ แท็บเล็ต หรือคอมพิวเตอร์อะไรได้บ้าง", "Which devices work?"], a: ["ใช้ผ่านเว็บเบราว์เซอร์ (Chrome, Safari, Edge) บนมือถือ แท็บเล็ต หรือคอมพิวเตอร์ ไม่ต้องติดตั้งแอป ต้องต่ออินเทอร์เน็ต", "Any modern browser (Chrome, Safari, Edge) on phone, tablet or computer. No install needed; internet required"] },
  { q: ["อินเทอร์เน็ตหลุดขายได้ไหม", "Can I sell offline?"], a: ["ยังไม่ได้ ระบบต้องต่ออินเทอร์เน็ตตอนบันทึกการขาย แนะนำเปิดฮอตสปอตมือถือสำรองไว้", "Not yet — saving a sale needs internet. Keep a phone hotspot as backup"] },
  { q: ["เงิน PromptPay เข้าบัญชีใคร ระบบตรวจยอดให้ไหม", "Whose account gets PromptPay money? Is it checked?"], a: ["เงินเข้าบัญชีร้านโดยตรงตามเลข PromptPay ที่ตั้งไว้ EzyPOS ไม่ผ่านเงิน และยังไม่ตรวจยอดอัตโนมัติ — ดูแจ้งเตือนในแอปธนาคารก่อนกด \"ได้รับเงินแล้ว\"", "Straight into your shop account. EzyPOS never holds the money and doesn't verify it yet — check your bank app before pressing \"Received\""] },
  { q: ["ให้ลูกค้าสแกน QR แล้วจ่ายเงินก่อนส่งครัวได้ไหม", "Can QR customers pay before the order goes to the kitchen?"], a: ["ได้ ตั้งที่ \"ตั้งค่าร้าน\" → \"จ่ายก่อนส่งครัว\" ลูกค้าเลือกสแกนจ่าย PromptPay (ยอดตรงตามออเดอร์) หรือจ่ายเงินสดที่เคาน์เตอร์ ออเดอร์จะยังไม่เข้าครัวจนกว่าพนักงานกด \"รับเงินและส่งครัว\" — ระบบไม่ตรวจยอดโอนให้ ต้องดูในแอปธนาคารก่อนยืนยัน", "Yes — \"Settings\" → \"Pay first\". Customers pay by PromptPay (exact amount) or cash at the counter; the order only reaches the kitchen after staff press \"Take payment & send\". Transfers aren't auto-verified — check your bank app first"] },
  { q: ["ใบเสร็จออก VAT ได้ไหม", "Can receipts show VAT?"], a: ["ได้ เจ้าของตั้งที่ \"ตั้งค่าร้าน\" → VAT 7% (ราคาขายรวม VAT แล้ว) และใส่เลขประจำตัวผู้เสียภาษี ใบเสร็จจะแยกมูลค่าก่อน VAT และ VAT", "Yes. Owner sets VAT 7% (prices include VAT) and the tax ID in \"Settings\"; receipts then show pre-VAT and VAT"], cap: "admin" },
  { q: ["ใช้เครื่องพิมพ์รุ่นไหนได้", "Which printers work?"], a: ["เครื่องพิมพ์ความร้อน 58 หรือ 80 มม. ที่เครื่องขายมองเห็นเป็นเครื่องพิมพ์ปกติ (USB/Bluetooth/Wi-Fi) พิมพ์ผ่านหน้าต่างพิมพ์ของเบราว์เซอร์", "Any 58/80 mm thermal printer your device sees as a normal printer (USB/Bluetooth/Wi-Fi), printed via the browser"] },
  { q: ["แก้รายการในบิลที่เปิดไปแล้วได้ไหม", "Can I edit items on an open bill?"], a: ["ยังไม่ได้ ให้ยกเลิกบิลแล้วเปิดใหม่ หรือเปิดบิลเพิ่มที่โต๊ะเดิมแล้วกด \"รับเงินรวม\"", "Not yet — void and reopen, or open another bill on the same table and \"Pay together\""] },
  { q: ["พนักงานลืม PIN หรือใส่ผิดจนล็อก", "Staff forgot their PIN or got locked out"], a: ["ใส่ PIN ผิด 5 ครั้งจะล็อก 15 นาที เจ้าของตั้ง PIN ใหม่ได้ที่ \"พนักงาน\" → แก้ไข", "5 wrong PINs lock that person for 15 minutes. The owner can set a new PIN under \"Staff\" → edit"] },
  { q: ["ดูว่าใครขายบิลไหนได้อย่างไร", "How do I see who made each sale?"], a: ["ทุกบิลบันทึกชื่อคนเปิดบิล ดูได้ที่หน้า \"บิล\" ใบเสร็จ \"รายงาน\" (ตารางแยกตามพนักงาน) และไฟล์ CSV", "Every bill stores who opened it — see Bills, receipts, Reports (by staff) and the CSV"] },
  { q: ["สต็อกติดลบได้อย่างไร", "Why is my stock negative?"], a: ["ระบบไม่บล็อกการขายเมื่อของในระบบหมด เพื่อไม่ให้ขายสะดุด ให้กด \"รับเข้า\" หรือ \"นับใหม่\" ที่หน้าสต็อกเพื่อปรับยอดให้ตรง", "Sales aren't blocked when stock runs out. Use \"Receive\" or \"Recount\" on the Stock page to fix it"], cap: "manage" },
  { q: ["ลูกค้าสแกน QR แล้วขึ้น \"ลิงก์นี้ใช้ไม่ได้แล้ว\"", "Customer sees \"This link no longer works\""], a: ["เกิดจาก โต๊ะถูกปิด, ร้านปิดการสั่งผ่าน QR, ป้ายถูกออก QR ใหม่ไปแล้ว หรือร้านใช้แพ็กฟรีแล้วโต๊ะนี้เกินลิมิต — ตรวจที่ \"โต๊ะ & QR\" และ \"ตั้งค่าร้าน\"", "The table is closed, QR ordering is off, the label was replaced by a new QR, or the shop is on the Free plan and this table is over the limit — check Tables & QR and Settings"] },
  { q: ["ข้อมูลร้านปลอดภัยไหม ร้านอื่นเห็นข้อมูลเราไหม", "Is my data safe? Can other shops see it?"], a: ["ข้อมูลแต่ละร้านแยกกันเด็ดขาด ร้านอื่นเห็นหรือแก้ไม่ได้ เชื่อมต่อแบบเข้ารหัส (HTTPS) และรหัสผ่านถูกเข้ารหัสก่อนเก็บ", "Each shop's data is fully separated; others can't see or change it. Connections use HTTPS and passwords are stored hashed"] },
  { q: ["ยกเลิกการใช้งานอย่างไร", "How do I cancel?"], a: ["ไม่มีสัญญาผูกมัด ไม่ต่ออายุก็หยุดใช้ได้เลย ต้องการลบข้อมูลร้านถาวร ติดต่อทีมงานผ่านหน้านี้", "No contract — just don't renew. To permanently delete your data, contact us from this page"] },
];
