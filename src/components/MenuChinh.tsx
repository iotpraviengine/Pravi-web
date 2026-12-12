import Link from "next/link";
import { Suspense } from "react";

import { TEN_HIEN_THI } from "@/lib/site";

import { BangSanPham, DsSanPhamDiDong, MucSanPham, type DuLieuSp } from "./BangSanPham";
import { MenuDong } from "./MenuDong";

/**
 * Đầu trang theo mẫu GUDRIX 2 (12/12, v2): đúng markup và class của `mau-3-phong-cach/g2-giai-phap.html`
 * (`header.dau > a.logo + nav + …`), CSS toàn cục ở src/app/(site)/g2/*.css. Khác mẫu duy nhất: KHÔNG có nút "Nhắn Zalo".
 * Mẫu đặt header trong khối đầu tiên của trang; ở đây header render một lần trong layout rồi `g2/trang-chung.css` đặt nó
 * đè lên khối mang `data-khoi-dau` (quy ước: .scratch/ap-gudrix-2/v2/QUY-UOC-KHOI-DAU.md).
 * Các phần mà g2-menu.js / g2-tim.js của mẫu tạo bằng JavaScript (nút Menu, lớp phủ, thanh nổi, ô tìm) thì ở đây có sẵn trong
 * HTML máy chủ, MenuDong (client) chỉ nối hành vi. Mọi mục là trang đang sống (đã kiểm HTTP 200 ngày 12/12).
 */
/* Mạnh 12/12 (chiều): Sản phẩm có lại bảng sổ xuống như menu cũ, bỏ "Thương hiệu" và "Liên hệ" khỏi hàng menu, đưa lại "Về SKV"
   (đứng cuối như menu cũ). Thương hiệu vẫn vào được qua cột logo trong bảng Sản phẩm; Liên hệ ở chân trang và nút nổi. */
export const MUC_DAU_TRANG: { nhan: string; href: string }[] = [
  { nhan: "Sản phẩm", href: "/san-pham/" },
  { nhan: "Giải pháp", href: "/giai-phap/" },
  { nhan: "Dự án", href: "/cong-trinh/" },
  { nhan: "Tin tức", href: "/tin-tuc/" },
  { nhan: "Về SKV", href: "/ve-skv-lighting/" },
];

/** Kính lúp của mẫu (g2-tim.js). */
const Kinh = () => (
  <svg viewBox="0 0 20 20" aria-hidden="true">
    <circle cx="8.5" cy="8.5" r="5.75" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <path d="M13 13l4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

function Logo() {
  return (
    // prefetch tắt: tải trước trang chủ kéo CSS/JS trang chủ vào lúc trang con đang dựng (Fable rà LCP 21/11).
    <Link className="logo" href="/" prefetch={false}>
      {/* eslint-disable-next-line @next/next/no-img-element -- logo tĩnh trong public/ */}
      <img src="/images/brand/skv-logo-chinh-thuc.svg" alt="" width={46} height={29} decoding="async" />
      {TEN_HIEN_THI}
    </Link>
  );
}

/** `aria-current="page"` do MenuDong đặt theo địa chỉ trang đang xem (data-muc đánh dấu liên kết cần xét). */
function CacMuc({ lan = false, sp, idSp }: { lan?: boolean; sp?: DuLieuSp; idSp: string }) {
  return (
    <>
      {MUC_DAU_TRANG.map((m) =>
        m.href === "/san-pham/" && sp ? (
          <MucSanPham key={m.href} id={idSp} lan={lan}>
            {lan ? <DsSanPhamDiDong id={`${idSp}-dd`} du={sp} /> : null}
          </MucSanPham>
        ) : (
        <a key={m.href} href={m.href} data-muc="">
          {/* g2-hieu-ung.js của mẫu bọc chữ menu ở đầu trang (không phải thanh nổi) để chữ lăn khi rê chuột. */}
          {lan ? (
            <span className="lan">
              <i>{m.nhan}</i>
              <i aria-hidden="true">{m.nhan}</i>
            </span>
          ) : (
            m.nhan
          )}
        </a>
        ),
      )}
    </>
  );
}

/** Nút tìm: là liên kết tới /tim-kiem/ khi không có JavaScript; có JavaScript thì mở ô tìm (MenuDong). */
function NutTim() {
  return (
    <Link className="nut-tim" href="/tim-kiem/" prefetch={false} aria-label="Tìm kiếm" aria-controls="o-tim" data-nut-tim="">
      <Kinh />
    </Link>
  );
}

/**
 * Đầu trang dùng chung. Thứ tự phần tử như mẫu sau khi g2-menu.js / g2-tim.js chạy: logo · nút Menu (chỉ điện thoại) ·
 * nav năm mục · nút tìm. Mẫu có thêm nút "Nhắn Zalo" ở cuối: đã bỏ theo Mạnh.
 */
export function DauTrang({ sp }: { sp?: DuLieuSp }) {
  return (
    <header className="dau" data-dau="">
      <Logo />
      <button type="button" className="nut-menu" aria-expanded="false" aria-controls="menu-chinh" data-nut-menu="">
        <i aria-hidden="true" />
        Menu
      </button>
      <nav id="menu-chinh" aria-label="Chính">
        <CacMuc lan sp={sp} idSp="bang-sp" />
      </nav>
      {sp ? <BangSanPham id="bang-sp" du={sp} /> : null}
      <NutTim />
      {/* Không có JavaScript: điện thoại vẫn thấy năm mục (nút Menu không chạy được nên mở sẵn dưới thanh). */}
      <noscript>
        <style>{`@media (max-width:900px){.dau .nut-menu{display:none}.dau nav{display:flex!important;position:absolute;top:calc(100% + 6px);left:0;right:0;flex-direction:column;gap:2px;margin:0;padding:8px;border-radius:18px;background:#fff;box-shadow:0 12px 40px rgba(0,0,0,.18)}.dau nav a{padding:15px 16px;font-size:18px}}`}</style>
      </noscript>
    </header>
  );
}

/**
 * Lớp nổi (như g2-menu.js / g2-tim.js tạo ra): thanh đầu trang nổi `.dau-noi` (máy tính, hiện sau khi cuộn qua khối đầu), lớp phủ
 * mờ `.lop-phu` của menu điện thoại, và MenuDong (client) nối hành vi + ô tìm `.o-tim`.
 */
export function LopNoi({ zaloUrl, sp }: { zaloUrl: string; sp?: DuLieuSp }) {
  return (
    <>
      <div className="dau-noi" data-noi="" aria-hidden="true" inert>
        <Logo />
        <nav>
          <CacMuc sp={sp} idSp="bang-sp-noi" />
        </nav>
        {sp ? <BangSanPham id="bang-sp-noi" du={sp} /> : null}
        <NutTim />
      </div>
      <div className="lop-phu" data-lop-phu="" hidden />
      <Suspense fallback={null}>
        <MenuDong zaloUrl={zaloUrl} />
      </Suspense>
    </>
  );
}
