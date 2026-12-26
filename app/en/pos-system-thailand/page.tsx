import { SeoLanding, seoMetadata, type SeoPage } from "@/app/components/SeoLanding";

// หน้า SEO คำค้น: pos system thailand price, best pos system in thailand, pos software thailand — คำค้นจาก Google Autocomplete (26 ธ.ค. 2026) · เนื้อหาตรวจกับฟีเจอร์จริง
const P: SeoPage = {
 "title": "POS System Thailand Price — What a POS Really Costs in 2026 | EzyPOS",
 "desc": "How much does a POS system cost in Thailand? Compare buying a POS terminal with a monthly cloud POS. EzyPOS starts at 0 THB, Small plan {small} THB a month, no hardware, no setup fee, no contract.",
 "keywords": [
  "POS system Thailand price",
  "best POS system in Thailand",
  "POS software Thailand",
  "POS price Thailand",
  "cheap POS Thailand"
 ],
 "h1": "What a POS system costs in Thailand, and how to pay less",
 "lead": "A POS has two costs: the hardware and the software. EzyPOS removes the first, because it runs on the phone, tablet or computer you already own. The software starts at 0 THB, and the Small plan is {small} THB a month. The prices are on this page, no sales call needed.",
 "painsH": "What makes POS expensive",
 "pains": [
  "All-in-one POS terminals usually cost thousands of baht upfront",
  "Setup fees, training fees and yearly contracts",
  "Prices hidden behind a 'contact sales' form",
  "Imported systems billed in dollars, often with card-processing fees"
 ],
 "sections": [
  [
   "Add up the first 12 months",
   [
    "Compare 1) hardware such as a terminal, cash drawer and receipt printer, 2) software, bought outright or monthly, and 3) the extras: setup, training, support contracts and payment fees. The cheapest monthly price is not always the cheapest year."
   ]
  ],
  [
   "EzyPOS pricing",
   [
    "Free trial: every feature for {trial} days, no card. Free plan: keep selling with limits after the trial. Small: {small} THB a month. Medium: {medium} THB a month with {mediumShops} branches. Yearly: pay 10 months, use 12 (Small {smallYear} THB a year). Paid by PromptPay. No setup fee, no contract, and no per-bill fee from EzyPOS."
   ]
  ],
  [
   "Choosing the best POS for your shop",
   [
    "Check that it takes PromptPay for the exact bill, works in your language and your staff's, runs on several devices at once, handles stock the way you sell, and lets you try it free. Also check what it can't do: EzyPOS needs internet to save sales and doesn't connect to GrabFood or LINE MAN yet."
   ]
  ]
 ],
 "featsH": "What every plan includes",
 "feats": [
  [
   "Counter sales and PromptPay",
   "Cash with change, PromptPay QR, transfer and card."
  ],
  [
   "QR ordering and kitchen screen",
   "Guests order from their phones; orders go straight to the kitchen."
  ],
  [
   "Stock and barcodes",
   "Deduct by recipe, scan barcodes, import from Excel."
  ],
  [
   "Reports, expenses, profit",
   "Daily sales, best sellers, busy hours, net profit."
  ]
 ],
 "faq": [
  [
   "How much is a POS system for a small shop in Thailand?",
   "With EzyPOS you can start at 0 THB, then pay {small} THB a month when you need more. No hardware is required."
  ],
  [
   "Are there hidden fees?",
   "No setup, training or per-bill fees from EzyPOS. PromptPay payments go straight to your account."
  ],
  [
   "Can I cancel?",
   "Yes. There's no contract; if you stop paying you move to the Free plan and keep your data."
  ]
 ],
 "slug": "en/pos-system-thailand",
 "lang": "en"
};

export const metadata = seoMetadata(P);
export default function Page() {
  return <SeoLanding p={P} />;
}
