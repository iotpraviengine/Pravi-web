import { after } from "next/server";
import { revalidateTag } from "next/cache";

import { doiPhienBanChiMuc } from "./timKiemPhienBan";

/**
 * Tag bộ nhớ đệm cho từng đầu ra (T023) — research 8, quickstart 6 ("lên trang ≤ 1 phút sau khi cache đã nóng").
 * Hàm đọc dữ liệu công khai dùng `"use cache"` + `cacheTag(...)` với các tag này (gắn khi dựng mẫu trang ở Phase 3–5).
 */
export const tag = {
  taiLieu: (loai: string, id: string | number) => `tl:${loai}:${id}`,
  slug: (slug: string) => `slug:${slug}`,
  danhSach: (loai: string) => `ds:${loai}`,
  global: (slug: string) => `gl:${slug}`,
  sitemap: "sitemap",
  timKiem: "tim-kiem",
  bangUrl: "bang-url",
} as const;

/**
 * Làm mới các tag SAU KHI giao dịch đã commit: dùng `after()` của Next (chạy sau khi phản hồi gửi đi — lúc đó Payload đã
 * commit). Ngoài ngữ cảnh yêu cầu (script nhập chạy bằng Local API) thì `after()` ném lỗi → làm mới ngay.
 */
export function lamMoi(...tags: string[]) {
  const chay = () => {
    // Chỉ mục tìm kiếm hết hạn NGAY (không phục vụ bản cũ lần đầu — mục vừa gỡ không còn hiện, Fable P7-06); tag khác giữ "max".
    for (const t of tags) revalidateTag(t, t === tag.timKiem ? { expire: 0 } : "max");
    // 02/12: dựng lại chỉ mục tìm kiếm ngay (ở nền) thay vì để khách tìm đầu tiên chờ 2–6 s.
    if (tags.includes(tag.timKiem)) {
      doiPhienBanChiMuc();
      const port = process.env.PORT ?? 3000;
      setTimeout(() => {
        fetch(`http://127.0.0.1:${port}/api/tim-nhanh?q=skv`, { cache: "no-store", signal: AbortSignal.timeout(30000) }).catch(() => {});
      }, 1500);
    }
  };
  try {
    after(chay);
  } catch {
    try {
      chay();
    } catch {
      /* ngoài Next (script) — không có bộ nhớ đệm để làm mới */
    }
  }
}
