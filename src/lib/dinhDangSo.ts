/** Định dạng số kiểu Việt Nam (hiến pháp III): 2,5 · 1.600 · 0,9375. */
const boDinhDang = new Map<string, Intl.NumberFormat>();

export function dinhDangSo(so: number, toiDaThapPhan = 4): string {
  const khoa = String(toiDaThapPhan);
  let f = boDinhDang.get(khoa);
  if (!f) {
    f = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: toiDaThapPhan });
    boDinhDang.set(khoa, f);
  }
  return f.format(so);
}

/** Đọc số người dùng gõ kiểu Việt ("7,5", "1.600") hoặc kiểu Anh ("7.5"); trả null nếu không phải số. */
export function docSo(chuoi: string): number | null {
  const s = chuoi.trim().replace(/\s/g, "");
  if (!s) return null;
  let chuan: string;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) chuan = s.replace(/\./g, "").replace(",", "."); // 1.600 hoặc 1.600,5
  else if (/^\d+,\d+$/.test(s)) chuan = s.replace(",", "."); // 7,5
  else if (/^\d+(\.\d+)?$/.test(s)) chuan = s; // 7.5 hoặc 16
  else return null;
  const n = Number(chuan);
  return Number.isFinite(n) ? n : null;
}
