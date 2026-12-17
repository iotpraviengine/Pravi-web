import { JsonLd } from "@/components/JsonLd";
import { noiDungGiaiPhap } from "@/lib/noiDungTrang";
import type { CauHoi } from "@/fields/xacMinh";

import { docKhongGian, KhoiDuAnKhongGian, KhoiHeThong, KhoiHoiKhongGian, KhoiNhuCau } from "@/components/mau-trang/KhoiKhongGian";
import { KHONG_GIAN } from "@/components/mau-trang/TrangGiaiPhapTong";

import { DuongDan, KhungHub, LienHeGon, NutZalo } from "./KhungHub";

/**
 * Trang giải pháp theo không gian theo mẫu g2-giai-phap-hoi-truong.html (12/12, Mạnh: "giống hệt 8093").
 * Thứ tự phần như mẫu: khối đầu (đường dẫn, H1, câu giới thiệu, nút Zalo, ảnh 4:3) → Nhu cầu → Hệ thống → "… SKV đã làm" → Hỏi trước khi lắp → Zalo.
 * Mẫu KHÔNG có danh sách sản phẩm, "Trên trang này", "Bài viết về …", "Thương hiệu phù hợp", "Quy trình 5 bước", "Cấu hình điển hình / sai lầm
 * thường gặp" — những phần đó đã bỏ khỏi trang không gian (sản phẩm vẫn vào được qua các ô "Hệ thống" và /san-pham/).
 */
type Dku = Awaited<ReturnType<typeof docKhongGian>>;

/** Tên ngắn của không gian ("Hội trường") — từ bảng ở /giai-phap/, không có thì bỏ tiền tố "Màn hình LED" của tên nhóm. */
export const tenNganKhongGian = (slug: string, ten: string) => KHONG_GIAN[`/${slug}/`]?.ten ?? ten.replace(/^màn hình led\s+/i, "").replace(/^./, (c) => c.toLocaleUpperCase("vi"));

const thuong = (t: string) => t.charAt(0).toLocaleLowerCase("vi") + t.slice(1);

/**
 * Khối đầu trang không gian (mẫu `section.khoi.trang.dau-sang.dau-gp`): bên trái đường dẫn + H1 + câu giới thiệu + nút Zalo cam,
 * bên phải ảnh không gian 4:3. `viTri` là các mục cha trong đường dẫn (không gồm Trang chủ và trang hiện tại).
 */
export function KhoiDauKhongGian({
  ten,
  slug,
  gioiThieu,
  viTri,
  anhDuPhong,
}: {
  ten: string;
  slug: string;
  gioiThieu?: string | null;
  viTri: { ten: string; href: string }[];
  anhDuPhong?: string | null;
}) {
  const kg = KHONG_GIAN[`/${slug}/`];
  const anh = kg?.anh ?? anhDuPhong ?? null;
  const tenNgan = tenNganKhongGian(slug, ten);
  return (
    <section data-khoi-dau="" className="khoi trang dau-sang dau-gp" aria-labelledby="t">
      <div className="day">
        <div>
          <DuongDan muc={[{ ten: "Trang chủ", href: "/" }, ...viTri, { ten: tenNgan }]} />
          <h1 id="t">{ten}</h1>
          {gioiThieu ? <p className="dan">{gioiThieu}</p> : null}
        </div>
        <NutZalo>Gửi mặt bằng {thuong(tenNgan)}</NutZalo>
      </div>
      {anh ? (
        <figure className="anh-dau-gp">
          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh không gian tĩnh trong public/ */}
          <img src={anh} alt={`Màn hình LED ${thuong(tenNgan)}`} width={kg?.w ?? 800} height={kg?.h ?? 600} fetchPriority="high" decoding="async" />
        </figure>
      ) : null}
    </section>
  );
}

/** Toàn bộ trang không gian theo mẫu: nơi gọi (TrangNhomSanPham, nhánh không gian) chỉ cần truyền dữ liệu đã có. */
export async function TrangKhongGianG2({
  n,
  gioiThieu,
  viTri,
  d,
  loai,
  hoiDap,
  url,
}: {
  n: { ten: string; slug: string; moTa?: string | null };
  gioiThieu?: string | null;
  viTri: { ten: string; href: string }[];
  d: Dku;
  loai: string;
  hoiDap?: CauHoi[] | null;
  url: string;
}) {
  const nd = noiDungGiaiPhap(n.slug);
  const tenNgan = tenNganKhongGian(n.slug, n.ten);
  const anhDuPhong = d.duAn.ds.find((x) => x.anh)?.anh?.url ?? null;
  return (
    <KhungHub trang="kg">
      <JsonLd nodes={[{ "@type": "CollectionPage", "@id": `${url}#nhom`, name: n.ten, url, ...(n.moTa ? { description: n.moTa } : {}) }]} />
      <KhoiDauKhongGian ten={n.ten} slug={n.slug} gioiThieu={gioiThieu} viTri={viTri} anhDuPhong={anhDuPhong} />
      {/* Astra 17/12: công trình thật là bằng chứng mạnh nhất, đưa lên ngay sau phần mở đầu. */}
      <KhoiDuAnKhongGian d={d} loai={loai} tenNgan={tenNgan} />
      <KhoiNhuCau cauHinh={nd?.cauHinh ?? []} tenNgan={tenNgan} />
      <KhoiHeThong d={d} tenKhongGian={thuong(n.ten)} tenNgan={tenNgan} />
      <KhoiHoiKhongGian ds={hoiDap} />
      <LienHeGon
        tieuDe={`Gửi mặt bằng ${thuong(tenNgan)}`}
        dan={`Kỹ thuật SKV khảo sát và đề xuất cấu hình màn, bộ xử lý, đèn cho ${thuong(tenNgan)} của bạn.`}
        ds={["Kích thước vị trí lắp, ảnh mặt bằng", "Loại không gian, khoảng cách người xem", "Ngân sách dự kiến"]}
        nut={`Gửi mặt bằng ${thuong(tenNgan)}`}
      />
    </KhungHub>
  );
}
