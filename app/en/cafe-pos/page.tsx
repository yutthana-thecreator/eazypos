import { SeoLanding, seoMetadata, type SeoPage } from "@/app/components/SeoLanding";

// หน้า SEO คำค้น: cafe pos thailand, coffee shop pos thailand — คำค้นจาก Google Autocomplete (26 ธ.ค. 2026) · เนื้อหาตรวจกับฟีเจอร์จริง
const P: SeoPage = {
 "title": "Café POS Thailand — Drink Options, Queue Numbers, PromptPay | EzyPOS",
 "desc": "Café and coffee shop POS for Thailand. Set sweetness, size and toppings with extra prices, call customers by queue number, take PromptPay, and track milk and beans by recipe. Free 14-day trial.",
 "keywords": [
  "café POS Thailand",
  "coffee shop POS Thailand",
  "bubble tea POS",
  "cafe POS system",
  "POS for cafe"
 ],
 "h1": "Café POS that gets every drink right",
 "lead": "One latte can be hot, iced, oat milk, less sweet and an extra shot. EzyPOS keeps every option and its price on the order, shows it clearly to the barista, calls the customer by queue number and deducts the beans and milk it used.",
 "painsH": "What slows a café down",
 "pains": [
  "Custom drink orders get shouted across the bar and made wrong",
  "Extra shots and toppings get forgotten on the bill",
  "Customers crowd the counter asking if their drink is ready",
  "Milk or beans run out in the middle of the morning rush"
 ],
 "sections": [
  [
   "Options with prices, on every order",
   [
    "Create option groups such as sweetness, size, milk and toppings, mark them required or set a maximum, and give each choice its extra price. They work at the counter and on the QR menu, and print on the receipt."
   ]
  ],
  [
   "Queue numbers and a bar screen",
   [
    "Turn on queue numbers and each bill gets a number that resets every day. A full-screen display shows what's being made and what's ready, with a sound when a drink is called."
   ]
  ]
 ],
 "feats": [
  [
   "Bar screen",
   "Orders appear on the bar screen at once, with waiting times."
  ],
  [
   "Stock by recipe",
   "A latte deducts its grams of coffee and millilitres of milk."
  ],
  [
   "PromptPay QR",
   "A QR for the exact amount on the counter screen."
  ],
  [
   "Busy-hour report",
   "See your best sellers and busiest hours to plan staff."
  ]
 ],
 "faq": [
  [
   "Can customers order from their table?",
   "Yes. Turn on QR ordering and print a QR for each table or counter spot."
  ],
  [
   "Can I use it on an iPad?",
   "Yes. EzyPOS runs in Safari or Chrome on iPad, iPhone, Android tablets and computers."
  ],
  [
   "How much is it?",
   "Free for 14 days, then the Free plan or {small} THB a month for the Small plan."
  ]
 ],
 "slug": "en/cafe-pos",
 "lang": "en"
};

export const metadata = seoMetadata(P);
export default function Page() {
  return <SeoLanding p={P} />;
}
