import Link from "next/link";

import { anCongTrinhChuaXacMinh, type CauHoi } from "@/fields/xacMinh";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { lamSachHtml } from "@/lib/lamSachHtml";

import { anhDau, idsCua, laySanPhamCongKhai, TheSanPham, type Ref } from "./chung";
import { KhoiHoiDap } from "./KhoiHoiDap";
import s from "./mau-trang.module.css";

export const CHO_SEP_DIEN = "Chờ sếp điền";

const NHAN_KHONG_GIAN: Record<string, string> = {
  "hoi-truong": "Hội trường",
  "phong-hop": "Phòng họp",
  "san-khau-su-kien": "Sân khấu, sự kiện",
  "quang-cao-ngoai-troi": "Quảng cáo ngoài trời",
  "truong-hoc-co-quan": "Trường học, cơ quan",
  "tiec-cuoi-nha-hang": "Tiệc cưới, nhà hàng",
  "the-thao-cong-cong": "Thể thao, công cộng",
  "bar-karaoke": "Bar, karaoke",
  "nha-xuong": "Nhà xưởng",
};
export const nhanKhongGian = (v?: string | null) => (v ? (NHAN_KHONG_GIAN[v] ?? v) : null);

export type CongTrinhCongKhai = {
  id: number | string;
  ten: string;
  diaDiem?: string | null;
  loaiKhongGian?: string | null;
  buocDiemAnh?: string | null;
  dienTich?: number | null;
  nam?: number | null;
  tomTat?: string | null;
  anh?: unknown;
  slug?: string | null;
  baiViet?: Ref | { id: number | string; slug?: string; _status?: string };
  sanPhamDaDung?: Ref[] | null;
  noiDung?: string | null;
};

/** Ba ô số liệu công trình: để trống thì hiện "Chờ sếp điền" (data-model CongTrinh). */
export function SoLieuCongTrinh({ ct }: { ct: CongTrinhCongKhai }) {
  const o = (v: string | null) => v ?? CHO_SEP_DIEN;
  return (
    <dl className={s.thongTin}>
      <div>
        <dt>Bước điểm ảnh</dt>
        <dd>{o(ct.buocDiemAnh || null)}</dd>
      </div>
      <div>
        <dt>Diện tích màn</dt>
        <dd>{o(typeof ct.dienTich === "number" ? `${dinhDangSo(ct.dienTich)} m²` : null)}</dd>
      </div>
      <div>
        <dt>Năm</dt>
        <dd>{o(typeof ct.nam === "number" ? String(ct.nam) : null)}</dd>
      </div>
    </dl>
  );
}

/** Mẫu trang riêng của công trình KHÔNG gắn bài dự án (T068). Công trình có bài thì không có trang này. */
export async function TrangCongTrinh({ doc }: { doc: Record<string, unknown> }) {
  const ct = anCongTrinhChuaXacMinh(doc) as unknown as CongTrinhCongKhai;
  const anh = anhDau(ct.anh);
  const idsSp = idsCua(ct.sanPhamDaDung);
  const spR = idsSp.length ? await laySanPhamCongKhai({ id: { in: idsSp } }, 12) : null;
  const noiDung = ct.noiDung ? lamSachHtml(ct.noiDung).html : "";
  return (
    <main className="container">
      <article className="container-narrow section-sm" style={{ paddingInline: 0 }}>
        <nav aria-label="Vị trí trang">
          <ol className="breadcrumb">
            <li>
              <Link href="/" prefetch={false}>Trang chủ</Link>
            </li>
            <li>
              <Link href="/cong-trinh/">Dự án</Link>
            </li>
            <li aria-current="page">{ct.ten}</li>
          </ol>
        </nav>
        <h1 className={s.tenSp}>{ct.ten}</h1>
        <p className="muted small" style={{ marginTop: 8 }}>
          {[ct.diaDiem, nhanKhongGian(ct.loaiKhongGian)].filter(Boolean).join(" · ")}
        </p>
        {anh ? (
          <p style={{ marginTop: 24 }}>
            <img src={anh.url!} alt={anh.alt || ""} style={{ width: "100%", height: "auto", borderRadius: 12 }} decoding="async" />
          </p>
        ) : null}
        <SoLieuCongTrinh ct={ct} />
        {noiDung ? <div className="prose" style={{ marginTop: 24 }} dangerouslySetInnerHTML={{ __html: noiDung }} /> : ct.tomTat ? <p style={{ marginTop: 24 }}>{ct.tomTat}</p> : null}
      </article>
      {spR?.docs.length ? (
        <section className={`${s.khoi} section-sm`} aria-labelledby="sp-da-dung">
          <h2 id="sp-da-dung">Sản phẩm đã dùng</h2>
          <div className={s.luoi}>
            {spR.docs.map((x) => (
              <TheSanPham key={x.id} sp={x} />
            ))}
          </div>
        </section>
      ) : null}
      <KhoiHoiDap ds={(doc as { hoiDap?: CauHoi[] | null }).hoiDap} />
    </main>
  );
}

/** Đường dẫn của một công trình: bài dự án (nếu bài đang xuất bản) hoặc trang riêng; null nếu không có đích sống. */
export function dichCongTrinh(ct: CongTrinhCongKhai, baiSong: Map<string, string>): string | null {
  const idBai = ct.baiViet && typeof ct.baiViet === "object" ? ct.baiViet.id : ct.baiViet;
  if (idBai !== null && idBai !== undefined) {
    const slug = baiSong.get(String(idBai));
    return slug ? duongDanChuan(slug) : null;
  }
  return ct.slug ? duongDanChuan(ct.slug) : null;
}
