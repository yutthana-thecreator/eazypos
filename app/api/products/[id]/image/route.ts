import { prisma } from "@/lib/db";
import { apiError, requireApi } from "@/lib/context";
import { fail, ok } from "@/lib/http";
import { MAX_IMAGE_BYTES, sniffImage } from "@/lib/productImage";

export const runtime = "nodejs";

type P = { params: Promise<{ id: string }> };

// ดูรูป — เปิดสาธารณะ (เมนู QR ของลูกค้าใช้ด้วย) · รูปสินค้าไม่ใช่ข้อมูลลับ · URL มี ?v= จึงแคชยาวได้
export async function GET(_req: Request, { params }: P) {
  const { id } = await params;
  const img = await prisma.productImage.findUnique({ where: { productId: id }, select: { mime: true, data: true } });
  if (!img) return new Response("not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(new Uint8Array(img.data), {
    headers: {
      "Content-Type": img.mime,
      "Content-Length": String(img.data.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}

// ใส่/เปลี่ยนรูป — body เป็นไฟล์รูปดิบ (ฝั่งเครื่องย่อแล้ว) · ต้องเป็นผู้จัดการ/เจ้าของ และสินค้าต้องเป็นของร้านตัวเอง
export async function PUT(req: Request, { params }: P) {
  const g = await requireApi("manage");
  if (g.error) return g.error;
  const { shop } = g.ctx;
  try {
    const { id } = await params;
    const product = await prisma.product.findFirst({ where: { id, shopId: shop.id }, select: { id: true } });
    if (!product) return apiError("ไม่พบสินค้า", 404);
    const declared = Number(req.headers.get("content-length") ?? 0);
    if (declared > MAX_IMAGE_BYTES) return apiError("รูปใหญ่เกินไป (สูงสุด 400KB)", 413);
    const buf = new Uint8Array(await req.arrayBuffer());
    if (buf.length === 0) return apiError("ไม่พบไฟล์รูป");
    if (buf.length > MAX_IMAGE_BYTES) return apiError("รูปใหญ่เกินไป (สูงสุด 400KB)", 413);
    const mime = sniffImage(buf);
    if (!mime) return apiError("รองรับเฉพาะรูป JPG, PNG หรือ WebP");
    const now = new Date();
    await prisma.$transaction([
      prisma.productImage.upsert({
        where: { productId: id },
        create: { productId: id, shopId: shop.id, mime, data: buf },
        update: { mime, data: buf },
      }),
      prisma.product.update({ where: { id }, data: { imageAt: now } }),
    ]);
    return ok({ imageAt: now.getTime() });
  } catch (e) {
    return fail(e);
  }
}

// ลบรูป
export async function DELETE(_req: Request, { params }: P) {
  const g = await requireApi("manage");
  if (g.error) return g.error;
  const { shop } = g.ctx;
  try {
    const { id } = await params;
    const r = await prisma.product.updateMany({ where: { id, shopId: shop.id }, data: { imageAt: null } });
    if (r.count === 0) return apiError("ไม่พบสินค้า", 404);
    await prisma.productImage.deleteMany({ where: { productId: id, shopId: shop.id } });
    return ok();
  } catch (e) {
    return fail(e);
  }
}
