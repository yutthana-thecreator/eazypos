"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import { makeL, type Lang } from "@/lib/i18n";

export default function QueueScreen({ lang, shopName }: { lang: Lang; shopName: string }) {
  const L = makeL(lang);
  const [preparing, setPreparing] = useState<number[]>([]);
  const [ready, setReady] = useState<number[]>([]);
  const [clock, setClock] = useState("");
  const [sound, setSound] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const seen = useRef<Set<number> | null>(null);

  const ding = useCallback(() => {
    const ctx = audio.current;
    if (!ctx) return;
    for (const [f, t] of [[880, 0], [1320, 0.18]] as const) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0.25, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.5);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.5);
    }
  }, []);

  const load = useCallback(async () => {
    const r = await api<{ preparing: number[]; ready: number[] }>("/api/queue");
    if (!r.ok) return;
    const rd = r.ready ?? [];
    if (seen.current && rd.some((n) => !seen.current!.has(n))) ding();
    seen.current = new Set(rd);
    setPreparing(r.preparing ?? []);
    setReady(rd);
  }, [ding]);

  useEffect(() => {
    load();
    const t = setInterval(load, 4000);
    const c = setInterval(() => setClock(new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" })), 1000);
    return () => { clearInterval(t); clearInterval(c); };
  }, [load]);

  return (
    <div className="qscreen">
      <header>
        <h1>{shopName}</h1>
        <div className="row" style={{ gap: 14 }}>
          {!sound && <button className="btn sm" onClick={() => { try { audio.current = new AudioContext(); setSound(true); ding(); } catch { /* ไม่มีเสียง */ } }}>{L("เปิดเสียงเรียกคิว", "Turn on chime")}</button>}
          <span style={{ fontSize: 26, fontWeight: 600 }}>{clock}</span>
          <Link href="/kitchen" className="btn ghost sm" style={{ color: "#fff", background: "transparent", borderColor: "rgba(255,255,255,.3)" }}>{L("ออก", "Exit")}</Link>
        </div>
      </header>
      <div className="cols">
        <section className="col">
          <h2>{L("กำลังเตรียม", "Preparing")} <span style={{ opacity: 0.6, fontSize: 18 }}>Preparing</span></h2>
          <div className="nums">{preparing.map((n) => <div className="n" key={n}>{n}</div>)}</div>
        </section>
        <section className="col ready">
          <h2>{L("พร้อมรับ", "Ready")} <span style={{ opacity: 0.6, fontSize: 18 }}>Ready to collect</span></h2>
          <div className="nums">{ready.map((n) => <div className="n" key={n}>{n}</div>)}</div>
        </section>
      </div>
    </div>
  );
}
