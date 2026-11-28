"use client";

import { useEffect, useState } from "react";

const MAX = 6;

/** แป้นกด PIN 4–6 หลัก · ครบ 4 หลักขึ้นไปกด ✓ เพื่อยืนยัน (พิมพ์จากคีย์บอร์ดได้ + Enter) */
export default function PinPad({ busy, onSubmit }: { busy: boolean; onSubmit: (pin: string) => void }) {
  const [pin, setPin] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) setPin((v) => (v.length < MAX ? v + e.key : v));
      else if (e.key === "Backspace") setPin((v) => v.slice(0, -1));
      else if (e.key === "Enter") setPin((v) => { if (v.length >= 4 && !busy) onSubmit(v); return v; });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onSubmit]);

  const press = (d: string) => setPin((v) => (v.length < MAX ? v + d : v));

  return (
    <div>
      <div className="pin-dots" aria-label={`PIN ${pin.length}`}>
        {Array.from({ length: MAX }, (_, i) => <i key={i} className={i < pin.length ? "on" : ""} />)}
      </div>
      <div className="pin-pad">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <button key={d} type="button" onClick={() => press(d)}>{d}</button>
        ))}
        <button type="button" onClick={() => setPin((v) => v.slice(0, -1))} aria-label="ลบ">⌫</button>
        <button type="button" onClick={() => press("0")}>0</button>
        <button type="button" disabled={busy || pin.length < 4} onClick={() => onSubmit(pin)} aria-label="ยืนยัน" style={{ background: "var(--brand)", color: "#fff" }}>✓</button>
      </div>
    </div>
  );
}
