/** ข้อผิดพลาดที่ควรแสดงให้ผู้ใช้เห็น (API แปลงเป็น HTTP status ตาม .status) */
export class OrderError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}
