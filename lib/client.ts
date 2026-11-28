// ตัวช่วยเรียก API จากฝั่ง client — คืน { ok, message, ...ข้อมูล } เสมอ ไม่โยน error
export type ApiResult<T = Record<string, unknown>> = { ok: boolean; message?: string; code?: string } & Partial<T>;

export async function api<T = Record<string, unknown>>(path: string, method: "GET" | "POST" | "PATCH" | "DELETE" = "GET", body?: unknown): Promise<ApiResult<T>> {
  try {
    const res = await fetch(path, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    const j = (await res.json().catch(() => ({}))) as ApiResult<T>;
    if (res.status === 401 && j.code === "unauthenticated") {
      window.location.href = "/login";
    }
    if (res.status === 402) {
      window.location.href = "/billing";
    }
    return { ...j, ok: res.ok && j.ok !== false, message: j.message ?? (res.ok ? undefined : `HTTP ${res.status}`) };
  } catch {
    return { ok: false, message: "เชื่อมต่อไม่ได้ กรุณาตรวจอินเทอร์เน็ตแล้วลองใหม่ / Connection failed" } as ApiResult<T>;
  }
}
