// รูปแบบออเดอร์ที่ส่งให้หน้าจอ (ใช้ร่วมกันทั้ง server page และ API) — client-safe (type + ฟังก์ชันล้วน)
export type OrderItemDTO = { id: string; name: string; nameEn: string; price: number; qty: number; note: string; options: string };

export type OrderDTO = {
  id: string;
  number: number;
  /** เลขคิวรายวัน (ร้านที่เปิดเลขคิว) */
  queueNo: number | null;
  source: string;
  tableId: string | null;
  tableName: string;
  status: string;
  kitchenStatus: string;
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: string | null;
  /** ออเดอร์ QR แบบจ่ายก่อน: วิธีที่ลูกค้าเลือก (promptpay | cash) */
  payIntent: string | null;
  /** ลูกค้ากด "โอนแล้ว" เมื่อไร (ISO) */
  payClaimedAt: string | null;
  note: string;
  staffName: string;
  voidReason: string | null;
  createdAt: string;
  paidAt: string | null;
  items: OrderItemDTO[];
};

type OrderRow = Omit<OrderDTO, "createdAt" | "paidAt" | "payClaimedAt" | "items"> & {
  createdAt: Date;
  paidAt: Date | null;
  payClaimedAt: Date | null;
  items: OrderItemDTO[];
};

export function toOrderDto(o: OrderRow): OrderDTO {
  return {
    id: o.id,
    number: o.number,
    queueNo: o.queueNo,
    source: o.source,
    tableId: o.tableId,
    tableName: o.tableName,
    status: o.status,
    kitchenStatus: o.kitchenStatus,
    subtotal: o.subtotal,
    discount: o.discount,
    total: o.total,
    paymentMethod: o.paymentMethod,
    payIntent: o.payIntent,
    payClaimedAt: o.payClaimedAt ? o.payClaimedAt.toISOString() : null,
    note: o.note,
    staffName: o.staffName,
    voidReason: o.voidReason,
    createdAt: o.createdAt.toISOString(),
    paidAt: o.paidAt ? o.paidAt.toISOString() : null,
    items: o.items.map((i) => ({ id: i.id, name: i.name, nameEn: i.nameEn, price: i.price, qty: i.qty, note: i.note, options: i.options })),
  };
}

/** เลขออเดอร์แสดงผล 4 หลัก เช่น #0042 */
export function orderNo(n: number): string {
  return "#" + String(n).padStart(4, "0");
}
