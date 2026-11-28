"use client";

import { useActionState } from "react";
import { resetAction } from "./actions";
import { makeL, type Lang } from "@/lib/i18n";

export default function ResetForm({ lang, token }: { lang: Lang; token: string }) {
  const [state, formAction, pending] = useActionState(resetAction, {});
  const L = makeL(lang);
  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <h1>{L("ตั้งรหัสผ่านใหม่", "Set a new password")}</h1>
        <form className="form-grid" action={formAction} style={{ marginTop: 12 }}>
          <input type="hidden" name="token" value={token} />
          <div>
            <label htmlFor="password">{L("รหัสผ่านใหม่ (อย่างน้อย 8 ตัว)", "New password (at least 8 characters)")}</label>
            <input id="password" type="password" name="password" minLength={8} required autoComplete="new-password" />
          </div>
          <div>
            <label htmlFor="confirm">{L("ยืนยันรหัสผ่านใหม่", "Confirm new password")}</label>
            <input id="confirm" type="password" name="confirm" minLength={8} required autoComplete="new-password" />
          </div>
          <button className="btn block" disabled={pending}>{pending ? "..." : L("บันทึกรหัสผ่าน", "Save password")}</button>
          {state?.error && <div className="alert error">{state.error}</div>}
        </form>
      </div>
    </div>
  );
}
