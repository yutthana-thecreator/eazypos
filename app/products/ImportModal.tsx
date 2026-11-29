"use client";

import { useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { api } from "@/lib/client";
import { makeL, type Lang } from "@/lib/i18n";
import { mapRows, parseCsv, parseXlsx, templateCsv, type ImportRow } from "@/lib/sheetImport";

type Result = { created: number; updated: number; errors: { row: number; message: string }[] };
const MAX_ROWS = 1000;

export default function ImportModal({ lang, onClose, onDone }: { lang: Lang; onClose: () => void; onDone: () => void }) {
  const L = makeL(lang);
  const [rows, setRows] = useState<ImportRow[] | null>(null);
  const [fileName, setFileName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  async function pick(file: File | undefined) {
    if (!file) return;
    setErr(""); setResult(null); setRows(null); setFileName(file.name);
    try {
      const buf = await file.arrayBuffer();
      const lower = file.name.toLowerCase();
      let raw: string[][];
      if (lower.endsWith(".xlsx")) raw = await parseXlsx(buf);
      else if (lower.endsWith(".xls")) return setErr(L("ไฟล์ .xls แบบเก่าอ่านไม่ได้ — ใน Excel เลือก บันทึกเป็น → .xlsx หรือ CSV UTF-8", "Old .xls files are not supported — save as .xlsx or CSV UTF-8 in Excel"));
      else raw = parseCsv(new TextDecoder("utf-8").decode(buf));
      const m = mapRows(raw);
      if (m.missing.length) return setErr(L(`ไม่พบคอลัมน์: ${m.missing.join(", ")} — แถวแรกต้องเป็นหัวตาราง (ดาวน์โหลดไฟล์ตัวอย่างได้)`, `Missing columns: ${m.missing.join(", ")} — the first row must be the header (see the template)`));
      if (m.items.length === 0) return setErr(L("ไม่พบรายการสินค้าในไฟล์", "No products found in the file"));
      if (m.items.length > MAX_ROWS) return setErr(L(`นำเข้าได้ครั้งละไม่เกิน ${MAX_ROWS} รายการ (ไฟล์นี้มี ${m.items.length}) — แบ่งไฟล์แล้วนำเข้าทีละส่วน`, `Up to ${MAX_ROWS} rows per import (this file has ${m.items.length}) — split the file`));
      setRows(m.items);
    } catch {
      setErr(L("อ่านไฟล์ไม่ได้ — ใช้ไฟล์ Excel (.xlsx) หรือ CSV", "Could not read the file — use an Excel (.xlsx) or CSV file"));
    }
  }

  function downloadTemplate() {
    const url = URL.createObjectURL(new Blob([templateCsv()], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = "eazypos-สินค้า-ตัวอย่าง.csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function run() {
    if (!rows) return;
    setBusy(true); setErr("");
    const r = await api<Result>("/api/products/import", "POST", { rows });
    setBusy(false);
    if (!r.ok) return setErr(r.message ?? "error");
    setResult({ created: r.created ?? 0, updated: r.updated ?? 0, errors: r.errors ?? [] });
    onDone();
  }

  return (
    <div className="modal-back" onClick={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div className="modal wide">
        <h2><FileSpreadsheet size={20} style={{ verticalAlign: -3 }} /> {L("นำเข้าสินค้าจาก Excel", "Import products from Excel")}</h2>
        <p className="muted small">
          {L("ไฟล์ .xlsx หรือ .csv · แถวแรกเป็นหัวตาราง: ชื่อสินค้า, ราคา (จำเป็น) · ชื่ออังกฤษ, หมวด, ต้นทุน, บาร์โค้ด, สต็อก (ไม่บังคับ)", "A .xlsx or .csv file · first row is the header: name, price (required) · English name, category, cost, barcode, stock (optional)")}<br />
          {L("สินค้าที่บาร์โค้ดหรือชื่อตรงกับของเดิมจะอัปเดตราคา/หมวด · ใส่สต็อก = ตั้งยอดคงเหลือเป็นค่านั้น · หมวดที่ยังไม่มีจะสร้างให้", "Rows matching an existing barcode or name update it · a stock value sets the on-hand quantity · missing categories are created")}
        </p>
        <div className="row">
          <label className="btn" style={{ cursor: "pointer" }}>
            {L("เลือกไฟล์", "Choose file")}
            <input type="file" accept=".xlsx,.csv,text/csv" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          <button type="button" className="btn ghost" onClick={downloadTemplate}><Download size={16} /> {L("ไฟล์ตัวอย่าง", "Template")}</button>
          {fileName && <span className="muted small">{fileName}</span>}
        </div>

        {rows && !result && (
          <>
            <p style={{ marginTop: 12 }}><b>{L(`พบ ${rows.length} รายการ`, `${rows.length} rows found`)}</b> {rows.length > 8 && <span className="muted small">{L("(แสดง 8 แถวแรก)", "(first 8 shown)")}</span>}</p>
            <div className="table-scroll">
              <table className="tbl">
                <thead><tr><th>{L("ชื่อ", "Name")}</th><th>{L("หมวด", "Category")}</th><th className="right">{L("ราคา", "Price")}</th><th className="right">{L("ต้นทุน", "Cost")}</th><th>{L("บาร์โค้ด", "Barcode")}</th><th className="right">{L("สต็อก", "Stock")}</th></tr></thead>
                <tbody>
                  {rows.slice(0, 8).map((r, i) => (
                    <tr key={i}><td>{r.name}</td><td>{r.category}</td><td className="right num">{r.price}</td><td className="right num">{r.cost}</td><td className="small">{r.barcode}</td><td className="right num">{r.stock}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {result && (
          <div className="alert success" style={{ marginTop: 12 }}>
            {L(`เพิ่มใหม่ ${result.created} · อัปเดต ${result.updated} รายการ`, `${result.created} added · ${result.updated} updated`)}
            {result.errors.length > 0 && (
              <div style={{ marginTop: 6, color: "var(--danger)" }}>
                {L(`ข้าม ${result.errors.length} แถว:`, `${result.errors.length} rows skipped:`)}
                <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>
                  {result.errors.slice(0, 10).map((e) => <li key={e.row}>{L("แถว", "Row")} {e.row}: {e.message}</li>)}
                </ul>
              </div>
            )}
          </div>
        )}
        {err && <div className="alert error" style={{ marginTop: 12 }}>{err}</div>}
        <div className="modal-actions">
          <button className="btn ghost" onClick={onClose} disabled={busy}>{result ? L("ปิด", "Close") : L("ยกเลิก", "Cancel")}</button>
          {rows && !result && <button className="btn" onClick={run} disabled={busy}>{busy ? L("กำลังนำเข้า...", "Importing...") : L(`นำเข้า ${rows.length} รายการ`, `Import ${rows.length} rows`)}</button>}
        </div>
      </div>
    </div>
  );
}
