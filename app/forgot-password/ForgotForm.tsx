"use client";

import Link from "next/link";
import { useActionState } from "react";
import { forgotAction } from "./actions";
import { makeL, type Lang } from "@/lib/i18n";

export default function ForgotForm({ lang }: { lang: Lang }) {
  const [state, formAction, pending] = useActionState(forgotAction, {});
  const L = makeL(lang);
  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <h1>{L("ลืมรหัสผ่าน", "Forgot password")}</h1>
        <p className="sub">{L("กรอกอีเมลที่ใช้สมัคร เราจะส่งลิงก์ตั้งรหัสผ่านใหม่ให้", "Enter your account email and we'll send a reset link")}</p>
        {state?.sent ? (
          <div className="alert success">{L("ถ้าอีเมลนี้มีบัญชีอยู่ เราส่งลิงก์ไปให้แล้ว กรุณาตรวจกล่องจดหมาย (รวมถึงสแปม)", "If an account exists for that email, a reset link is on its way. Check your inbox and spam folder.")}</div>
        ) : (
          <form className="form-grid" action={formAction}>
            <div>
              <label htmlFor="email">{L("อีเมล", "Email")}</label>
              <input id="email" type="email" name="email" required defaultValue={state?.values?.email ?? ""} />
            </div>
            <button className="btn block" disabled={pending}>{pending ? "..." : L("ส่งลิงก์", "Send link")}</button>
            {state?.error && <div className="alert error">{state.error}</div>}
          </form>
        )}
        <div className="auth-foot"><Link href="/login">{L("กลับไปเข้าสู่ระบบ", "Back to sign in")}</Link></div>
      </div>
    </div>
  );
}
