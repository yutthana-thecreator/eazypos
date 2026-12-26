"use client";

// paths = หน้า SEO ที่ภาษาตายตัวตาม URL → สลับภาษาแล้วไปหน้าคู่ภาษา (ไม่งั้นกดแล้วหน้าไม่เปลี่ยน)
export default function LanguageToggle({ lang, paths }: { lang: "th" | "en"; paths?: { th: string; en: string } }) {
  function set(l: "th" | "en") {
    if (l === lang) return;
    document.cookie = `lang=${l}; path=/; max-age=${60 * 60 * 24 * 365}`;
    if (paths) window.location.href = paths[l];
    else window.location.reload(); // reload เต็ม → เซิร์ฟเวอร์อ่าน cookie ใหม่แน่นอน
  }
  return (
    <div className="lang-toggle" role="group" aria-label="language">
      <button aria-pressed={lang === "th"} onClick={() => set("th")}>ไทย</button>
      <button aria-pressed={lang === "en"} onClick={() => set("en")}>EN</button>
    </div>
  );
}
