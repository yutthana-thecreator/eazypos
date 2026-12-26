import { SeoLanding, seoMetadata, type SeoPage } from "@/app/components/SeoLanding";

// หน้า SEO คำค้น: free pos thailand, free pos software — คำค้นจาก Google Autocomplete (26 ธ.ค. 2026) · เนื้อหาตรวจกับฟีเจอร์จริง
const P: SeoPage = {
 "title": "Free POS System for Small Shops in Thailand — No Card, No Hardware | EzyPOS",
 "desc": "Start EzyPOS free: every feature for 14 days with no card, then keep selling on the Free plan ({freeProducts} products, {freeOrders} bills a month). Works on phones, tablets and computers in English and Thai.",
 "keywords": [
  "free POS Thailand",
  "free POS software",
  "free POS app",
  "free restaurant POS",
  "free POS for small business"
 ],
 "h1": "A free POS that you can keep using",
 "lead": "Many free POS apps are only free until you need them. EzyPOS gives you every feature for {trial} days, then lets you keep selling on the Free plan with clear limits. Upgrade only when your shop outgrows it.",
 "painsH": "The catch with most free POS apps",
 "pains": [
  "The trial ends and the app locks you out of your own sales data",
  "You have to enter a card just to try it",
  "Key features are hidden behind a paywall",
  "The limits aren't written anywhere until you hit them"
 ],
 "sections": [
  [
   "What the Free plan includes",
   [
    "1 shop, {freeStaff} staff login, {freeTables} QR tables, {freeProducts} products and {freeOrders} bills a month, with counter sales, PromptPay QR, QR ordering, kitchen screen, stock and reports. Nothing is locked when the trial ends, and your data stays."
   ]
  ],
  [
   "When to upgrade",
   [
    "Pay {small} THB a month for Small when you need more products, bills, staff or tables, or {medium} THB a month for Medium with {mediumShops} branches. Paying yearly costs 10 months for 12."
   ]
  ]
 ],
 "feats": [
  [
   "No card to start",
   "Sign up with an email address."
  ],
  [
   "No hardware",
   "Use the phone, tablet or computer you have."
  ],
  [
   "No contract",
   "Stop paying any time and drop back to the Free plan."
  ],
  [
   "Every feature in the trial",
   "Try QR ordering, stock and reports before deciding."
  ]
 ],
 "faq": [
  [
   "Is it really free?",
   "Yes. The Free plan has no time limit. It has the limits listed above."
  ],
  [
   "What happens after the 14-day trial?",
   "Your shop moves to the Free plan automatically. You keep selling and keep your data."
  ],
  [
   "Can I use it in English?",
   "Yes, every screen switches between English and Thai."
  ]
 ],
 "slug": "en/free-pos",
 "lang": "en"
};

export const metadata = seoMetadata(P);
export default function Page() {
  return <SeoLanding p={P} />;
}
