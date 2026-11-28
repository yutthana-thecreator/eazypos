// ฝั่งเครื่องผู้ใช้: ย่อรูปก่อนอัปโหลด (รูปจากมือถือ 3–10MB → ~20–60KB) · ใช้ได้เฉพาะในเบราว์เซอร์

const MAX_SIDE = 640;

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("decode")); };
    img.src = url;
  });
}

const toBlob = (c: HTMLCanvasElement, type: string, q: number) => new Promise<Blob | null>((r) => c.toBlob(r, type, q));

/** ย่อด้านยาวไม่เกิน 640px → WebP (ถ้าเบราว์เซอร์เข้ารหัส WebP ไม่ได้ ใช้ JPEG) · คืน null ถ้าอ่านไฟล์ไม่ได้ */
export async function shrinkImage(file: Blob): Promise<Blob | null> {
  let img: HTMLImageElement;
  try { img = await loadImage(file); } catch { return null; }
  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#fff"; // PNG โปร่งใส → พื้นขาว (JPEG ไม่มีความโปร่งใส)
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const webp = await toBlob(c, "image/webp", 0.8);
  if (webp && webp.type === "image/webp") return webp;
  return toBlob(c, "image/jpeg", 0.82);
}
