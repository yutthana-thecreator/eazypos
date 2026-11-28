"use client";

import { useEffect } from "react";
import { makeL, type Lang } from "@/lib/i18n";

export default function PrintBar({ lang, auto }: { lang: Lang; auto: boolean }) {
  const L = makeL(lang);
  useEffect(() => {
    if (!auto) return;
    // รอฟอนต์โหลดก่อน ไม่งั้นตัวอักษรไทยบนใบเสร็จเพี้ยน
    const t = setTimeout(() => document.fonts.ready.then(() => window.print()), 150);
    return () => clearTimeout(t);
  }, [auto]);
  return (
    <div className="receipt-actions no-print">
      <button className="btn" onClick={() => window.print()}>{L("พิมพ์", "Print")}</button>
      <button className="btn ghost" onClick={() => window.close()}>{L("ปิดหน้านี้", "Close")}</button>
    </div>
  );
}
