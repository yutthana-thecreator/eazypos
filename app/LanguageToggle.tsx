"use client";

export default function LanguageToggle({ lang }: { lang: "th" | "en" }) {
  function set(l: "th" | "en") {
    if (l === lang) return;
    document.cookie = `lang=${l}; path=/; max-age=${60 * 60 * 24 * 365}`;
    window.location.reload(); // reload เต็ม → เซิร์ฟเวอร์อ่าน cookie ใหม่แน่นอน
  }
  return (
    <div className="lang-toggle" role="group" aria-label="language">
      <button aria-pressed={lang === "th"} onClick={() => set("th")}>ไทย</button>
      <button aria-pressed={lang === "en"} onClick={() => set("en")}>EN</button>
    </div>
  );
}
