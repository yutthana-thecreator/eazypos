"use client";

import { api } from "@/lib/client";

export default function LogoutButton({ label }: { label: string }) {
  return (
    <button
      className="btn ghost"
      onClick={async () => {
        await api("/api/auth/logout", "POST");
        window.location.href = "/login";
      }}
    >
      {label}
    </button>
  );
}
