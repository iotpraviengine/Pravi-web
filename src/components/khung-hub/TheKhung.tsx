import { Fragment, type CSSProperties, type ReactNode } from "react";

import { anhDapUng } from "@/lib/anhWp";

import ANH from "./du-lieu/anh-the.json";

/**
 * Thẻ của mẫu GUDRIX 2 (khung-the-mau.html + g2-khuon.js, 12/12): `<a class="the …"><div class="khung"><img>…</div><div class="chu">…</div></a>`.
 * Logo `.khuon-logo` và dải `.khuon-dai` do g2-khuon.js của mẫu gắn lên ảnh lúc chạy; ở đây dựng sẵn đúng DOM đó ở máy chủ
 * (CSS g2-khuon.css đặt vị trí, không cần JS): thẻ Giải pháp: logo + dải "SKV Group · Giải pháp" + câu; thẻ Dự án: logo + dải
 * năm / không gian / loại màn / địa điểm; thẻ Tin: chỉ logo, nền mờ bằng chính ảnh.
 */

const DS_ANH = (ANH as { anh: Record<string, { dau?: string; nhom?: string }> }).anh;
/**
 * Khóa tra dấu nước = đường dẫn ảnh gốc đã chuẩn hóa, để một ảnh có cùng cách xử lý dù trang dùng bản gốc hay biến thể:
 * bỏ đuôi ".webp" sinh thêm sau .jpg/.png, bỏ hậu tố cỡ WordPress "-800x450" và hậu tố bản nhỏ "-600" (public/images).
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
/** Quy tắc 8: chỉ ẩn logo gắn thêm khi ảnh đã được rà là có dấu "SKV Lighting & Effect". Ảnh chưa rà / chỉ có "SKV": giữ logo. */
export const coDauSkvLighting = (url?: string | null) => DS_ANH[khoaAnh(url)]?.dau === "sle";
/** Ảnh đã có logo/dấu SKV nhận diện rõ (nhóm sle hoặc skv). */
export const coNhanDienSkv = (url?: string | null) => ["sle", "skv"].includes(DS_ANH[khoaAnh(url)]?.dau ?? "");

const LOGO = "/images/brand/skv-logo-chinh-thuc.svg";

/** Logo trần góc trên trái ảnh (g2-khuon.js `LOGO`). Ảnh đã có dấu "SKV Lighting & Effect" thì không gắn thêm. */
function Logo({ anhUrl, luon = false }: { anhUrl?: string | null; luon?: boolean }) {
  if (!luon && coDauSkvLighting(anhUrl)) return null;
  return (
    <span className="khuon-logo" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- logo SVG tĩnh */}
      <img src={LOGO} alt="" />
    </span>
  );
}

/** Xuống dòng theo cụm: "TIỆC CƯỚI, / NHÀ HÀNG" chứ không "TIỆC CƯỚI, NHÀ / HÀNG" (hàm `cum` của g2-khuon.js). */
function Cum({ t }: { t: string }) {
  if (!t.includes(",")) return <>{t}</>;
  const ds = t.split(/,\s*/);
  return (
    <>
      {ds.map((x, i) => (
        <Fragment key={x + i}>
          {i > 0 ? ", " : null}
          <span className="cum">{x}</span>
        </Fragment>
      ))}
    </>
  );
}

const kieu = (i: number) => ({ "--i": i % 3 }) as CSSProperties;

/** Ảnh thẻ: `<img>` có srcset từ các cỡ WordPress đã sinh sẵn, width/height thật. */
export async function AnhThe({ src, alt = "", sizes = "(min-width: 1100px) 380px, (min-width: 641px) 45vw, 100vw", som = false }: { src: string; alt?: string; sizes?: string; som?: boolean }) {
  const a = await anhDapUng(src);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- ảnh WordPress phục vụ tĩnh qua Caddy, không qua next/image
    <img src={a.src} srcSet={a.srcSet} sizes={a.srcSet ? sizes : undefined} width={a.width} height={a.height} alt={alt} decoding="async" {...(som ? {} : { loading: "lazy" as const })} />
  );
}

