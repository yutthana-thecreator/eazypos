"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signupAction } from "./actions";
import { makeL, type Lang } from "@/lib/i18n";
import Ezy from "../components/Ezy";

export default function SignupForm({ lang, trialDays }: { lang: Lang; trialDays: number }) {
  const [state, formAction, pending] = useActionState(signupAction, {});
  const L = makeL(lang);

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-ezy"><Ezy mood="happy" tone="happy" size={64}>{L("ยินดีต้อนรับครับ! เริ่มขายได้ในไม่กี่นาที", "Welcome! You'll be selling in minutes")}</Ezy></div>
        <h1>{L("สมัครใช้ EazyPOS", "Create your EazyPOS account")}</h1>
        <p className="sub">{L(`ทดลองใช้ฟรี ${trialDays} วัน ไม่ต้องใส่บัตร`, `${trialDays}-day free trial, no card needed`)}</p>
        <form className="form-grid" action={formAction}>
          <div>
            <label htmlFor="shopName">{L("ชื่อร้าน", "Shop name")}</label>
            <input id="shopName" name="shopName" required maxLength={80} defaultValue={state?.values?.shopName ?? ""} />
          </div>
          <div>
            <label htmlFor="shopType">{L("ประเภทร้าน", "Shop type")}</label>
            <select id="shopType" name="shopType" defaultValue={state?.values?.shopType ?? "restaurant"}>
              <option value="restaurant">{L("ร้านอาหาร", "Restaurant")}</option>
              <option value="cafe">{L("คาเฟ่ / ร้านเครื่องดื่ม", "Café / drinks")}</option>
              <option value="retail">{L("ร้านค้าปลีก", "Retail shop")}</option>
            </select>
          </div>
          <div>
            <label htmlFor="fullName">{L("ชื่อของคุณ (ไม่บังคับ)", "Your name (optional)")}</label>
            <input id="fullName" name="fullName" maxLength={80} defaultValue={state?.values?.fullName ?? ""} />
          </div>
          <div>
            <label htmlFor="email">{L("อีเมล", "Email")}</label>
            <input id="email" type="email" name="email" required autoComplete="username" defaultValue={state?.values?.email ?? ""} />
          </div>
          <div>
            <label htmlFor="password">{L("รหัสผ่าน (อย่างน้อย 8 ตัว)", "Password (at least 8 characters)")}</label>
            <input id="password" type="password" name="password" minLength={8} required autoComplete="new-password" />
          </div>
          <button className="btn block" type="submit" disabled={pending}>{pending ? "..." : L("สมัครและเริ่มใช้", "Sign up and start")}</button>
          {state?.error && <div className="alert error">{state.error}</div>}
        </form>
        <div className="auth-foot">
          {L("มีบัญชีแล้ว?", "Already have an account?")} <Link href="/login">{L("เข้าสู่ระบบ", "Sign in")}</Link>
        </div>
      </div>
    </div>
  );
}
