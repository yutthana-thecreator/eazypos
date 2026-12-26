// llms.txt — สรุปสั้นสำหรับ AI search (ChatGPT, Claude, Perplexity, Gemini) · ราคาอ่านจาก lib/plans.ts (26 ธ.ค. 2026)
import { PLANS, TRIAL_DAYS, UNLIMITED, YEARLY_MONTHS_CHARGED } from "@/lib/plans";
import { SEO_EN, SEO_TH, SITE, toPath } from "@/lib/seo";

export const dynamic = "force-static";

const lim = (n: number) => (n >= UNLIMITED ? "unlimited" : String(n));

export function GET() {
  const p = PLANS;
  const plan = (id: "free" | "small" | "medium") =>
    `- ${p[id].name.en} (${p[id].name.th}): ${p[id].priceTHB ? `${p[id].priceTHB} THB/month` : "free"} · ${p[id].maxShops} shop(s) · ${p[id].maxStaff} staff · ${lim(p[id].maxTables)} QR tables · ${lim(p[id].maxProducts)} products · ${lim(p[id].maxOrdersPerMonth)} bills/month`;
  const body = `# EzyPOS

> EzyPOS (ezypos.co) is a cloud point-of-sale (POS) web app for small and medium restaurants, cafés and retail shops in Thailand. It runs in the browser on the phone, tablet or computer a shop already has, in Thai and English, so no POS hardware has to be bought. Made by OneCloudSoft (https://onecloudsoft.com/).

## What it does
- Counter sales: tap items or scan barcodes with a barcode scanner, cash with change, PromptPay QR for the exact bill amount, transfer and card recorded as payment methods, discounts.
- QR table ordering: customers scan a table QR, read the menu (Thai/English names, photos) and order on their own phone; staff accept the order before it goes to the kitchen. Optional pay-first mode with PromptPay.
- Kitchen display screen and daily queue numbers with a full-screen call display.
- Menu options such as sweetness, size and toppings with extra prices.
- Stock: each sale deducts products or ingredients by recipe; receive, waste and recount logs; low-stock alerts; import products and stock from Excel (.xlsx) or CSV.
- Reports: daily sales, payment methods, best sellers, busy hours, sales by staff, CSV export. Income and expenses give net profit.
- Staff log in with a PIN and role-based permissions; several devices at once; multiple branches on the Medium plan.
- Receipts print through the browser print dialog on 58/80 mm thermal printers; receipts can show VAT 7% and the shop's tax ID.

## Limits (stated honestly)
- Needs an internet connection to save sales (no offline mode yet).
- PromptPay money goes straight to the shop's own account; EzyPOS does not verify transfers automatically (staff check their bank app).
- No GrabFood / LINE MAN / ShopeeFood integration.

## Pricing (THB)
- Free trial: every feature for ${TRIAL_DAYS} days, sign up with email, no card.
${plan("free")} (used after the trial; no lock-out)
${plan("small")}
${plan("medium")}
- Yearly: pay ${YEARLY_MONTHS_CHARGED} months, use 12. Paid by PromptPay. No setup fee, no contract.

## Pages (Thai)
${SEO_TH.map(([s, n]) => `- [${n}](${SITE}${toPath(s)})`).join("\n")}

## Pages (English)
${SEO_EN.map(([s, n]) => `- [${n}](${SITE}${toPath(s)})`).join("\n")}

## Start
- Sign up: ${SITE}/signup
- Home: ${SITE}/
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