/**
 * Thẻ Giải pháp (mẫu g2-giai-phap): ảnh 4:3 + logo trên MỌI thẻ + dải "SKV Group · Giải pháp" và câu ngắn; dưới ảnh: câu + tên không gian.
 * `anh` là phần tử ảnh đã dựng (AnhThe hoặc img).
 */
export function TheGiaiPhap({ href, anh, ten, cau, i }: { href: string; anh: ReactNode; ten: string; cau?: string; i: number }) {
  return (
    <a className="the the-43 co-dai-gp" data-hien="" style={kieu(i)} href={href}>
      <div className="khung">
        {anh}
        <Logo luon />
        <div className="khuon-dai" aria-hidden="true">
          <i className="kt">SKV Group · Giải pháp</i>
          <span className="lon">
            <span className="lon-chu">
              <Cum t={ten} />
            </span>
          </span>
          {cau ? <span className="ts">{cau}</span> : null}
        </div>
      </div>
      <div className="chu">
        {cau ? <p className="phu">{cau}</p> : null}
        <h3>{ten}</h3>
      </div>
    </a>
  );
}

/** Địa điểm trên dải (g2-khuon.js): từ phần sau " tại " của tên — "Ecopark · Hưng Yên"; không có thì dùng địa điểm của công trình. */
function diaTrenDai(ten: string, diaDiem?: string | null) {
  const noi = (ten.split(/ tại /i)[1] || diaDiem || "").trim();
  const phan = noi.split(",").map((x) => x.trim()).filter(Boolean);
  const chon = (phan[0] || "").replace(/^(khu đô thị|nhà hàng)\s+/i, "").replace(/\s+huyện\s+/i, " ");
  return phan.length > 1 ? chon + " · " + phan[phan.length - 1] : chon;
}

/**
 * Thẻ Dự án (mẫu g2-du-an): logo + dải trắng "SKV Group · năm" / không gian / loại màn / địa điểm; dưới ảnh: tên (nhãn không gian · năm
 * chỉ hiện trên điện thoại). Dữ liệu chờ duyệt: năm, loại chưa xác nhận thì bỏ khỏi thẻ (Mạnh 12/12); đề xuất chỉ hiện với ?ghichu.
 */
export function TheDuAn({
  href,
  anh,
  anhUrl,
  ten,
  kg,
  kgTen,
  nam,
  namDeXuat,
  loai,
  loaiDeXuat,
  diaDiem,
  ghiChu,
  i,
}: {
  href?: string | null;
  anh: ReactNode;
  anhUrl?: string | null;
  ten: string;
  kg?: string | null;
  kgTen: string;
  nam?: string | null;
  namDeXuat?: string | null;
  loai?: string | null;
  loaiDeXuat?: string | null;
  diaDiem?: string | null;
  ghiChu?: ReactNode;
  i: number;
}) {
  const dia = diaTrenDai(ten, diaDiem);
  // Mạnh 12/12: dữ liệu chưa xác nhận thì BỎ khỏi thẻ (không ghi "chưa rõ năm", "Loại thiết bị: chưa xác nhận").
  // Đề xuất vẫn chỉ hiện ở chế độ duyệt ?ghichu (lớp cx-dx).
  const namNhan = nam ? nam : namDeXuat ? <span className="cx-dx">{namDeXuat}</span> : null;
  const coNam = Boolean(nam || namDeXuat);
  const than = (
    <>
      <div className="khung">
        {anh}
        <Logo anhUrl={anhUrl} />
        <div className="khuon-dai" aria-hidden="true">
          <i className="kt">
            SKV Group
            {nam ? <> · {nam}</> : namDeXuat ? <span className="cx-dx"> · {namDeXuat}</span> : null}
          </i>
          <span className="lon">
            <span className="lon-chu">
              <Cum t={kgTen} />
            </span>
          </span>
          {loai ? (
            <span className="ts">{loai}</span>
          ) : loaiDeXuat ? (
            <span className="ts">
              <span className="cx-dx">{loaiDeXuat}</span>
            </span>
          ) : null}
          {dia ? <span className="dia">{dia}</span> : null}
        </div>
      </div>
      <div className="chu">
        <p className="nhan-da chi-dt">
          <span className="kg-dt">
            {kgTen}
            {coNam ? <>&nbsp;·&nbsp;</> : null}
          </span>
          {namNhan}
        </p>
        <h3>{ten}</h3>
        {ghiChu}
      </div>
    </>
  );
  return href ? (
    <a className="the" data-kg={kg ?? undefined} data-hien="" style={kieu(i)} href={href}>
      {than}
    </a>
  ) : (
    <div className="the" data-kg={kg ?? undefined} data-hien="" style={kieu(i)}>
      {than}
    </div>
  );
}

