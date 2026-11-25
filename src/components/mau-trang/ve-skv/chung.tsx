import Link from "next/link";
import type React from "react";

import { AnhWp } from "@/components/AnhWp";
import { HANG_MUC_THUONG_HIEU, thuTuHang } from "@/lib/hangChinhThuc";
import { docLienHe } from "@/lib/lienHe";
import { logoHang } from "@/lib/logoHang";
import { GHI_CHU_NHAN_SU, NHAN_SU, VAN_HOA } from "@/lib/noi-dung-ve-skv";

import { layPayload } from "../chung";
import { duongDanTrangHang } from "../KhoiLienQuan";
import v from "./ve-skv.module.css";

/**
 * Phần dùng chung của các trang mục "Về SKV" và "Tài nguyên" (thiết kế lại 23/11): một hệ chữ và khoảng cách cho mọi
 * trang — mở đầu (vị trí trang, H1, đoạn dẫn, ảnh thật), khối có tiêu đề, dải thương hiệu, lưới nhân sự, lời mời cuối trang.
 */

export type Anh = { src: string; w: number; h: number; alt: string };
export type ViTriTrang = { nhan: string; href?: string };

/** Ảnh tĩnh (public/) hoặc ảnh WordPress (/wp-content/uploads/ — có srcset từ các cỡ WordPress đã sinh). */
export function AnhThat({
  a,
  sizes,
  uuTien = false,
  className,
}: {
  a: Anh;
  sizes: string;
  uuTien?: boolean;
  className?: string;
}) {
  if (a.src.startsWith("/wp-content/uploads/"))
    return (
      <AnhWp
        src={a.src}
        alt={a.alt}
        sizes={sizes}
        uuTien={uuTien}
        className={className}
      />
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element -- ảnh tĩnh trong public/
    <img
      src={a.src}
      width={a.w}
      height={a.h}
      alt={a.alt}
      className={className}
      loading={uuTien ? "eager" : "lazy"}
      fetchPriority={uuTien ? "high" : undefined}
      decoding="async"
    />
  );
}

export function ViTri({ ds }: { ds: ViTriTrang[] }) {
  return (
    <nav aria-label="Vị trí trang">
      <ol className="breadcrumb">
        <li>
          <Link href="/" prefetch={false}>
            Trang chủ
          </Link>
        </li>
        {ds.map((x) =>
          x.href ? (
            <li key={x.href}>
              <a href={x.href}>{x.nhan}</a>
            </li>
          ) : (
            <li key={x.nhan} aria-current="page">
              {x.nhan}
            </li>
          ),
        )}
      </ol>
    </nav>
  );
}

/** Mở đầu trang: vị trí trang, rồi chữ bên trái và ảnh thật lớn (hoặc nội dung `ben`) bên phải. */
export function MoDau({
  viTri,
  tieuDe,
  dan,
  anh,
  chuThich,
  ben,
  vuong = false,
  children,
}: {
  viTri: ViTriTrang[];
  tieuDe: string;
  dan: string;
  anh?: Anh;
  chuThich?: string;
  /** Cột phải khi không dùng ảnh (ví dụ các mục con của trang). */
  ben?: React.ReactNode;
  /** Ảnh vuông nhỏ hơn (ô danh mục tải về) thay vì ảnh ngang lớn. */
  vuong?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <header className={v.mo}>
      <ViTri ds={viTri} />
      <div
        className={`${v.moLuoi} ${anh || ben ? v.moCoAnh : ""} ${vuong ? v.moVuong : ""}`}
      >
        <div className={v.moChu}>
          <h1 className={v.h1}>{tieuDe}</h1>
          <p className={v.dan}>{dan}</p>
          {children ? <div className={v.hanhDong}>{children}</div> : null}
        </div>
        {anh ? (
          <figure className={v.moAnh}>
            <AnhThat a={anh} sizes="(min-width: 1000px) 780px, 100vw" uuTien />
            {chuThich ? <figcaption>{chuThich}</figcaption> : null}
          </figure>
        ) : ben ? (
          <div className={v.moBen}>{ben}</div>
        ) : null}
      </div>
    </header>
  );
}

