import type { ReactNode } from "react";

import { NenHub } from "./NenHub";
import k from "./khung-hub.module.css";

/**
 * Khung hub dùng chung cho Giải pháp, Dự án, Tin tức. 12/12: theo bản mẫu Mạnh duyệt (Thiết kế web SKV/mau-3-phong-cach/
 * .scratch/mau-bkg-tham-khao/mau.html — nền "A · Mạch kẻ", thẻ cách A dải dưới ảnh). Nền be liền, các phần xếp một cột.
 * Con trực tiếp mang `data-hub` là một hàng khối (NenHub đo các hàng này); con khác (đường dẫn ẩn, JSON-LD, script) không tính.
 * Cụm Sản phẩm không dùng module này.
 */
export const lopHub = k.hub;
export const lopHubBanner = k.hubBanner;
export { k as kh };

export function KhungHub({ children }: { children: ReactNode }) {
  return (
    <main className={k.vung} data-trang-hub="">
      {/* Chế độ ghi chú duyệt dữ liệu (?ghichu): hiện giá trị đề xuất có viền đứt + ghi chú nguồn; mặc định tắt. */}
      <script dangerouslySetInnerHTML={{ __html: "if(/[?&]ghichu(=|&|$)/.test(location.search))document.body.classList.add(\"ghichu\")" }} />
      <NenHub />
      <div className={k.trong} data-khung-hub="">
        {children}
      </div>
      {/* Hàng nút chọn cuộn ngang: nút đang chọn nằm ngoài vùng nhìn thì cuộn ngang tới nó (không cuộn cả trang). */}
      <script
        dangerouslySetInnerHTML={{
          __html:
            'document.querySelectorAll("[data-khung-hub] ul[data-chon]").forEach(function(u){var a=u.querySelector("[aria-current=page]");if(a&&u.scrollWidth>u.clientWidth){var l=a.parentElement.offsetLeft-u.offsetLeft;if(l+a.offsetWidth>u.clientWidth-40)u.scrollLeft=l-24}})',
        }}
      />
    </main>
  );
}

/**
 * Phần nằm thẳng trên nền be (lưới thẻ): tiêu đề + câu phụ + liên kết bên phải, rồi nội dung; không có khối trắng bao (ảnh
 * tham chiếu 12/12 — mỗi thẻ là khung trắng riêng). Phần đọc dài vẫn dùng khối trắng (lopHub).
 */
export function KhoiTran({
  id,
  tieuDe,
  idTieuDe,
  moTa,
  phai,
  children,
  nhan,
}: {
  id?: string;
  tieuDe?: string;
  idTieuDe?: string;
  moTa?: ReactNode;
  phai?: ReactNode;
  children: ReactNode;
  nhan?: string;
}) {
  return (
    <section className={k.khoiTran} data-hub="" id={id} aria-labelledby={tieuDe ? idTieuDe : undefined} aria-label={tieuDe ? undefined : nhan} style={id ? { scrollMarginTop: "calc(var(--dau-cao, 64px) + 24px)" } : undefined}>
      {tieuDe || phai ? (
        <div className={k.dauKhoi}>
          {tieuDe ? (
            <div>
              <h2 id={idTieuDe}>{tieuDe}</h2>
              {moTa ? <p className={k.mt}>{moTa}</p> : null}
            </div>
          ) : null}
          {phai}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/** Banner ảnh có sẵn của trang, đặt làm khối đầu trong khung (giữ nguyên component banner). */
export function KhoiBanner({ children }: { children: ReactNode }) {
  return (
    <div className={k.hubBanner} data-hub="">
      {children}
    </div>
  );
}

/**
 * Bọc một phần có sẵn thành một khối của khung (chỉ khi `bat`); tắt thì trả nguyên phần đó — dùng cho component dùng chung
 * với trang khác (ví dụ TrangNhomSanPham: chỉ trang không gian giải pháp bật khung, danh mục sản phẩm giữ nguyên).
 */
export function KhoiBoc({ bat, children, id }: { bat: boolean; children: ReactNode; id?: string }) {
  return bat ? (
    <div className={k.hub} data-hub="" id={id}>
      {children}
    </div>
  ) : (
    <>{children}</>
  );
}

/** Hàng chia 2/3–1/3 (≤1100 px xếp chồng, vẫn tính là một hàng cho lớp nền). */
export function HangChia({ children }: { children: ReactNode }) {
  return (
    <div className={k.hang21} data-hub="" data-hang="">
      {children}
    </div>
  );
}

/** Khối giới thiệu: H1 + một câu; `truoc` đặt phía trên H1 (ví dụ đường dẫn của trang chuyên mục). */
export function KhoiGioiThieu({ tieuDe, moTa, truoc, rieng = false }: { tieuDe: string; moTa?: ReactNode; truoc?: ReactNode; rieng?: boolean }) {
  return (
    <section className={`${k.hub} ${k.gt}`} aria-labelledby="tieu-de-trang" {...(rieng ? { "data-hub": "" } : {})}>
      {truoc}
      <h1 id="tieu-de-trang">{tieuDe}</h1>
      {moTa ? <p className={k.mt}>{moTa}</p> : null}
    </section>
  );
}
