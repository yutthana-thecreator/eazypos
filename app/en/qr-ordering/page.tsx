import { SeoLanding, seoMetadata, type SeoPage } from "@/app/components/SeoLanding";

// หน้า SEO คำค้น: qr ordering thailand, qr menu ordering restaurant — คำค้นจาก Google Autocomplete (26 ธ.ค. 2026) · เนื้อหาตรวจกับฟีเจอร์จริง
const P: SeoPage = {
 "title": "QR Code Table Ordering for Restaurants in Thailand — English Menu, PromptPay | EzyPOS",
 "desc": "Let guests scan a table QR, read the menu in English or Thai with photos and order from their own phone. Staff accept the order before it goes to the kitchen. Optional pay-first with PromptPay. Free 14-day trial.",
 "keywords": [
  "QR ordering Thailand",
  "QR code menu ordering",
  "table ordering system",
  "QR menu restaurant",
  "contactless ordering"
 ],
 "h1": "QR table ordering: guests order, you cook",
 "lead": "Guests scan the QR on their table, see your menu in English or Thai with photos and order on their own phone, no app to install. Your staff accept each order before it goes to the kitchen, so nothing reaches the cooks by mistake.",
 "painsH": "Why restaurants switch to QR ordering",
 "pains": [
  "Staff spend the rush walking menus to tables and taking orders",
  "Foreign guests struggle with a Thai-only menu",
  "Orders get written down wrong",
  "Guests wait a long time just to pay"
 ],
 "sections": [
  [
   "How it works",
   [
    "1) Add your menu with English names and photos. 2) Print a QR sign for each table. 3) Guests scan and order. 4) Staff accept the order, which then reaches the kitchen screen and deducts stock. 5) Take payment at the counter, or switch on pay-first so guests pay by PromptPay before the order is cooked."
   ]
  ],
  [
   "Staying in control",
   [
    "Items you mark as sold out show as sold out on the QR menu. You can hide items from QR and keep selling them at the counter. If a QR sign is reissued, the old one stops working."
   ]
  ]
 ],
 "feats": [
  [
   "English and Thai menu",
   "Each item can have a Thai and an English name."
  ],
  [
   "Options",
   "Spice level, size, extras with prices."
  ],
  [
   "Pay first",
   "Optional PromptPay before the order goes to the kitchen."
  ],
  [
   "Kitchen screen",
   "Accepted orders appear at once with waiting times."
  ]
 ],
 "faq": [
  [
   "Do guests need to download an app?",
   "No. The QR opens the menu in the phone's browser."
  ],
  [
   "Does EzyPOS check PromptPay transfers?",
   "Not automatically yet. The money goes to your own account, and staff check the bank app before confirming."
  ],
  [
   "How many tables can I have?",
   "Free plan {freeTables}, Small {smallTables}, Medium {mediumTables} per shop."
  ]
 ],
 "slug": "en/qr-ordering",
 "lang": "en"
};

export const metadata = seoMetadata(P);
export default function Page() {
  return <SeoLanding p={P} />;
}
