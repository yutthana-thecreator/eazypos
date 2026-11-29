"use client";

import { useMemo, useState } from "react";
import { makeL, type Lang } from "@/lib/i18n";
import { fmtBaht, round2 } from "@/lib/money";
import { missingRequired, summarize, type OptChoice, type OptGroup } from "@/lib/optionTypes";

// เลือกตัวเลือกเสริมของเมนู (ความหวาน / ขนาด / ท็อปปิ้ง) — ใช้ทั้งหน้าขายและเมนู QR ของลูกค้า
export default function OptionPicker({ lang, title, basePrice, groups, onAdd, onClose }: {
  lang: Lang;
  title: string;
  basePrice: number;
  groups: OptGroup[];
  onAdd: (c: OptChoice, qty: number) => void;
  onClose: () => void;
}) {
  const L = makeL(lang);
  // ค่าเริ่มต้น: กลุ่มบังคับที่เลือกได้อย่างเดียว → เลือกตัวแรกไว้ให้ (เช่น หวานปกติ)
  const [ids, setIds] = useState<string[]>(() => groups.filter((g) => g.required && g.maxSelect <= 1 && g.options[0]).map((g) => g.options[0].id));
  const [qty, setQty] = useState(1);
  const choice = useMemo(() => summarize(groups, ids, lang), [groups, ids, lang]);
  const missing = missingRequired(groups, ids);
  const unit = round2(basePrice + choice.extra);

  function toggle(g: OptGroup, id: string) {
    setIds((prev) => {
      const inGroup = new Set(g.options.map((o) => o.id));
      if (g.maxSelect <= 1) return [...prev.filter((x) => !inGroup.has(x)), id];
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.filter((x) => inGroup.has(x)).length >= g.maxSelect) return prev;
      return [...prev, id];
    });
  }

  return (
    <div className="modal-back" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal opt-picker" role="dialog" aria-modal="true" aria-label={title}>
        <h2>{title}</h2>
        {groups.map((g) => {
          const single = g.maxSelect <= 1;
          return (
            <fieldset key={g.id} className="opt-group">
              <legend>
                {lang === "en" && g.nameEn ? g.nameEn : g.name}{" "}
                <span className="muted small">
                  {g.required ? L("(ต้องเลือก)", "(required)") : L("(ไม่บังคับ)", "(optional)")}
                  {!single && ` · ${L(`เลือกได้ ${g.maxSelect}`, `up to ${g.maxSelect}`)}`}
                </span>
              </legend>
              <div className="opt-list">
                {g.options.map((o) => {
                  const on = ids.includes(o.id);
                  return (
                    <button key={o.id} type="button" className="opt-btn" aria-pressed={on} onClick={() => toggle(g, o.id)}>
                      <span>{lang === "en" && o.nameEn ? o.nameEn : o.name}</span>
                      {o.price > 0 && <span className="num">+{fmtBaht(o.price)}</span>}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          );
        })}
        <div className="row between" style={{ marginTop: 12 }}>
          <div className="stepper">
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label={L("ลด", "Less")}>−</button>
            <span className="num">{qty}</span>
            <button type="button" onClick={() => setQty((q) => Math.min(99, q + 1))} aria-label={L("เพิ่ม", "More")}>+</button>
          </div>
          <b className="num" style={{ fontSize: 20 }}>{fmtBaht(unit * qty)}</b>
        </div>
        {missing.length > 0 && <div className="muted small" style={{ marginTop: 6 }}>{L("ยังไม่ได้เลือก", "Please choose")}: {missing.map((g) => (lang === "en" && g.nameEn ? g.nameEn : g.name)).join(", ")}</div>}
        <div className="modal-actions">
          <button type="button" className="btn ghost" onClick={onClose}>{L("ยกเลิก", "Cancel")}</button>
          <button type="button" className="btn lg" disabled={missing.length > 0} onClick={() => onAdd(choice, qty)}>{L("ใส่ตะกร้า", "Add")}</button>
        </div>
      </div>
    </div>
  );
}
