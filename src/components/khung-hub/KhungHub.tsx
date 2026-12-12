import { Fragment, type CSSProperties, type ReactNode } from "react";

import { dayTrang } from "@/lib/phanTrang";

import "@/app/(site)/g2/trang-hub.css";

import { HienDanG2 } from "@/components/mau-trang/HienDanG2";

import { HieuUngKhung } from "./HieuUngKhung";

/**
 * Khung các trang Giải pháp, Dự án, Tin tức, Liên hệ theo bản mẫu GUDRIX 2 (12/12, Mạnh: "giống hệt 8093").
 * Mẫu: `body.co-le > main > section.khoi…` — nên đây là một `<main data-co-le>` có CÁC KHỐI LÀ CON TRỰC TIẾP (main là lưới, khe 10px
 * của layout chung). `trang` đặt tên cho CSS riêng của trang (g2/trang-hub.css, chép từ thẻ <style> của file mẫu).
 * Cụm Sản phẩm không dùng khung này.
 */
export type TenTrangHub = "kg" | "ct" | "tin" | "bai" | "lh";

export function KhungHub({ children, trang }: { children: ReactNode; trang?: TenTrangHub }) {
  return (
    <main data-co-le="" data-trang={trang}>
      {/* Chế độ ghi chú duyệt dữ liệu (?ghichu): hiện giá trị đề xuất có viền đứt + ghi chú nguồn; mặc định tắt. */}
      <script dangerouslySetInnerHTML={{ __html: 'if(/[?&]ghichu(=|&|$)/.test(location.search))document.body.classList.add("ghichu")' }} />
      {children}
      {/* Ảnh luôn hiện đủ, không cắt (g2-du-anh.js của mẫu): ảnh lệch tỉ lệ khung được lấp bằng chính ảnh làm mờ. */}
      <HieuUngKhung />
      {/* Hiện dần khi cuộn ([data-hien], chung.js của mẫu). */}
      <HienDanG2 />
    </main>
  );
}

