import { NextResponse, type NextRequest } from "next/server";

import { BanChupUrl, type BangUrl } from "@/lib/bangUrl";
import { duongDanChuan, khoaTra, laDangChuan } from "@/lib/chuanHoaUrl";
import { HEADER_TRANG } from "@/lib/layTrang";
import { docSoTrang, TUYEN_CO_DINH_PHAN_TRANG } from "@/lib/phanTrang";
import { maNoiBo } from "@/lib/maNoiBo";
import { TEN_HIEN_THI } from "@/lib/site";
import { laTuyenCoDinhDaDung } from "@/lib/tuyenDanhRieng";

/**
 * Proxy (T021) — nơi duy nhất quyết chuyển hướng và mã lỗi cho trang công khai, theo contracts/duong-dan.md:
 * một lần phân giải → một phản hồi: 410 | 301 | cho qua (200) | 404 thật.
 *
 * - Với cacheComponents, notFound() trong trang ra 200 → mã 404/410 quyết ở đây (docs/cong-ky-thuat.md).
 * - Bảng URL: bản chụp trong bộ nhớ, hỏi số phiên bản ở mỗi yêu cầu qua loopback (src/lib/bangUrl.ts); không hỏi được → 503.
 * - Rủi ro còn lại đã ghi nhận: một thay đổi URL commit đúng trong vài mili giây giữa lúc proxy kiểm và lúc trang đọc DB có thể
 *   cho trang dựng "không tìm thấy" kèm noindex (mã 200) một lần; lần tải lại kế tiếp đúng mã. Chỉ đóng hẳn được nếu dựng
 *   trang trong cùng giao dịch với bước kiểm — không làm được với cacheComponents.
 * Sửa sau rà soát Codex 19/11: trang lỗi viết sẵn trong code, không tự gọi HTTP (SKV-10); fetch nội bộ có hạn 3 giây
 * (SKV-15); không còn header làm mới từ ngoài (SKV-17); điều hướng RSC cũng đi qua cùng quyết định URL (SKV-16).
 */
const goc = () => `http://127.0.0.1:${process.env.PORT ?? 3000}`;
const goiNoiBo = (duong: string) =>
  fetch(`${goc()}${duong}`, { headers: { "x-noi-bo": maNoiBo() }, cache: "no-store", signal: AbortSignal.timeout(3000) });

// Codex lượt 3, mục 3: không xác định được trạng thái hiện tại → 503 ngay (không dùng bản chụp cũ, dungCuToiDaMs = 0).
const banChup = new BanChupUrl({
  async laySo() {
    const r = await goiNoiBo("/api/noi-bo/bang-url?chi=so");
    if (!r.ok) throw new Error(`bang-url so ${r.status}`);
    return ((await r.json()) as { so: number }).so;
  },
  async layBang() {
    const r = await goiNoiBo("/api/noi-bo/bang-url");
    if (!r.ok) throw new Error(`bang-url ${r.status}`);
    return (await r.json()) as BangUrl;
  },
}, 0);

/** Nhóm sản phẩm lớn gợi ý trên trang 404/410 (T084) — viết sẵn, không đọc DB (trang lỗi phải chạy cả khi DB lỗi). */
const GOI_Y_NHOM: [string, string][] = [
  ["Màn hình LED", "/man-hinh-led/"],
  ["Bộ xử lý hình ảnh", "/bo-xu-ly-hinh-anh-va-dieu-khien/"],
  ["Linh kiện màn LED", "/phu-kien-man-led/"],
  ["Đèn sân khấu", "/den-san-khau/"],
  ["Thiết bị hiệu ứng", "/thiet-bi-hieu-ung-san-khau/"],
];

const HTML_LOI = (tieuDe: string, loiNhan: string, goiY = true) => `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>${tieuDe} – ${TEN_HIEN_THI}</title>
<style>body{font-family:system-ui,sans-serif;background:#000;color:#f5f5f7;margin:0;padding:4rem 1rem;line-height:1.5}main{max-width:640px;margin:0 auto}
a{color:#f5f5f7}h2{font-size:1rem;margin:2rem 0 .5rem}form{display:flex;gap:.5rem;flex-wrap:wrap}label{width:100%}
input{flex:1;min-width:12rem;min-height:44px;padding:0 .75rem;border:1px solid #86868b;border-radius:8px;background:#1d1d1f;color:#f5f5f7;font:inherit}
button{min-height:44px;padding:0 1.25rem;border:0;border-radius:8px;background:#f5f5f7;color:#000;font:inherit;font-weight:600;cursor:pointer}
ul{padding-left:1.25rem}li{margin:.35rem 0}li a{display:inline-block;min-height:24px}</style>
</head><body><main><a href="/" aria-label="${TEN_HIEN_THI} — Trang chủ" style="display:inline-block;margin-bottom:2rem"><img src="/images/brand/skv-logo-trang.svg" width="64" height="40" alt=""></a><h1>${tieuDe}</h1><p>${loiNhan}</p>${
  goiY
    ? `
