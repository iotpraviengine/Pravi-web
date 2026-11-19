import { NextResponse, type NextRequest } from "next/server";

import { BanChupUrl, type BangUrl } from "@/lib/bangUrl";
import { duongDanChuan, khoaTra, laDangChuan } from "@/lib/chuanHoaUrl";
import { maNoiBo } from "@/lib/maNoiBo";
import { laTuyenCoDinhDaDung } from "@/lib/tuyenDanhRieng";

/**
 * Proxy (T021) — nơi duy nhất quyết chuyển hướng và mã lỗi cho trang công khai, theo contracts/duong-dan.md:
 * một lần phân giải → một phản hồi: 410 | 301 | cho qua (200) | 404 thật.
 *
 * - Với cacheComponents, notFound() trong trang ra 200 → mã 404/410 quyết ở đây (docs/cong-ky-thuat.md).
 * - NextResponse.rewrite(..., { status }) không giữ mã → trả HTML trang lỗi kèm mã.
 * - Bảng URL: bản chụp trong bộ nhớ tiến trình (src/lib/bangUrl.ts), lấy từ route nội bộ /api/noi-bo/bang-url.
 */
const goc = () => `http://127.0.0.1:${process.env.PORT ?? 3000}`;
const tieuDeNoiBo = () => ({ "x-noi-bo": maNoiBo() });

const banChup = new BanChupUrl({
  async laySo() {
    const r = await fetch(`${goc()}/api/noi-bo/bang-url?chi=so`, { headers: tieuDeNoiBo(), cache: "no-store" });
    if (!r.ok) throw new Error(`bang-url so ${r.status}`);
    return ((await r.json()) as { so: number }).so;
  },
  async layBang() {
    const r = await fetch(`${goc()}/api/noi-bo/bang-url`, { headers: tieuDeNoiBo(), cache: "no-store" });
    if (!r.ok) throw new Error(`bang-url ${r.status}`);
    return (await r.json()) as BangUrl;
  },
});

let htmlLoi: string | null = null;
async function trangLoi(status: 404 | 410) {
  if (!htmlLoi) {
    const res = await fetch(`${goc()}/khong-tim-thay/`, { cache: "no-store" }).catch(() => null);
    htmlLoi = res?.ok
      ? await res.text()
      : '<!doctype html><meta charset="utf-8"><title>Không tìm thấy trang</title><h1>Không tìm thấy trang này</h1><p>Gọi <a href="tel:0968240789">0968 240 789</a></p>';
  }
  return new NextResponse(htmlLoi, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex", "cache-control": "no-store" },
  });
}

export async function proxy(request: NextRequest) {
  // Điều hướng nội bộ (RSC/prefetch) — URL do chính trang tạo ra, cho qua.
  if (request.headers.has("rsc") || request.headers.has("next-router-prefetch")) return NextResponse.next();
  if (request.method !== "GET" && request.method !== "HEAD") return NextResponse.next();

  const url = request.nextUrl;
  const khoa = khoaTra(url.pathname);
  if (khoa === null) return trangLoi(404);

  // Yêu cầu nội bộ có mã được buộc làm mới bản chụp ngay (bài kiểm, công cụ quét sau khi nhập).
  if (request.headers.get("x-noi-bo-lam-moi") === maNoiBo()) banChup.lamMoiNgay();

  try {
    await banChup.damBao();
  } catch {
    return new NextResponse("Hệ thống đang khởi động, vui lòng thử lại sau ít giây.", {
      status: 503,
      headers: { "retry-after": "5", "cache-control": "no-store" },
    });
  }

  const kq = banChup.phanGiai(khoa);
  if (kq.loai === "xoa-han") return trangLoi(410);
  if (kq.loai === "chuyen") return NextResponse.redirect(new URL(kq.den + url.search, url), 301);

  if (kq.loai === "song" || laTuyenCoDinhDaDung(khoa)) {
    if (!laDangChuan(url.pathname)) return NextResponse.redirect(new URL(duongDanChuan(khoa) + url.search, url), 301);
    return NextResponse.next();
  }
  return trangLoi(404);
}

export const config = {
  // Bỏ qua tài nguyên nội bộ, trang quản trị, API, tệp gốc WordPress, ảnh mới và tệp có đuôi (contracts/duong-dan.md bước 2).
  matcher: ["/((?!_next/|api/|admin(?:/|$)|wp-content/|media/|.*\\.[a-z0-9]+$).*)"],
};
