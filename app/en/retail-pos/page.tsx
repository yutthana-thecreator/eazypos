import { SeoLanding, seoMetadata, type SeoPage } from "@/app/components/SeoLanding";

// หน้า SEO คำค้น: retail pos thailand, pos software thailand shop — คำค้นจาก Google Autocomplete (26 ธ.ค. 2026) · เนื้อหาตรวจกับฟีเจอร์จริง
const P: SeoPage = {
 "title": "Retail POS Thailand — Barcode Scanning, Stock, PromptPay | EzyPOS",
 "desc": "Retail POS for shops, minimarts and boutiques in Thailand. Scan barcodes, take cash or PromptPay, deduct stock on every sale, get low-stock alerts and import products from Excel. Free 14-day trial.",
 "keywords": [
  "retail POS Thailand",
  "POS software Thailand",
  "barcode POS",
  "minimart POS",
  "shop POS system"
 ],
 "h1": "Retail POS with barcode scanning and live stock",
 "lead": "Scan, take payment, done. EzyPOS adds the item from its barcode, works out the change or shows a PromptPay QR, takes it off your stock and tells you when it's time to reorder. Bring your product list over from Excel in one go.",
 "painsH": "What costs a shop money",
 "pains": [
  "Typing prices by hand makes queues and mistakes",
  "Stock in a spreadsheet never matches the shelf",
  "You don't know which products actually sell",
  "A best seller runs out before you notice"
 ],
 "sections": [
  [
   "Fast checkout",
   [
    "Scan a barcode into the search box and the product drops into the cart. No barcode? Search by name or tap the product button. Take cash, PromptPay, transfer or card, and add a discount in baht."
   ]
  ],
  [
   "Stock that keeps itself up to date",
   [
    "Every sale deducts stock; cancelling a bill puts it back once. Record deliveries, waste and recounts, each with who did it and when. Set a low-stock level per item. Import up to 1,000 products at a time from .xlsx or .csv with price, cost, barcode and stock."
   ]
  ]
 ],
 "feats": [
  [
   "Receipts with VAT",
   "Print on 58/80 mm thermal printers, showing VAT 7% and your tax ID."
  ],
  [
   "Staff PINs",
   "Every bill records who made the sale."
  ],
  [
   "Reports and CSV",
   "Best sellers, payment methods, busy hours, export to Excel."
  ],
  [
   "Several branches",
   "The Medium plan covers {mediumShops} shops, each with its own stock."
  ]
 ],
 "faq": [
  [
   "Which barcode scanners work?",
   "Standard scanners that type the code like a keyboard, which is how most of them work."
  ],
  [
   "Can I import my products?",
   "Yes, from Excel (.xlsx) or CSV, up to 1,000 rows at a time."
  ],
  [
   "How much is it?",
   "Free for 14 days. The Free plan allows {freeProducts} products; the Small plan at {small} THB a month has no product limit."
  ]
 ],
 "slug": "en/retail-pos",
 "lang": "en"
};

export const metadata = seoMetadata(P);
export default function Page() {
  return <SeoLanding p={P} />;
}
