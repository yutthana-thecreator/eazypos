import Link from "next/link";

export default function NotFound() {
  return (
    <div className="auth-wrap">
      <div className="auth-card center">
        <h1>ไม่พบหน้านี้</h1>
        <p className="sub">Page not found</p>
        <Link className="btn" href="/">กลับหน้าแรก / Home</Link>
      </div>
    </div>
  );
}
