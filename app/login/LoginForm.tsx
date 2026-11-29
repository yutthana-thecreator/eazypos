"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction } from "./actions";
import { makeL, type Lang } from "@/lib/i18n";
import Ezy from "../components/Ezy";

export default function LoginForm({ lang, resetDone = false, support }: { lang: Lang; resetDone?: boolean; support?: React.ReactNode }) {
  const [state, formAction, pending] = useActionState(loginAction, {});
  const L = makeL(lang);

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-ezy"><Ezy mood="hello" size={64}>{L("สวัสดีครับ! ผมน้อง Ezy เพื่อนช่วยดูแลร้านของคุณ", "Hi! I'm Ezy, your shop buddy")}</Ezy></div>
        <h1>{L("เข้าสู่ระบบ", "Sign in")}</h1>
        <p className="sub">{L("ล็อกอินครั้งเดียวต่อเครื่อง แล้วให้พนักงานเข้าด้วย PIN", "Sign in once per device, then staff use their PIN")}</p>
        {resetDone && <div className="alert success" style={{ marginBottom: 12 }}>{L("ตั้งรหัสผ่านใหม่แล้ว เข้าสู่ระบบได้เลย", "Password updated. You can sign in now.")}</div>}
        <form className="form-grid" action={formAction}>
          <div>
            <label htmlFor="email">{L("อีเมล", "Email")}</label>
            <input id="email" type="email" name="email" autoComplete="username" required defaultValue={state?.values?.email ?? ""} />
          </div>
          <div>
            <label htmlFor="password">{L("รหัสผ่าน", "Password")}</label>
            <input id="password" type="password" name="password" autoComplete="current-password" required />
          </div>
          <label className="check">
            <input type="checkbox" name="remember" defaultChecked={state?.values?.remember ?? true} />
            <span>{L("จดจำเครื่องนี้ 30 วัน", "Remember this device for 30 days")}</span>
          </label>
          <button className="btn block" type="submit" disabled={pending}>{pending ? "..." : L("เข้าสู่ระบบ", "Sign in")}</button>
          {state?.error && <div className="alert error">{state.error}</div>}
          <Link href="/forgot-password" className="small center">{L("ลืมรหัสผ่าน?", "Forgot password?")}</Link>
        </form>
        <div className="auth-foot">
          {L("ยังไม่มีบัญชี?", "No account yet?")} <Link href="/signup">{L("สมัครใช้ฟรี", "Sign up free")}</Link>
        </div>
        {support}
      </div>
    </div>
  );
}
