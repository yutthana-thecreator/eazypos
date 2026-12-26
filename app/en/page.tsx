import { SeoLanding, seoMetadata, type SeoPage } from "@/app/components/SeoLanding";

// หน้า SEO คำค้น: pos system thailand, pos software thailand, cloud pos thailand — คำค้นจาก Google Autocomplete (26 ธ.ค. 2026) · เนื้อหาตรวจกับฟีเจอร์จริง
const P: SeoPage = {
 "title": "EzyPOS — POS System for Restaurants, Cafés & Shops in Thailand | PromptPay, QR Ordering",
 "desc": "Cloud POS system for small restaurants, cafés and shops in Thailand. Runs on your phone, tablet or computer, in English and Thai. PromptPay QR, QR table ordering, kitchen screen, stock and sales reports. Free for 14 days, then from {small} THB a month.",
 "keywords": [
  "POS system Thailand",
  "POS software Thailand",
  "cloud POS Thailand",
  "restaurant POS Thailand",
  "PromptPay POS",
  "mobile POS Thailand"
 ],
 "h1": "The POS system for small shops in Thailand, in English and Thai",
 "lead": "Most POS systems here are either Thai-only, or built for another country and priced in dollars. EzyPOS runs in the browser on the phone, tablet or computer you already have, switches between English and Thai, and takes PromptPay out of the box. Try every feature free for {trial} days.",
 "painsH": "Why running a shop in Thailand needs a different POS",
 "pains": [
  "Thai-only POS apps are hard to set up and train staff on if Thai isn't your first language",
  "Imported POS systems charge in dollars, push card terminals and don't do PromptPay well",
  "Tourists can't read a Thai menu, so every table needs explaining",
  "Buying a POS terminal costs thousands of baht before you sell a thing"
 ],
 "sections": [
  [
   "Built for how shops sell here",
   [
    "Show a PromptPay QR for the exact bill amount, take cash with change worked out, or record a transfer or card payment. Customers can scan a table QR and order on their own phone from a menu with English names and photos. Staff accept the order and it goes to the kitchen screen.",
    "Your staff can use EzyPOS in Thai while you read the reports in English. Everyone works from the same data on as many devices as you need."
   ]
  ],
  [
   "Who it's for",
   [
    "Restaurants, cafés, bars, bubble tea and coffee shops, grocery stores and retail shops with one to three branches, anywhere in Thailand: Bangkok, Chiang Mai, Phuket, Koh Samui, Koh Phangan or Koh Tao."
   ]
  ]
 ],
 "feats": [
  [
   "Counter sales",
   "Tap items or scan barcodes. Cash with change, PromptPay QR, transfer or card, plus discounts."
  ],
  [
   "QR table ordering",
   "Customers order from their own phone. Optional pay-first mode with PromptPay."
  ],
  [
   "Kitchen screen and queue numbers",
   "Orders appear on the kitchen screen at once. Call customers on a full-screen queue display."
  ],
  [
   "Stock by recipe",
   "Every sale deducts products or ingredients. Low-stock alerts, Excel import."
  ],
  [
   "Reports and profit",
   "Daily sales, best sellers, busy hours, sales by staff, CSV export, expenses and net profit."
  ],
  [
   "Staff PINs",
   "Each person signs in with a PIN and sees only what their role allows."
  ]
 ],
 "faq": [
  [
   "Is EzyPOS available in English?",
   "Yes. Every screen switches between English and Thai, and menu items can have an English name that QR customers see."
  ],
  [
   "Do I need to buy POS hardware?",
   "No. EzyPOS runs in Chrome, Safari or Edge on an iPhone, iPad, Android, Windows or Mac. Add a 58 or 80 mm thermal printer or a barcode scanner later if you want."
  ],
  [
   "How much does it cost?",
   "Free for {trial} days with every feature and no card. After that you can keep selling on the Free plan, or pay {small} THB a month (Small) or {medium} THB a month (Medium, {mediumShops} branches)."
  ],
  [
   "Does it work offline?",
   "Not yet. Saving a sale needs an internet connection, so keep a phone hotspot as backup."
  ]
 ],
 "slug": "en",
 "lang": "en"
};

export const metadata = seoMetadata(P);
export default function Page() {
  return <SeoLanding p={P} />;
}
