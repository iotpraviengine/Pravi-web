import { NextResponse, type NextRequest } from "next/server";

import { maNoiBo } from "@/lib/maNoiBo";

/**
 * Proxy cho cổng kỹ thuật T009 (T021 viết lại bản đầy đủ theo contracts/duong-dan.md).
 * Một lần phân giải → một phản hồi: 410 | 301 | cho qua (200) | 404 thật.
 *
 * Với cacheComponents, notFound() trong trang chạy sau khi đã gửi phần khung nên vẫn ra 200
 * (docs/ghi-chu-next16.md) → mã 404 phải quyết ở đây, trước khi trang dựng.
 *
 * Thử nghiệm: biến cấp module `banChup` có giữ giữa các yêu cầu không (header x-skv-proxy báo số lần nạp).
 */
type Bang = { taoLuc: number; duongDan: string[]; chuyenHuong: Record<string, string>; xoaHan: string[] };
type BanChup = { bang: Bang; duongDan: Set<string>; xoaHan: Set<string>; layLuc: number };

const maTienTrinh = Math.random().toString(36).slice(2, 8);
let banChup: BanChup | null = null;
let dangNap: Promise<BanChup> | null = null;
let soLanNap = 0;

// Tuyến cố định của web mới (contracts/duong-dan.md). T013 đưa danh sách này về src/lib/tuyenDanhRieng.ts.
const TUYEN_CO_DINH = new Set(["", "san-pham", "tin-tuc", "cong-trinh", "lien-he", "tim-kiem", "khong-tim-thay"]);

async function layBang(): Promise<BanChup> {
  if (banChup && Date.now() - banChup.layLuc < 30_000) return banChup;
  // Nạp một lần cho nhiều yêu cầu đồng thời.
  dangNap ??= (async () => {
    const goc = `http://127.0.0.1:${process.env.PORT ?? 3000}`;
    const res = await fetch(`${goc}/api/noi-bo/bang-url`, { headers: { "x-noi-bo": maNoiBo() }, cache: "no-store" });
    if (!res.ok) throw new Error(`bang-url ${res.status}`);
    const bang = (await res.json()) as Bang;
    soLanNap++;
    return { bang, duongDan: new Set(bang.duongDan), xoaHan: new Set(bang.xoaHan), layLuc: Date.now() };
  })().finally(() => {
    dangNap = null;
  });
  try {
    banChup = await dangNap;
  } catch (e) {
    if (!banChup) throw e; // chưa có bản nào → để lỗi (503 ở dưới)
  }
  return banChup!;
}

// NextResponse.rewrite(..., { status }) KHÔNG giữ mã trạng thái (đo ở T009: ra 200), nên proxy tự trả HTML trang
// "không tìm thấy" kèm mã 404/410. HTML lấy một lần từ trang tĩnh /khong-tim-thay/ rồi giữ trong bộ nhớ.
let htmlLoi: string | null = null;
async function trangLoi(status: 404 | 410) {
  if (!htmlLoi) {
    const goc = `http://127.0.0.1:${process.env.PORT ?? 3000}`;
    const res = await fetch(`${goc}/khong-tim-thay/`, { cache: "no-store" }).catch(() => null);
    htmlLoi = res?.ok ? await res.text() : "<!doctype html><meta charset=utf-8><title>Không tìm thấy trang</title><h1>Không tìm thấy trang này</h1><p>Gọi 0968 240 789</p>";
  }
  return voiDauVet(
    new NextResponse(htmlLoi, {
      status,
      headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex", "cache-control": "no-store" },
    }),
  );
}

function voiDauVet(res: NextResponse) {
  res.headers.set("x-skv-proxy", `tt=${maTienTrinh};nap=${soLanNap}`);
  return res;
}

export async function proxy(request: NextRequest) {
  // Điều hướng nội bộ (RSC) — URL đã đúng dạng, cho qua.
  if (request.headers.has("rsc") || request.headers.has("next-router-prefetch")) return NextResponse.next();

  const url = request.nextUrl;
  let duongDan: string;
  try {
    duongDan = decodeURIComponent(url.pathname);
  } catch {
    return trangLoi(404);
  }
  const khoa = duongDan.toLowerCase().replace(/^\/+|\/+$/g, "");
  const chuan = khoa === "" ? "/" : `/${khoa}/`;

  let ban: BanChup;
  try {
    ban = await layBang();
  } catch {
    return new NextResponse("Hệ thống đang khởi động, vui lòng thử lại sau ít giây.", { status: 503 });
  }

  if (ban.xoaHan.has(khoa)) return trangLoi(410);

  const den = ban.bang.chuyenHuong[khoa];
  if (den) return voiDauVet(NextResponse.redirect(new URL(den + url.search, url), 301));

  if (ban.duongDan.has(khoa) || TUYEN_CO_DINH.has(khoa.split("/")[0]) && !khoa.includes("/")) {
    if (duongDan !== chuan) return voiDauVet(NextResponse.redirect(new URL(chuan + url.search, url), 301));
    return voiDauVet(NextResponse.next());
  }

  return trangLoi(404);
}

export const config = {
  // Bỏ qua tài nguyên nội bộ, trang quản trị, API, tệp gốc WordPress và tệp có đuôi (contracts/duong-dan.md bước 2).
  matcher: ["/((?!_next/|api/|admin(?:/|$)|wp-content/|media/|.*\\.[a-z0-9]+$).*)"],
};
