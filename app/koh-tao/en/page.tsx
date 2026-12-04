import { KohTaoLanding, kohTaoMetadata, type KohTaoContent } from "@/app/koh-tao/KohTaoLanding";

// หน้าเกาะเต่า (English) — เนื้อหาตรวจกับฟีเจอร์จริงแล้ว 4 ธ.ค. 2026
const C: KohTaoContent = {
 "lang": "en",
 "accent": "#f26b1d",
 "name": "EzyPOS",
 "site": "https://www.ezypos.co",
 "path": "/koh-tao/en",
 "otherPath": "/koh-tao",
 "signup": "/signup",
 "home": "/",
 "by": "by",
 "related": [
  {
   "name": "OneCloudStay",
   "text": "Property management & channel manager",
   "url": "https://onecloudstay.com/koh-tao/en"
  },
  {
   "name": "Chatchestra",
   "text": "Shared inbox for WhatsApp, LINE, Messenger, Instagram",
   "url": "https://chatchestra.com/koh-tao/en"
  },
  {
   "name": "DiveCenterOS",
   "text": "Dive center management software",
   "url": "https://divecenteros.com/koh-tao"
  },
  {
   "name": "Koh Tao Connect",
   "text": "Book ferries, diving and boat trips on Koh Tao",
   "url": "https://kohtaoconnect.com/koh-tao-ferry"
  }
 ],
 "title": "POS for Restaurants, Cafés & Bars on Koh Tao — QR Menu in English, PromptPay | EzyPOS",
 "desc": "Point of sale for restaurants, cafés, bars and shops on Koh Tao. Tourists scan a QR code to read the menu in English and order themselves. PromptPay, kitchen screen, stock alerts, on a phone or tablet.",
 "kicker": "For shops on Koh Tao",
 "h1": "POS for restaurants, cafés and shops on Koh Tao",
 "sub": "Tourists scan a QR code to read your menu in English and order themselves. Staff take cash or PromptPay, and you know before stock runs out.",
 "cta": "Try free for 14 days",
 "cta2": "EzyPOS home",
 "pains_h": "What island shops deal with",
 "pains": [
  "Most customers are tourists, and every table needs the menu explained in English",
  "Orders get lost between the counter and the kitchen at busy times",
  "Supplies come from the mainland, so running out late means lost sales"
 ],
 "feat_h": "Everything your shop needs, in one app",
 "feats": [
  [
   "Bilingual QR menu",
   "Add English names to your menu. Customers scan the table QR, switch language, browse and order on their phone; staff accept the order."
  ],
  [
   "Cash and PromptPay",
   "Change is calculated for you, or show a PromptPay QR for the bill amount."
  ],
  [
   "Kitchen display",
   "Orders reach the kitchen screen at once, with how long each table has waited."
  ],
  [
   "Stock and low-stock alerts",
   "Each sale deducts products or ingredients by recipe, with alerts before you run out."
  ],
  [
   "Sales reports",
   "Daily totals, payment methods, best sellers, busy hours and CSV export."
  ],
  [
   "Income, expenses and profit",
   "Enter expenses and EzyPOS shows your net profit."
  ]
 ],
 "faq": [
  [
   "Do I need POS hardware?",
   "No. Use the phone or tablet you already have."
  ],
  [
   "What happens after the trial?",
   "After the 14-day trial you can keep using it free with limits, and subscribe when you grow."
  ],
  [
   "Can staff use it without the owner login?",
   "Yes. Staff switch to staff mode with a PIN and the permissions you set."
  ]
 ],
 "related_h": "More tools for Koh Tao businesses",
 "lang_switch": "ภาษาไทย",
 "faq_h": "Frequently asked questions",
 "keywords": [
  "Koh Tao restaurant POS",
  "POS system Koh Tao",
  "QR menu English Thailand",
  "cafe POS Koh Tao",
  "PromptPay POS"
 ],
 "altTh": "/koh-tao",
 "altEn": "/koh-tao/en",
 "jsonld": {
  "@context": "https://schema.org",
  "@graph": [
   {
    "@type": "WebPage",
    "@id": "https://www.ezypos.co/koh-tao/en",
    "url": "https://www.ezypos.co/koh-tao/en",
    "name": "POS for Restaurants, Cafés & Bars on Koh Tao — QR Menu in English, PromptPay | EzyPOS",
    "description": "Point of sale for restaurants, cafés, bars and shops on Koh Tao. Tourists scan a QR code to read the menu in English and order themselves. PromptPay, kitchen screen, stock alerts, on a phone or tablet.",
    "inLanguage": "en",
    "about": {
     "@id": "https://www.ezypos.co/#app"
    },
    "isPartOf": {
     "@type": "WebSite",
     "name": "EzyPOS",
     "url": "https://www.ezypos.co/"
    }
   },
   {
    "@type": "SoftwareApplication",
    "@id": "https://www.ezypos.co/#app",
    "name": "EzyPOS",
    "url": "https://www.ezypos.co/",
    "applicationCategory": "BusinessApplication",
    "operatingSystem": "Web, iOS, Android (browser)",
    "featureList": "Point of sale; bilingual QR table ordering; PromptPay; kitchen display; stock by recipe with low-stock alerts; sales reports; income and expenses",
    "areaServed": {
     "@type": "Place",
     "name": "Koh Tao, Surat Thani, Thailand"
    },
    "publisher": {
     "@type": "Organization",
     "name": "OneCloudSoft",
     "url": "https://onecloudsoft.com/"
    }
   },
   {
    "@type": "FAQPage",
    "mainEntity": [
     {
      "@type": "Question",
      "name": "Do I need POS hardware?",
      "acceptedAnswer": {
       "@type": "Answer",
       "text": "No. Use the phone or tablet you already have."
      }
     },
     {
      "@type": "Question",
      "name": "What happens after the trial?",
      "acceptedAnswer": {
       "@type": "Answer",
       "text": "After the 14-day trial you can keep using it free with limits, and subscribe when you grow."
      }
     },
     {
      "@type": "Question",
      "name": "Can staff use it without the owner login?",
      "acceptedAnswer": {
       "@type": "Answer",
       "text": "Yes. Staff switch to staff mode with a PIN and the permissions you set."
      }
     }
    ]
   }
  ]
 }
};

export const metadata = kohTaoMetadata(C);
export default function Page() {
  return <KohTaoLanding c={C} />;
}
