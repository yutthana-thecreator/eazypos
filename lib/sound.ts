// ============================================================================
//  เสียงหน้าร้าน (หน้าขาย + จอครัว/บาร์) — Web Audio ไม่ต้องมีไฟล์เสียง · ใช้ฝั่ง client เท่านั้น
//  แนวเดียวกับ Foodville (ร้าน Fresh Me Up ใช้อยู่): ติ๊กตอนกดปุ่ม · ติ๊ง-ด่อง + พูดยอดตอนรับเงิน · ปี๊บ 3 ครั้งซ้ำจนกดรับออเดอร์
//  สวิตช์เดียวต่อเครื่อง (localStorage "ezy_sound", ค่าเริ่มต้น = เปิด)
//  เบราว์เซอร์ไม่ยอมให้เล่นเสียงก่อนแตะจอ → ปลดล็อกอัตโนมัติตอนแตะจอครั้งแรก (usePageSound)
// ============================================================================
"use client";

import { useEffect, useRef, useState } from "react";

const KEY = "ezy_sound";

export function isSoundOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

let ctx: AudioContext | null = null;

/** AudioContext เดียวทั้งหน้า + resume ทุกครั้ง (เบราว์เซอร์ชอบพัก context ไว้) */
function audio(): AudioContext | null {
  try {
    if (!ctx) {
      const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  } catch {
    return null;
  }
}

export const audioLocked = () => !ctx || ctx.state !== "running";

function tone(c: AudioContext, freq: number, start: number, dur: number, vol = 0.4, type: OscillatorType = "sine") {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  o.connect(g).connect(c.destination);
  const t = c.currentTime + start;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.start(t);
  o.stop(t + dur);
}

function play(fn: (c: AudioContext) => void) {
  if (!isSoundOn()) return;
  const c = audio();
  if (!c) return;
  try {
    fn(c);
  } catch {
    /* ไม่มีเสียงก็ขายต่อได้ */
  }
}

/** ติ๊ก — กดปุ่ม */
export const clickSound = () => play((c) => tone(c, 1500, 0, 0.05, 0.15, "triangle"));
/** ติ๊ง-ด่อง — รับเงินเรียบร้อย */
export const paidSound = () => play((c) => { tone(c, 1047, 0, 0.35, 0.45); tone(c, 1568, 0.18, 0.6, 0.45); });
/** ปี๊บ 3 ครั้ง — ออเดอร์ใหม่ (เรียกซ้ำจนกดรับ) */
export const alertSound = () => play((c) => { [0, 0.35, 0.7].forEach((t) => tone(c, 880, t, 0.25, 0.5)); });

/** พูดยืนยันรับเงิน (ภาษาอังกฤษ เหมือน Foodville — ลูกค้าส่วนใหญ่บนเกาะเป็นชาวต่างชาติ) · เครื่องไม่มีเสียงพูดก็ได้แค่ติ๊ง-ด่อง */
export function announcePaid(amount: number) {
  paidSound();
  if (!isSoundOn()) return;
  try {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const a = Number(amount);
    const txt = Number.isInteger(a) ? String(a) : a.toFixed(2);
    const u = new SpeechSynthesisUtterance(`Payment received, ${txt} baht. Thank you!`);
    u.lang = "en-US";
    u.rate = 1;
    synth.cancel();
    setTimeout(() => synth.speak(u), 700); // ให้ติ๊ง-ด่องจบก่อน
  } catch {
    /* ไม่มีเสียงพูด */
  }
}

/**
 * สวิตช์เสียงของหน้า + ปลดล็อกเสียงตอนแตะจอครั้งแรก + (เลือกได้) เสียงติ๊กทุกปุ่ม
 * คืน { soundOn, setSoundOn, soundRef, locked }
 */
export function usePageSound(opts: { clicks?: boolean } = {}) {
  const [soundOn, setSoundOn] = useState(true);
  const soundRef = useRef(true);
  const [locked, setLocked] = useState(true);
  const clicks = !!opts.clicks;

  useEffect(() => {
    const on = isSoundOn();
    setSoundOn(on);
    soundRef.current = on;
  }, []);

  const set = (v: boolean) => {
    setSoundOn(v);
    soundRef.current = v;
    try { localStorage.setItem(KEY, v ? "on" : "off"); } catch { /* ignore */ }
    if (v) { audio(); clickSound(); }
  };

  useEffect(() => {
    const check = () => setTimeout(() => setLocked(audioLocked()), 120);
    const onDown = (e: PointerEvent) => {
      audio();
      check();
      if (!clicks || !soundRef.current) return;
      const el = (e.target as HTMLElement | null)?.closest?.("button, [role='button'], a, select, input[type='checkbox']") as HTMLButtonElement | null;
      if (el && !el.disabled && !el.closest("[data-nosound]")) clickSound();
    };
    window.addEventListener("pointerdown", onDown, true);
    return () => window.removeEventListener("pointerdown", onDown, true);
  }, [clicks]);

  return { soundOn, setSoundOn: set, soundRef, locked };
}