<form action="/tim-kiem/" method="get" role="search"><label for="q">Tìm sản phẩm hoặc bài viết</label>
<input id="q" name="q" type="search" placeholder="Ví dụ: NovaStar H5, máy phun khói" autocomplete="off"><button type="submit">Tìm</button></form>
<h2>Nhóm sản phẩm</h2><ul>${GOI_Y_NHOM.map(([t, h]) => `<li><a href="${h}">${t}</a></li>`).join("")}<li><a href="/san-pham/">Tất cả sản phẩm</a></li></ul>`
    : ""
}
<p>Xem <a href="/san-pham/">sản phẩm</a>, <a href="/lien-he/">liên hệ SKV</a> hoặc về <a href="/">trang chủ</a>.</p></main></body></html>`;

function trangLoi(status: 404 | 410 | 503) {
  const html =
    status === 410
      ? HTML_LOI("Nội dung này đã được gỡ", "Trang bạn tìm không còn trên website SKV Lighting.")
      : status === 503
        ? HTML_LOI("Website đang bận", "Vui lòng thử lại sau ít giây.", false)
        : HTML_LOI("Không tìm thấy trang này", "Trang có thể đã đổi địa chỉ hoặc không tồn tại.");
  return new NextResponse(html, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "x-robots-tag": "noindex",
      "cache-control": "no-store",
      ...(status === 503 ? { "retry-after": "5" } : {}),
    },
  });
}

/**
 * Trước khi 301 kèm query: nếu có ?trang và đích là danh sách phân trang, kiểm số trang ngay (một bước, không 301 tới 404).
 * Không có ?trang → 200 (không cần gọi). Lỗi gọi nội bộ → 503.
 */
async function kiemTrangDich(khoaDich: string | null, url: URL): Promise<200 | 404 | 503> {
  if (!url.searchParams.has("trang") || khoaDich === null) return 200;
  try {
    // /cong-trinh/ đếm số trang theo bộ lọc không gian đang chọn (02/12).
    const kg = khoaDich === "cong-trinh" ? url.searchParams.get("khong-gian") : null;
    const r = await goiNoiBo(`/api/noi-bo/trang?khoa=${encodeURIComponent(khoaDich)}${kg ? `&khong-gian=${encodeURIComponent(kg)}` : ""}`);
    if (!r.ok) return 503;
    const xt = (await r.json()) as { loai: string; soTrang?: number };
    // Đích vừa đổi (thêm một bước) → 503 cho thử lại; đích không còn → 404 (không 301 tới trang chết) — Codex P3-24.
    if (xt.loai === "chuyen") return 503;
    if (xt.loai !== "song") return 404;
    if (xt.soTrang === undefined) return 200;
    const ds = url.searchParams.getAll("trang");
    const n = docSoTrang(ds.length === 1 ? ds[0] : ds);
    return n === null || n > xt.soTrang ? 404 : 200;
  } catch {
    return 503;
  }
}

/** Ghép query của URL nhận vào vào đích (đích không có query — SKV-13). */
function dichVoiQuery(den: string, url: URL) {
  const d = new URL(den, url);
  for (const [k, v] of url.searchParams) if (k !== "_rsc") d.searchParams.append(k, v);
  return d;
}