/** Khối có tiêu đề H2. `bo`: "hai" = tiêu đề cột trái, nội dung cột phải; mặc định tiêu đề trên nội dung. */
export function Khoi({
  id,
  tieuDe,
  dan,
  bo,
  nen,
  children,
  className,
}: {
  id: string;
  tieuDe: string;
  dan?: React.ReactNode;
  bo?: "hai";
  nen?: "nhat" | "toi";
  children: React.ReactNode;
  className?: string;
}) {
  const lop = [
    v.khoi,
    bo === "hai" ? v.khoiHai : "",
    nen === "nhat" ? v.daiNhat : "",
    nen === "toi" ? `${v.daiToi} theme-dark` : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <section className={lop} aria-labelledby={id}>
      <div className={v.dauKhoi}>
        <h2 id={id} className={v.h2}>
          {tieuDe}
        </h2>
        {dan ? <div className={v.danKhoi}>{dan}</div> : null}
      </div>
      <div className={v.thanKhoi}>{children}</div>
    </section>
  );
}

/** Mũi tên dùng chung (nét, cùng độ dày với icon menu). */
export const MuiTen = () => (
  <svg className={v.muiTen} viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 8h9.5M8.5 4 12.5 8l-4 4" />
  </svg>
);

/** Các dòng dẫn vào trang con: ảnh thật, tên, một dòng mô tả. */
export function DongDan({
  ds,
}: {
  ds: { href: string; ten: string; van: string; anh: Anh; viTriAnh?: string }[];
}) {
  return (
    <ul className={v.dongDan}>
      {ds.map((d) => (
        <li key={d.href}>
          <a href={d.href} className={v.dong}>
            <span
              className={v.dongAnh}
              style={
                d.viTriAnh
                  ? ({ "--vi-tri": d.viTriAnh } as React.CSSProperties)
                  : undefined
              }
            >
              <AnhThat
                a={{ ...d.anh, alt: "" }}
                sizes="(min-width: 1000px) 320px, 40vw"
              />
            </span>
            <span className={v.dongChu}>
              <span className={v.dongTen}>{d.ten}</span>
              <span className={v.dongVan}>{d.van}</span>
            </span>
            <MuiTen />
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Dải các hãng SKV cung cấp (11 hãng của mục Thương hiệu), logo bản sáng trên nền tối, dẫn tới trang hãng nếu có. */
export async function DaiThuongHieu({
  id = "thuong-hieu-cung-cap",
  tieuDe = "Thương hiệu SKV cung cấp",
}: {
  id?: string;
  tieuDe?: string;
}) {
  const payload = await layPayload();
  const [hR, dd] = await Promise.all([
    payload.find({
      collection: "thuong-hieu",
      where: { slug: { in: [...HANG_MUC_THUONG_HIEU, "boe"] } },
      limit: 0,
      pagination: false,
      depth: 1,
      overrideAccess: false,
      select: { ten: true, slug: true, logoNenToi: true },
    }),
    duongDanTrangHang(payload),
  ]);
  const ds = (
    hR.docs as unknown as {
      id: number;
      ten: string;
      slug: string;
      logoNenToi?: unknown;
    }[]
  )
    .filter((h) => thuTuHang(h.slug) >= 0)
    .sort((a, b) => thuTuHang(a.slug) - thuTuHang(b.slug));
  if (!ds.length) return null;
  return (
    <Khoi
      id={id}
      tieuDe={tieuDe}
      nen="toi"
      dan={
        <p>
          Thiết bị chính hãng của {ds.length} thương hiệu: bộ xử lý hình ảnh,
          màn hình LED, đèn sân khấu và thiết bị hiệu ứng.
        </p>
      }
    >
      <ul className={v.hang}>
        {ds.map((h) => {
          const logo = logoHang(h.slug, h.logoNenToi);
          const href = dd.get(h.slug) ?? null;
          const noi = logo ? (
            // eslint-disable-next-line @next/next/no-img-element -- logo tĩnh / logo CMS
            <img src={logo} alt={h.ten} loading="lazy" decoding="async" />
          ) : (
            <span className={v.hangTen}>{h.ten}</span>
          );
          return (
            <li key={h.id}>
              {href ? (
                <a href={href} className={v.oHang} title={h.ten}>
                  {noi}
                </a>
              ) : (
                <span className={v.oHang}>{noi}</span>
              )}
            </li>
          );
        })}
      </ul>
      <p className={v.chanDai}>
        <Link prefetch={false} href="/thuong-hieu/" className={v.lienKetMui}>
          Xem các thương hiệu <MuiTen />
        </Link>
      </p>
    </Khoi>
  );
}

/** Lưới 11 nhân sự từ thẻ tên 2021: cắt lấy phần chân dung, tên và chức danh viết bằng chữ. `cap`: cấp tiêu đề tên. */
export function LuoiNhanSu({ lon = false }: { lon?: boolean }) {
  return (
    <>
      <ul className={`${v.nguoi} ${lon ? v.nguoiLon : ""}`}>
        {NHAN_SU.map((n) => (
          <li key={n.anh}>
            <figure>
              <span className={v.nguoiAnh}>
                <AnhWp
                  src={n.anh}
                  alt={`${n.ten}, ${n.vaiTro}`}
                  sizes={
                    lon
                      ? "(min-width: 1000px) 320px, 45vw"
                      : "(min-width: 1000px) 220px, 45vw"
                  }
                />
              </span>
              <figcaption>
                <span className={v.nguoiTen}>{n.ten}</span>
                <span className={v.nguoiVai}>{n.vaiTro}</span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
      <p className={v.ghiChu}>{GHI_CHU_NHAN_SU}</p>
    </>
  );
}

/** Văn hóa công ty: sáu giá trị quanh "Nhân" bằng chữ, kèm sơ đồ gốc của công ty. */
export function VanHoa({
  id = "van-hoa",
  coAnh = true,
}: {
  id?: string;
  coAnh?: boolean;
}) {
  return (
    <Khoi
      id={id}
      tieuDe="Văn hóa công ty"
      bo="hai"
      dan={<p>Sáu giá trị quanh chữ {VAN_HOA.tam}: con người là trung tâm.</p>}
    >
      <div className={`${v.vanHoa} ${coAnh ? "" : v.vanHoaGon}`}>
        <div className={v.vanHoaChu}>
          <p className={v.vanHoaTam}>{VAN_HOA.tam}</p>
          <ul className={v.vanHoaDs}>
            {VAN_HOA.giaTri.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </div>
        {coAnh ? (
          <figure className={v.vanHoaAnh}>
            <AnhThat a={VAN_HOA.anh} sizes="(min-width: 1000px) 420px, 80vw" />
          </figure>
        ) : null}
      </div>
    </Khoi>
  );
}

/**
 * Lời mời cuối trang: tiêu đề, một câu, nút (tùy chọn), Zalo + email từ global lien-he. 25/11 (người dùng): không còn nút
 * "Nhận báo giá" và số điện thoại ở khối kêu gọi.
 */
export async function KetThuc({
  tieuDe,
  van,
  chinh,
  phu,
}: {
  tieuDe: string;
  van: string;
  chinh?: { nhan: string; href: string };
  phu?: { nhan: string; href: string };
}) {
  const lh = await docLienHe();
  return (
    <section className={v.ket} aria-labelledby="loi-moi">
      <div className={v.ketChu}>
        <h2 id="loi-moi" className={v.h2}>
          {tieuDe}
        </h2>
        <p>{van}</p>
        {chinh || phu ? (
          <div className={v.hanhDong}>
            {chinh ? (
              <a className="btn btn-primary" href={chinh.href}>
                {chinh.nhan}
              </a>
            ) : null}
            {phu ? (
              <a className="btn btn-secondary" href={phu.href}>
                {phu.nhan}
              </a>
            ) : null}
          </div>
        ) : null}
      </div>
      <dl className={v.ketLienHe}>
        <div>
          <dt>Zalo</dt>
          <dd>
            <a href={lh.zaloUrl}>Nhắn tin qua Zalo</a>
          </dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>
            <a href={`mailto:${lh.email}`}>{lh.email}</a>
          </dd>
        </div>
      </dl>
    </section>
  );
}
