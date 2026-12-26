import { SeoLanding, seoMetadata, type SeoPage } from "@/app/components/SeoLanding";

// หน้า SEO คำค้น: restaurant pos system thailand, restaurant pos thailand — คำค้นจาก Google Autocomplete (26 ธ.ค. 2026) · เนื้อหาตรวจกับฟีเจอร์จริง
const P: SeoPage = {
 "title": "Restaurant POS System Thailand — QR Ordering, Kitchen Screen, PromptPay | EzyPOS",
 "desc": "Restaurant POS for Thailand on a phone or tablet. Customers order by QR from an English menu, orders go to the kitchen screen, PromptPay QR for every bill, stock by recipe. Free 14-day trial, then from {small} THB a month.",
 "keywords": [
  "restaurant POS system Thailand",
  "restaurant POS Thailand",
  "restaurant POS software",
  "QR ordering restaurant Thailand",
  "kitchen display system"
 ],
 "h1": "Restaurant POS for Thailand that takes orders while you cook",
 "lead": "Rush hour is when orders get lost, tables wait and the wrong dish goes out. With EzyPOS, guests order from their own phone, the kitchen sees every order on screen, and the bill is one PromptPay QR away. It runs on the tablet or phone you already own.",
 "painsH": "What goes wrong in a busy restaurant",
 "pains": [
  "Paper order slips get lost or misread between floor and kitchen",
  "Guests wait for a menu, then wait again to order and pay",
  "Foreign guests can't read the Thai menu",
  "You only find out an ingredient ran out when someone orders it"
 ],
 "sections": [
  [
   "From order to kitchen without running",
   [
    "Print a QR sign for each table. Guests scan it, read the menu in English or Thai with photos, add options like extra egg or spicy, and order. Staff accept the order before it reaches the kitchen screen, which shows how long each table has been waiting.",
    "Prefer to take orders yourself? Tap items on the counter screen or a staff phone. Open several bills at one table and settle them together."
   ]
  ],
  [
   "Paying without the queue",
   [
    "Show a PromptPay QR for the exact amount, take cash with change worked out, or record transfer or card. You can also make QR orders pay first by PromptPay before they go to the kitchen. The money goes straight to your own account."
   ]
  ]
 ],
 "feats": [
  [
   "Kitchen screen",
   "Every order appears at once, with waiting time per table."
  ],
  [
   "Menu options",
   "Spice level, portion size, extra egg, each with its own extra price."
  ],
  [
   "Stock by recipe",
   "Each dish deducts its ingredients; low-stock alerts warn you in time."
  ],
  [
   "Sales and profit",
   "Best sellers, busy hours, sales by staff, expenses and net profit."
  ]
 ],
 "faq": [
  [
   "Can guests order in English?",
   "Yes. Give each menu item an English name and guests see it on the QR menu."
  ],
  [
   "Do I need a kitchen printer?",
   "No. The kitchen can use a tablet as its screen. If you want paper slips, print them on a 58 or 80 mm thermal printer through the print dialog."
  ],
  [
   "Does it connect to GrabFood or LINE MAN?",
   "Not yet. EzyPOS handles dine-in, counter and takeaway orders."
  ],
  [
   "How much is it?",
   "Free for 14 days, then the Free plan or {small} THB a month for the Small plan."
  ]
 ],
 "slug": "en/restaurant-pos",
 "lang": "en"
};

export const metadata = seoMetadata(P);
export default function Page() {
  return <SeoLanding p={P} />;
}
