// อ่านไฟล์ตารางสินค้า (CSV หรือ Excel .xlsx) ในเบราว์เซอร์ — ไม่ใช้ไลบรารีภายนอก
// .xlsx = zip ของไฟล์ XML → แตก zip เอง (DecompressionStream "deflate-raw") แล้วอ่านแผ่นงานแรก

/** CSV ตามมาตรฐาน (รองรับเครื่องหมายคำพูด, จุลภาคในช่อง, ขึ้นบรรทัดใหม่ในช่อง, BOM) */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  const t = text.replace(/^﻿/, "");
  // ตัวคั่น: ถ้าบรรทัดแรกมี ; มากกว่า , ใช้ ; (Excel บางภาษา)
  const firstLine = t.split(/\r?\n/, 1)[0] ?? "";
  const sep = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : firstLine.includes("\t") && !firstLine.includes(",") ? "\t" : ",";
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"') {
        if (t[i + 1] === '"') { cell += '"'; i++; } else q = false;
      } else cell += c;
    } else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const ds = new DecompressionStream("deflate-raw");
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** แตก zip: คืนไฟล์ตามชื่อที่ต้องการ (อ่านจาก central directory) */
async function unzip(buf: ArrayBuffer, want: (name: string) => boolean): Promise<Map<string, string>> {
  const b = new Uint8Array(buf);
  const dv = new DataView(buf);
  let eocd = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 66000); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("not a zip");
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const out = new Map<string, string>();
  const dec = new TextDecoder();
  for (let n = 0; n < count; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true);
    const csize = dv.getUint32(p + 20, true);
    const nameLen = dv.getUint16(p + 28, true);
    const extraLen = dv.getUint16(p + 30, true);
    const commentLen = dv.getUint16(p + 32, true);
    const local = dv.getUint32(p + 42, true);
    const name = dec.decode(b.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extraLen + commentLen;
    if (!want(name)) continue;
    const lNameLen = dv.getUint16(local + 26, true);
    const lExtraLen = dv.getUint16(local + 28, true);
    const start = local + 30 + lNameLen + lExtraLen;
    const raw = b.subarray(start, start + csize);
    const data = method === 0 ? raw : method === 8 ? await inflate(raw) : null;
    if (data) out.set(name, dec.decode(data));
  }
  return out;
}

const colIndex = (ref: string) => {
  const letters = ref.replace(/[0-9]/g, "");
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
};

/** Excel .xlsx → แถวของแผ่นงานแรก */
export async function parseXlsx(buf: ArrayBuffer): Promise<string[][]> {
  const files = await unzip(buf, (n) => n === "xl/sharedStrings.xml" || n === "xl/workbook.xml" || n === "xl/_rels/workbook.xml.rels" || /^xl\/worksheets\/sheet\d+\.xml$/.test(n));
  const parser = new DOMParser();
  const shared: string[] = [];
  const ss = files.get("xl/sharedStrings.xml");
  if (ss) {
    const doc = parser.parseFromString(ss, "application/xml");
    for (const si of Array.from(doc.getElementsByTagName("si"))) {
      shared.push(Array.from(si.getElementsByTagName("t")).map((t) => t.textContent ?? "").join(""));
    }
  }
  // แผ่นงานแรกตามลำดับใน workbook.xml (ไม่ใช่ sheet1.xml เสมอไป)
  let sheetPath = [...files.keys()].filter((k) => k.startsWith("xl/worksheets/")).sort()[0];
  const wb = files.get("xl/workbook.xml");
  const rels = files.get("xl/_rels/workbook.xml.rels");
  if (wb && rels) {
    const first = parser.parseFromString(wb, "application/xml").getElementsByTagName("sheet")[0];
    const rid = first?.getAttribute("r:id") ?? first?.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
    const rel = Array.from(parser.parseFromString(rels, "application/xml").getElementsByTagName("Relationship")).find((r) => r.getAttribute("Id") === rid);
    const target = rel?.getAttribute("Target");
    if (target) {
      const path = target.startsWith("/") ? target.slice(1) : "xl/" + target.replace(/^\.\//, "");
      if (files.has(path)) sheetPath = path;
    }
  }
  const xml = sheetPath ? files.get(sheetPath) : undefined;
  if (!xml) throw new Error("no worksheet");
  const doc = parser.parseFromString(xml, "application/xml");
  const rows: string[][] = [];
  for (const r of Array.from(doc.getElementsByTagName("row"))) {
    const row: string[] = [];
    for (const c of Array.from(r.getElementsByTagName("c"))) {
      const ref = c.getAttribute("r") ?? "";
      const idx = ref ? colIndex(ref) : row.length;
      const t = c.getAttribute("t");
      let v = "";
      if (t === "s") v = shared[Number(c.getElementsByTagName("v")[0]?.textContent ?? -1)] ?? "";
      else if (t === "inlineStr") v = Array.from(c.getElementsByTagName("t")).map((x) => x.textContent ?? "").join("");
      else v = c.getElementsByTagName("v")[0]?.textContent ?? "";
      while (row.length < idx) row.push("");
      row[idx] = v;
    }
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => (c ?? "").trim() !== ""));
}