/** Mũi tên của mẫu (`svg.mui`): nút viền, dải liên kết. */
export function Mui() {
  return (
    <svg className="mui" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

/** Nút cam của mẫu (`a.nut-zalo` + chấm Zalo xanh). Web thật: mở hộp liên hệ của nút nổi (#hop-zalo), không rời trang. */
export function NutZalo({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <button type="button" className={`nut-zalo ${className}`.trim()} popoverTarget="hop-zalo">
      <span className="cham-zalo" aria-hidden="true">
        Zalo
      </span>
      {children}
    </button>
  );
}

/**
 * Khối kêu gọi cuối trang của mẫu (`section.khoi.trang.lh-gon`): nhãn, tiêu đề, câu dẫn bên trái; danh sách 3 ý + nút Zalo bên phải.
 * Chữ lấy đúng chữ mẫu của từng trang (truyền vào).
 */
export function LienHeGon({ tieuDe, dan, ds, nut }: { tieuDe: string; dan: string; ds: [string, string, string]; nut: string }) {
  return (
    <section className="khoi trang lh-gon" aria-labelledby="lh">
      <div data-hien="">
        <p className="nhan">Nhắn Zalo cho SKV</p>
        <h2 id="lh">{tieuDe}</h2>
        <p className="dan">{dan}</p>
      </div>
      <div data-hien="" style={{ "--i": 1 } as CSSProperties}>
        <ol className="gui-gon">
          {ds.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ol>
        <NutZalo>{nut}</NutZalo>
      </div>
    </section>
  );
}

/** Đường dẫn của mẫu: `nav.duong` (Trang chủ / … / trang hiện tại), các con nằm thẳng trong nav. */
export function DuongDan({ muc }: { muc: { ten: string; href?: string }[] }) {
  return (
    <nav className="duong" aria-label="Đường dẫn">
      {muc.map((m, i) => (
        <Fragment key={m.ten + i}>
          {i > 0 ? <span aria-hidden="true">/</span> : null}
          {m.href && i < muc.length - 1 ? <a href={m.href}>{m.ten}</a> : <span aria-current="page">{m.ten}</span>}
        </Fragment>
      ))}
    </nav>
  );
}

/**
 * Khối đầu trang sáng của mẫu (`section.khoi.trang.dau-sang`): đường dẫn + H1 bên trái, câu dẫn bên phải.
 * Mang `data-khoi-dau` (quy ước lop-chung: header của layout đặt đè lên khối đầu tiên).
 */
export function KhoiDau({ muc, tieuDe, dan }: { muc: { ten: string; href?: string }[]; tieuDe: string; dan?: ReactNode }) {
  return (
    <section data-khoi-dau="" className="khoi trang dau-sang" aria-labelledby="t">
      <div className="day">
        <div>
          <DuongDan muc={muc} />
          <h1 id="t">{tieuDe}</h1>
        </div>
        {dan ? <p className="dan">{dan}</p> : null}
      </div>
    </section>
  );
}

/**
 * Khối đầu trang mang banner đã thiết kế trên moi (BannerTrang / BannerThuongHieu, chốt 05/12). Mạnh 12/12: khi đưa bản GUDRIX 2
 * lên moi phải GIỮ banner của moi, nên 4 trang Sản phẩm, Giải pháp, Dự án, Tin tức dùng khối này thay KhoiDau chữ lớn.
 * Mang `data-khoi-dau` để header của layout nằm trên banner như các trang G2 khác. `h1An`: H1 ẩn cho banner không có H1 (Tin tức).
 */
export function KhoiBanner({ children, h1An }: { children: ReactNode; h1An?: string }) {
  return (
    <section data-khoi-dau="" className="khoi trang khoi-banner">
      {h1An ? <h1 className="sr-only">{h1An}</h1> : null}
      {children}
    </section>
  );
}

/** Giữ để trang nhóm sản phẩm cũ còn biên dịch: nay chỉ trả nguyên phần bên trong (khối do từng trang tự dựng theo mẫu). */
export function KhoiBoc({ children }: { bat?: boolean; children: ReactNode; id?: string }) {
  return <>{children}</>;
}

/**
 * Phân trang của mẫu (`nav.trang-so`): ô tròn, trang hiện tại nền đen; web thật là liên kết thường (?trang=N), chạy cả khi tắt JavaScript.
 * `lienKet(k)` trả địa chỉ trang k.
 */
export function PhanTrangG2({ trang, soTrang, lienKet }: { trang: number; soTrang: number; lienKet: (k: number) => string }) {
  if (soTrang <= 1) return null;
  const day = dayTrang(trang, soTrang);
  return (
    <nav className="trang-so" aria-label="Trang">
      {trang > 1 ? (
        <a href={lienKet(trang - 1)} rel="prev" aria-label="Trang trước">
          ←
        </a>
      ) : null}
      {day.map((k, i) =>
        k === null ? (
          <span key={"c" + i} className="dau-cham" aria-hidden="true">
            …
          </span>
        ) : k === trang ? (
          <span key={k} aria-current="page">
            {k}
          </span>
        ) : (
          <a key={k} href={lienKet(k)} aria-label={"Trang " + k}>
            {k}
          </a>
        ),
      )}
      {trang < soTrang ? (
        <a href={lienKet(trang + 1)} rel="next" aria-label="Trang sau">
          →
        </a>
      ) : null}
    </nav>
  );
}

/**
 * Khối đầu trang tự dựng nội dung (trang chi tiết dự án: đường dẫn + H1 + dải thông tin + ảnh bìa nằm trong cùng một khối trắng).
 * `loai`/`sp`: hộp liên hệ nút nổi đọc để điền sẵn "Model quan tâm" (HopLienHe).
 */
export function KhoiDauMo({ children, loai, sp, lop = "khoi trang" }: { children: ReactNode; loai?: string; sp?: string; lop?: string }) {
  return (
    <section data-khoi-dau="" className={lop} aria-labelledby="t" data-tu-van-loai={loai} data-tu-van-sp={sp}>
      {children}
    </section>
  );
}
