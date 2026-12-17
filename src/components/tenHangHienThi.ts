/** Chỉ chuẩn hóa chữ trên giao diện, giữ tên gốc cho URL, H1 và JSON-LD. */
export function tenHangHienThi(ten: string) {
  return ten.replace(/\bPixelhue\b/g, "PixelHue");
}

