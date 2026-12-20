/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // พิมพ์อัตโนมัติ (lib/autoPrint.ts): ให้ pdfkit โหลดจาก node_modules ตอนรัน + แนบไฟล์ฟอนต์ไปกับ API ที่พิมพ์
  serverExternalPackages: ["pdfkit"],
  outputFileTracingIncludes: {
    "/api/orders": ["./assets/fonts/**"],
    "/api/orders/pay": ["./assets/fonts/**"],
  },
  // Security headers ทุกหน้า/ทุก API
  // - X-Frame-Options + frame-ancestors: ห้ามเว็บอื่นเอาหน้าของเราไปฝังใน iframe (กัน clickjacking)
  // - nosniff: เบราว์เซอร์ต้องเชื่อ Content-Type ที่เราส่ง
  // - Referrer-Policy: ลิงก์ออกนอกเว็บส่งไปแค่ชื่อโดเมน ไม่ส่ง path/query (เช่นโทเคนตั้งรหัสผ่านใหม่ / โทเคนโต๊ะ)
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
