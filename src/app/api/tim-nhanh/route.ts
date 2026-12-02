import { timKiem } from "@/lib/timKiem";

/**
 * Gợi ý khi gõ (02/12): 6 sản phẩm + 3 bài đầu cho ô tìm ở đầu trang và trang /tim-kiem/. Dùng chung chỉ mục đã đệm của
 * trang tìm kiếm (chỉ dữ liệu khách xem được), nên trả lời trong vài mili giây khi chỉ mục đã nóng. Không ghi gì, không nhận
 * dữ liệu ngoài chữ tìm (cắt 100 ký tự). lamMoi cũng gọi đường này để dựng sẵn chỉ mục ngay sau khi sản phẩm/bài đổi.
 */
export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").slice(0, 100).trim();
  const kq = await timKiem(q);
  const sp = kq.sanPham.slice(0, 6).map((x) => ({ ten: x.ten, url: `/${x.slug}/`, phu: x.phu ?? "" }));
  const bai = kq.baiViet.slice(0, 3).map((x) => ({ ten: x.ten, url: `/${x.slug}/` }));
  return Response.json(
    { q, sua: kq.sua ?? null, motPhan: Boolean(kq.motPhan), tongSp: kq.sanPham.length, tongBai: kq.baiViet.length, sp, bai },
    { headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } },
  );
}
