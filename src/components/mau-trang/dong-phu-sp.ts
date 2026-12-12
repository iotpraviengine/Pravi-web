import { dinhDangSo } from "@/lib/dinhDangSo";

import { layPayload } from "./chung";

export type HangThongSoGon = { ten?: string | null; giaTri?: string | null; donVi?: string | null };

/**
 * Dòng phụ dưới tên sản phẩm: sức tải của thiết bị, chỉ từ hàng thông số công khai (đã đối chiếu, nguồn hợp lệ), kèm đơn vị.
 * Ưu tiên sức tải cả thiết bị, rồi sức tải mỗi card; bỏ sức tải "mỗi cổng". Không có thì không hiện dòng phụ.
 */
export function dongPhu(ts: HangThongSoGon[] | null | undefined): string | null {
  const ds = (ts ?? []).filter((x) => x.ten && x.giaTri?.trim());
  const laTai = (x: HangThongSoGon) => /sức tải|khả năng tải|dung lượng tải|tải tối đa/i.test(x.ten!);
  const moiCong = (x: HangThongSoGon) => /mỗi cổng|per port/i.test(x.ten!);
  const tai = ds.find((x) => laTai(x) && /thiết bị/i.test(x.ten!)) ?? ds.find((x) => laTai(x) && !moiCong(x));
  if (!tai) {
    // Fable 02/12: bộ xử lý dạng cắm card (H series) không có một con số "tải tối đa" → dùng số cổng Input tối đa trong cùng bảng
    // thông số công khai (thuật ngữ GLOSSARY.md). Không có thì không hiện dòng phụ (không tự điền).
    const vao = ds.find((x) => /^(số )?cổng (vào|input) tối đa$/i.test(x.ten!.trim()));
    const so = vao?.giaTri!.trim().match(/^(\d[\d.]*)/)?.[1];
    return so ? `Tối đa ${so} cổng Input` : null;
  }
  // Số điểm ảnh từ 1 triệu viết "x,y triệu pixel" (tối đa 2 chữ số lẻ, cắt bớt không làm tròn lên); dưới 1 triệu giữ số đầy đủ.
  // Giá trị có phần giải thích kèm (vd "10,4 triệu pixel – (W–H) 16384…") → chỉ lấy phần đầu. Không đổi giá trị kỹ thuật;
  // chỉ thống nhất chữ đơn vị "pixel" → "điểm ảnh" (rà 30/11).
  const gt = tai.giaTri!.trim().split(/\s+[–-]\s+|\s*\(|;/)[0].trim();
  const dv = (tai.donVi?.trim() ?? "").replace(/\bpixels?\b/i, "điểm ảnh");
  const moiCard = /mỗi card/i.test(tai.ten!);
  let v: string;
  const kichThuoc = /^(\d+)\s*[×x]\s*(\d+)/.exec(gt);
  if (kichThuoc) {
    // Sức tải dạng rộng × cao (card nhận, vd A10s Pro "512×512@60Hz"): giữ kích thước, điều kiện tần số/độ sâu màu để ở trang
    // sản phẩm.
    v = `Tải tối đa ${kichThuoc[1]} × ${kichThuoc[2]} điểm ảnh${moiCard ? " mỗi card" : ""}`;
  } else {
    let so = gt.replace(/\bpixels?\b/i, "điểm ảnh");
    let donVi = dv;
    if (/^\d+$/.test(gt) && /^điểm ảnh$/i.test(dv)) {
      const n = Number(gt);
      so = n >= 1_000_000 ? `${(Math.floor(n / 10_000) / 100).toLocaleString("vi-VN", { maximumFractionDigits: 2 })} triệu` : dinhDangSo(n);
      donVi = "điểm ảnh";
    }
    v = `Tải tối đa ${so}${donVi ? ` ${donVi}` : ""}${moiCard ? " mỗi card" : ""}`;
  }
  return v.length > 44 ? `${v.slice(0, 43).trimEnd()}…` : v;
}

/**
 * Dòng thông số dưới tên trên thẻ sản phẩm (mẫu GUDRIX 2: `.ts-the`). Đọc bằng quyền khách (hook afterRead chỉ trả hàng thông số
 * công khai có nguồn hợp lệ), một truy vấn cho cả trang. Không có sức tải công khai thì không có dòng (thẻ rơi về tên hãng).
 */
export async function layDongPhu(ids: (number | string)[]): Promise<Map<string, string | null>> {
  const kq = new Map<string, string | null>();
  if (!ids.length) return kq;
  const payload = await layPayload();
  const r = await payload.find({ collection: "san-pham", where: { id: { in: ids } } as never, limit: ids.length, depth: 0, overrideAccess: false, select: { thongSo: true } });
  for (const x of r.docs as unknown as { id: number | string; thongSo?: HangThongSoGon[] | null }[]) kq.set(String(x.id), dongPhu(x.thongSo));
  return kq;
}
