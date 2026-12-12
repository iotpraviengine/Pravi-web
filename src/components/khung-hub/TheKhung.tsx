import type { ReactNode } from "react";

import ANH from "./du-lieu/anh-the.json";
import t from "./the.module.css";

/**
 * Thẻ khung hub theo bản mẫu Mạnh duyệt 12/12 (mau-bkg-tham-khao, cách A + dải dưới ảnh, 9 quy tắc — xem the.module.css):
 * khung = vùng ảnh 16:9 (ảnh hiện trọn trên nền phẳng) + dải (nếu có) nằm ngay dưới ảnh; logo trần góc trên trái; dưới khung là
 * tên (và ngày với thẻ Tin). Thẻ Tin/bài không có dải (quy tắc 7).
 */
export { t as lopThe };

const DS_ANH = (ANH as { anh: Record<string, { dau?: string; nhom?: string }> }).anh;
/**
 * Khóa tra dấu nước = đường dẫn ảnh gốc đã chuẩn hóa, để một ảnh có cùng cách xử lý dù trang dùng bản gốc hay biến thể:
 * bỏ đuôi ".webp" sinh thêm sau .jpg/.png, bỏ hậu tố cỡ WordPress "-800x450" và hậu tố bản nhỏ "-600" (public/images).
 * (12/12: danh sách lượt 1 ghi theo biến thể trình duyệt tải, ví dụ san-khau-su-kien-600.webp, nên ô "Sự kiện" tra trượt.)
 */
export const khoaAnh = (url?: string | null) => {
  if (!url) return "";
  let p: string;
  try {
    p = decodeURI(new URL(url, "http://x").pathname);
  } catch {
    p = url;
  }
  return p
    .replace(/(\.(?:jpe?g|png|gif))\.webp$/i, "$1")
    .replace(/-\d{2,4}x\d{2,4}(?=\.\w+$)/, "")
    .replace(/-(?:300|400|600|800|1200)(?=\.\w+$)/, "");
};
const duongAnh = khoaAnh;
/** Quy tắc 8: chỉ ẩn logo gắn thêm khi ảnh đã được rà là có dấu "SKV Lighting & Effect". Ảnh chưa rà / chỉ có "SKV": giữ logo. */
export const coDauSkvLighting = (url?: string | null) => DS_ANH[duongAnh(url)]?.dau === "sle";
/** Riêng thẻ Giải pháp (Mạnh chốt 12/12): ảnh đã có logo/dấu SKV nhận diện rõ (nhóm sle hoặc skv) thì không gắn thêm logo.
 *  Ảnh không dấu gắn logo trần; ảnh chưa rõ (chua) hoặc chưa rà giữ logo, chờ duyệt. */
export const coNhanDienSkv = (url?: string | null) => ["sle", "skv"].includes(DS_ANH[duongAnh(url)]?.dau ?? "");

export function TheKhung({
  href,
  anh,
  anhUrl,
  dai,
  tieuDe,
  truocTieuDe,
  sauTieuDe,
  ghiChu,
  oNho = false,
  anLogoNeuCoNhanDien = false,
  them = "",
}: {
  href?: string | null;
  anh: ReactNode;
  /** Đường dẫn ảnh gốc (để tra dấu nước). */
  anhUrl?: string | null;
  dai?: ReactNode;
  tieuDe: string;
  truocTieuDe?: ReactNode;
  sauTieuDe?: ReactNode;
  /** Ghi chú duyệt dưới thẻ — chỉ hiện với ?ghichu. */
  ghiChu?: ReactNode;
  /** Ô nhỏ (Giải pháp 2 cột trên điện thoại). */
  oNho?: boolean;
  /** Thẻ Giải pháp: ẩn logo gắn thêm khi ảnh đã có logo/dấu SKV (coNhanDienSkv). */
  anLogoNeuCoNhanDien?: boolean;
  them?: string;
}) {
  const than = (
    <>
      <span className={t.khung}>
        <span className={t.oAnh}>{anh}</span>
        {coDauSkvLighting(anhUrl) || (anLogoNeuCoNhanDien && coNhanDienSkv(anhUrl)) ? null : (
          // eslint-disable-next-line @next/next/no-img-element -- logo SVG tĩnh
          <img className={t.logo} src="/images/brand/skv-logo-chinh-thuc.svg" alt="" width={40} height={25} />
        )}
        {dai}
      </span>
      <span className={t.chu}>
        {truocTieuDe}
        <h3>{tieuDe}</h3>
        {sauTieuDe}
      </span>
    </>
  );
  const lop = `${t.the}${oNho ? ` ${t.oNho}` : ""}${them ? ` ${them}` : ""}`;
  const the = href ? (
    <a className={lop} href={href}>
      {than}
    </a>
  ) : (
    <div className={lop}>{than}</div>
  );
  return ghiChu ? (
    <>
      {the}
      {ghiChu}
    </>
  ) : (
    the
  );
}

/**
 * Dải Dự án (quy tắc 5): "SKV Group · năm" → tên không gian → loại màn LED/thiết bị → địa điểm.
 * Giá trị chưa xác nhận: mặc định hiện trạng thái thiếu; `...DeXuat` chỉ hiện ở chế độ ghi chú duyệt.
 */
export function DaiDuAn({
  nam,
  namDeXuat,
  khongGian,
  loai,
  loaiDeXuat,
  diaDiem,
}: {
  nam?: string | null;
  namDeXuat?: string | null;
  khongGian: string;
  loai?: string | null;
  loaiDeXuat?: string | null;
  diaDiem?: string | null;
}) {
  return (
    <span className={t.dai}>
      <i className={t.kt}>
        SKV&nbsp;Group ·{" "}
        {nam ? (
          nam
        ) : (
          <>
            <span className={`${t.cxThieu} ${t.thieu}`}>chưa rõ năm</span>
            {namDeXuat ? <span className={t.cxDx}>{namDeXuat}</span> : null}
          </>
        )}
      </i>
      <span className={t.lon}>{khongGian}</span>
      {loai ? (
        <span className={t.ts}>{loai}</span>
      ) : (
        <span className={t.ts}>
          <span className={`${t.cxThieu} ${t.thieu}`}>Loại thiết bị: chưa xác nhận</span>
          {loaiDeXuat ? <span className={t.cxDx}>{loaiDeXuat}</span> : null}
        </span>
      )}
      {diaDiem ? <span className={t.dia}>{diaDiem}</span> : null}
    </span>
  );
}

/** Ghi chú duyệt dưới thẻ (chỉ hiện với ?ghichu). */
export function GhiChuThe({ children }: { children: ReactNode }) {
  return <p className={t.gc}>{children}</p>;
}

/** Ghi chú duyệt đầu danh sách dự án (chỉ hiện với ?ghichu). */
export function GhiChuDauDuAn() {
  return (
    <p className={t.gcDau}>
      Ghi chú duyệt · Năm trên thẻ là năm đăng bài (cột năm thực hiện trong CSDL đang trống), chưa phải năm thực hiện đã xác nhận.
      Dòng loại thiết bị có viền đứt là đề xuất từ bài viết. Khi tắt ghi chú (bỏ ?ghichu), thẻ ghi “chưa rõ năm” và “Loại thiết bị:
      chưa xác nhận”. Bảng duyệt: Thiết kế web SKV/mau-3-phong-cach/.scratch/mau-bkg-tham-khao/bang-duyet-du-lieu.html.
    </p>
  );
}