/**
 * Thẻ Tin (mẫu g2-tin-tuc): ảnh giữa nền xám, logo, KHÔNG dải; nền mờ bằng chính ảnh (g2-khuon.js lần 22). Dưới ảnh: ngày + tiêu đề.
 */
export async function TheTin({
  href,
  anhUrl,
  alt = "",
  ngay,
  ngayIso,
  tieuDe,
  cd,
  i,
  som = false,
  sizes,
}: {
  href: string;
  anhUrl?: string | null;
  alt?: string;
  ngay?: string | null;
  ngayIso?: string | null;
  tieuDe: string;
  cd?: string;
  i: number;
  som?: boolean;
  sizes?: string;
}) {
  const a = anhUrl ? await anhDapUng(anhUrl) : null;
  return (
    <a className="the the-tin" data-cd={cd} data-hien="" style={kieu(i)} href={href}>
      <div className={`khung${a ? " co-nen-mo" : ""}`}>
        {a ? (
          <>
            <div className="anh-mo" aria-hidden="true" style={{ backgroundImage: `url("${a.src}")` }} />
            {/* eslint-disable-next-line @next/next/no-img-element -- ảnh WordPress phục vụ tĩnh qua Caddy, không qua next/image */}
            <img
              src={a.src}
              srcSet={a.srcSet}
              sizes={a.srcSet ? (sizes ?? "(min-width: 1100px) 380px, (min-width: 641px) 45vw, 100vw") : undefined}
              width={a.width}
              height={a.height}
              alt={alt}
              decoding="async"
              style={{ zIndex: 1 }}
              {...(som ? {} : { loading: "lazy" as const })}
            />
          </>
        ) : null}
        <Logo anhUrl={anhUrl} />
      </div>
      <div className="chu">
        {ngay ? <p className="phu">{ngayIso ? <time dateTime={ngayIso}>{ngay}</time> : ngay}</p> : null}
        <h3>{tieuDe}</h3>
      </div>
    </a>
  );
}

/** Ghi chú duyệt đầu danh sách dự án (chỉ hiện với ?ghichu). */
export function GhiChuDauDuAn() {
  return (
    <p className="gc-dau">
      Ghi chú duyệt · Năm trên thẻ là năm đăng bài (cột năm thực hiện trong CSDL đang trống), chưa phải năm thực hiện đã xác nhận.
      Dòng loại thiết bị có viền đứt là đề xuất từ bài viết. Khi tắt ghi chú (bỏ ?ghichu), năm và loại chưa xác nhận không hiện trên thẻ. Bảng duyệt: Thiết kế web SKV/mau-3-phong-cach/.scratch/mau-bkg-tham-khao/bang-duyet-du-lieu.html.
    </p>
  );
}

/** Ghi chú duyệt dưới thẻ (chỉ hiện với ?ghichu). */
export function GhiChuThe({ children }: { children: ReactNode }) {
  return <p className="gc-the">{children}</p>;
}
