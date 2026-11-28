// รูปสินค้า — เก็บในตาราง ProductImage · URL มีเวลาที่อัปโหลด (?v=) จึงแคชได้ยาว เปลี่ยนรูปแล้ว URL เปลี่ยนเอง

export const MAX_IMAGE_BYTES = 400 * 1024; // ฝั่งเครื่องย่อเหลือ ~20–60KB อยู่แล้ว · กันคนส่งไฟล์ดิบตรง ๆ

export function productImageUrl(id: string, imageAt: Date | null | undefined): string | null {
  return imageAt ? `/api/products/${id}/image?v=${imageAt.getTime()}` : null;
}

// ตรวจชนิดไฟล์จากไบต์จริง (ไม่เชื่อ Content-Type ที่ส่งมา) — รับแค่ webp/jpeg/png กันไฟล์ HTML/SVG ปลอมเป็นรูป
export function sniffImage(b: Uint8Array): "image/webp" | "image/jpeg" | "image/png" | null {
  if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return "image/png";
  return null;
}