export type ImportRow = { name: string; nameEn: string; category: string; price: string; cost: string; barcode: string; stock: string };

const HEADERS: Record<keyof ImportRow, string[]> = {
  name: ["ชื่อสินค้า", "ชื่อ", "ชื่อเมนู", "สินค้า", "name", "product", "item"],
  nameEn: ["ชื่ออังกฤษ", "ชื่อภาษาอังกฤษ", "english", "name en", "name_en", "nameen"],
  category: ["หมวด", "หมวดหมู่", "category", "group"],
  price: ["ราคา", "ราคาขาย", "price"],
  cost: ["ต้นทุน", "cost"],
  barcode: ["บาร์โค้ด", "barcode", "รหัสสินค้า", "sku", "ean"],
  stock: ["สต็อก", "จำนวน", "คงเหลือ", "stock", "qty", "quantity"],
};

/** แถวแรก = หัวตาราง · จับคู่คอลัมน์ตามชื่อ (ไทย/อังกฤษ) · คืนแถวข้อมูล + คอลัมน์ที่หาไม่เจอ */
export function mapRows(rows: string[][]): { items: ImportRow[]; missing: string[]; found: (keyof ImportRow)[] } {
  const head = (rows[0] ?? []).map((h) => String(h ?? "").trim().toLowerCase());
  const col = {} as Record<keyof ImportRow, number>;
  for (const k of Object.keys(HEADERS) as (keyof ImportRow)[]) col[k] = head.findIndex((h) => HEADERS[k].some((a) => h === a.toLowerCase()));
  const missing = (["name", "price"] as const).filter((k) => col[k] < 0).map((k) => HEADERS[k][0]);
  const get = (r: string[], k: keyof ImportRow) => (col[k] >= 0 ? String(r[col[k]] ?? "").trim() : "");
  const items = rows.slice(1).map((r) => ({
    name: get(r, "name"), nameEn: get(r, "nameEn"), category: get(r, "category"), price: get(r, "price"), cost: get(r, "cost"), barcode: get(r, "barcode"), stock: get(r, "stock"),
  })).filter((r) => r.name);
  return { items, missing, found: (Object.keys(col) as (keyof ImportRow)[]).filter((k) => col[k] >= 0) };
}

/** ไฟล์ตัวอย่าง CSV (มี BOM ให้ Excel อ่านภาษาไทยถูก) */
export function templateCsv(): string {
  return "﻿" + [
    "ชื่อสินค้า,ชื่ออังกฤษ,หมวด,ราคา,ต้นทุน,บาร์โค้ด,สต็อก",
    "น้ำดื่ม 600 มล.,Water 600ml,เครื่องดื่ม,10,5,8850999000011,48",
    "ข้าวกะเพราไก่,Basil chicken rice,อาหาร,60,28,,",
  ].join("\r\n");
}