export async function proxy(request: NextRequest) {
  if (request.method !== "GET" && request.method !== "HEAD") return NextResponse.next();

  const url = request.nextUrl;
  // Sitemap cũ của Rank Math (/sitemap_index.xml, /post-sitemap.xml, /product-sitemap2.xml…) → sitemap mới, một bước (Fable 21/11).
  if (SITEMAP_CU.test(url.pathname)) return NextResponse.redirect(new URL("/sitemap.xml", url), 301);
  const khoa = khoaTra(url.pathname);
  if (khoa === null) return trangLoi(404);

  try {
    await banChup.damBao();
  } catch {
    return trangLoi(503);
  }

  const kq = banChup.phanGiai(khoa);
  if (kq.loai === "xoa-han") return trangLoi(410);
  if (kq.loai === "chuyen") {
    // Đích cuối kèm ?trang phải hợp lệ — không 301 tới một trang sẽ trả 404 (Codex P3-20).
    const kt = await kiemTrangDich(khoaTra(new URL(kq.den, url).pathname), url);
    if (kt !== 200) return trangLoi(kt);
    return NextResponse.redirect(dichVoiQuery(kq.den, url), 301);
  }

  // Danh mục WooCommerce cũ (26/11, đối chiếu Search Console): WordPress bỏ tiền tố danh mục, mọi /danh-muc-san-pham/…/<tên>/
  // về /<tên>/ (vd /danh-muc-san-pham/thiet-bi-hieu-ung-san-khau/may-phun-tuyet/ → /may-phun-tuyet/). Chuyển hướng lưu sẵn cho
  // đường dẫn cụ thể (bảng chuyen-huong) đã xử lý ở trên và được ưu tiên.
  const dmCu = DANH_MUC_CU.exec(url.pathname);
  if (dmCu) return NextResponse.redirect(dichVoiQuery(`/${dmCu[1].toLowerCase()}/`, url), 301);

  // Trang mẫu duyệt (họp 03/12): chỉ bản dev; bản build trang tự trả 404. Xóa cùng src/app/(site)/mau-duyet khi chốt mẫu.
  if (process.env.NODE_ENV !== "production" && khoa === "mau-duyet") return NextResponse.next({ request: { headers: boHeaderTrang(request) } });
  if (laTuyenCoDinhDaDung(khoa)) {
    // Danh sách cố định (/tin-tuc/, /cong-trinh/): ?trang sai dạng hoặc vượt số trang → 404 thật, kể cả trước khi 301.
    if (TUYEN_CO_DINH_PHAN_TRANG.includes(khoa)) {
      const kt = await kiemTrangDich(khoa, url);
      if (kt !== 200) return trangLoi(kt);
    }
    if (!laDangChuan(url.pathname)) return NextResponse.redirect(dichVoiQuery(duongDanChuan(khoa), url), 301);
    return NextResponse.next({ request: { headers: boHeaderTrang(request) } });
  }

  if (kq.loai === "song") {
    if (!laDangChuan(url.pathname)) {
      const kt = await kiemTrangDich(khoa, url);
      if (kt !== 200) return trangLoi(kt);
      return NextResponse.redirect(dichVoiQuery(duongDanChuan(khoa), url), 301);
    }
    // Xác thực lại ngay trước khi cho qua và lấy mã phiên bản bất biến cho trang (Codex lượt 4, mục 1).
    let xt: { loai: string; den?: string; trang?: unknown; soTrang?: number };
    try {
      const r = await goiNoiBo(`/api/noi-bo/trang?khoa=${encodeURIComponent(khoa)}`);
      if (!r.ok) throw new Error(`trang ${r.status}`);
      xt = (await r.json()) as typeof xt;
    } catch {
      return trangLoi(503);
    }
    if (xt.loai === "xoa-han") return trangLoi(410);
    if (xt.loai === "chuyen" && xt.den) {
      const kt = await kiemTrangDich(khoaTra(new URL(xt.den, url).pathname), url);
      if (kt !== 200) return trangLoi(kt);
      return NextResponse.redirect(dichVoiQuery(xt.den, url), 301);
    }
    if (xt.loai !== "song") return trangLoi(404);
    // Danh sách phân trang: ?trang sai dạng hoặc vượt số trang → 404 thật (Codex P3-14). Không phải danh sách → bỏ qua.
    if (xt.soTrang !== undefined) {
      const ds = url.searchParams.getAll("trang");
      const n = docSoTrang(ds.length ? (ds.length === 1 ? ds[0] : ds) : null);
      if (n === null || n > xt.soTrang) return trangLoi(404);
    }
    const h = boHeaderTrang(request);
    h.set(HEADER_TRANG, Buffer.from(JSON.stringify(xt.trang)).toString("base64url"));
    return NextResponse.next({ request: { headers: h } });
  }
  return trangLoi(404);
}

/** Bản sao header yêu cầu đã bỏ header xác thực trang — trình duyệt không thể tự gắn. */
function boHeaderTrang(request: NextRequest) {
  const h = new Headers(request.headers);
  h.delete(HEADER_TRANG);
  return h;
}

const SITEMAP_CU = /^\/(?:sitemap_index|[a-z0-9_-]+-sitemap\d*)\.xml$/i;
const DANH_MUC_CU = /^\/danh-muc-san-pham\/(?:[a-z0-9-]+\/)*([a-z0-9-]+)\/?$/i;

export const config = {
  // Bỏ qua tài nguyên nội bộ, trang quản trị, API, tệp gốc WordPress, ảnh mới, thư mục tĩnh trong public/ và tệp hệ thống của
  // Next (robots, sitemap, llms.txt, biểu tượng). Mọi đường dẫn có đuôi KHÁC đi qua bảng URL như trang thường: sống → cho qua,
  // có chuyển hướng → 301, không có → 404/410 thật. Trước 21/11 mọi tệp có đuôi bị bỏ qua nên /wp-login.php, /xmlrpc.php,
  // /sitemap_index.xml… trả 200 (Fable rà tổng thể 21/11).
  matcher: [
    "/((?!_next/|api(?:/|$)|admin(?:/|$)|wp-content/uploads/|media/|images/|trang-chu/|videos/|(?:robots\\.txt|sitemap\\.xml|llms\\.txt|favicon\\.ico|icon\\.png|apple-icon\\.png)$).*)",
  ],
};
