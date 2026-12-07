import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";

import { TrangBaiViet } from "@/components/mau-trang/TrangBaiViet";
import { TrangChuyenMuc } from "@/components/mau-trang/TrangChuyenMuc";
import { TrangCongTrinh } from "@/components/mau-trang/TrangCongTrinh";
import { TrangNhomSanPham } from "@/components/mau-trang/TrangNhomSanPham";
import { TrangSanPham } from "@/components/mau-trang/TrangSanPham";
import { TrangDanhSachThuongHieu } from "@/components/mau-trang/TrangDanhSachThuongHieu";
import { TrangThuong } from "@/components/mau-trang/TrangThuong";
import { TrangDoiNgu } from "@/components/mau-trang/ve-skv/TrangDoiNgu";
import { TrangDuLieuTai } from "@/components/mau-trang/ve-skv/TrangDuLieuTai";
import { TrangHoiDap } from "@/components/mau-trang/ve-skv/TrangHoiDap";
import { TrangLoiGioiThieu } from "@/components/mau-trang/ve-skv/TrangLoiGioiThieu";
import { TrangTaiVe } from "@/components/mau-trang/ve-skv/TrangTaiVe";
import { TrangTuyenDung } from "@/components/mau-trang/ve-skv/TrangTuyenDung";
import { TrangVeSkv } from "@/components/mau-trang/ve-skv/TrangVeSkv";
import { TrangGiaiPhapTong } from "@/components/mau-trang/TrangGiaiPhapTong";
import { TrangVideo } from "@/components/mau-trang/ve-skv/TrangVideo";
import { TrangViecLam } from "@/components/mau-trang/ve-skv/TrangViecLam";
import { catMoTa, moTaChuyenMuc, moTaTuHtml } from "@/lib/moTaTuDong";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { docHeaderTrang, HEADER_TRANG, layTrangDaXacThuc, type TrangDaTra } from "@/lib/layTrang";
import { coLoc, docThamSo } from "@/lib/boLocSanPham";
import { docSoTrang } from "@/lib/phanTrang";
import { seoCongKhaiSanPham } from "@/lib/sanPhamCongKhai";
import { ogChung, siteUrl, TEN_HIEN_THI, tieuDeTab } from "@/lib/site";

/**
 * Tuyến bắt tất cả (T022). Proxy đã phân giải URL và XÁC THỰC trang sống, rồi gắn header `x-skv-trang` chứa mã phiên
 * bản đã xuất bản (bất biến). Trang và metadata dựng đúng phiên bản đó — không tra lại theo slug, nên một lần đổi slug
 * xảy ra giữa chừng không thể biến thành "không tìm thấy" với mã 200 (Codex lượt 4, mục 1).
 * Mẫu trang: sản phẩm (T043), nhóm sản phẩm (T044), bài viết, chuyên mục, trang thường, công trình riêng (T068).
 */
type Props = { params: Promise<{ duongdan: string[] }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Số trang danh sách (?trang=N) — cùng quy tắc với proxy (proxy đã trả 404 cho giá trị sai/vượt phạm vi). */
async function soTrang(searchParams: Props["searchParams"]): Promise<number> {
  return docSoTrang((await searchParams).trang) ?? 1;
}

async function layTrang(params: Props["params"]): Promise<TrangDaTra | null> {
  const { duongdan } = await params;
  // Next đã giải mã params; không giải mã lần hai (SKV-11).
  const slug = duongdan.join("/").normalize("NFC").toLowerCase();
  const xt = docHeaderTrang((await headers()).get(HEADER_TRANG));
  return xt ? layTrangDaXacThuc(xt, slug) : null;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const trang = await layTrang(params);
  if (!trang) return { robots: { index: false } };
  const d = trang.doc as Record<string, unknown> & { seo?: { tieuDe?: string | null; moTa?: string | null } | null };
  // Sản phẩm: tiêu đề và mô tả qua phép chiếu công khai (không mang số liệu chưa đối chiếu — hiến pháp II, Codex P3-01).
  const seo =
    trang.loai === "san-pham"
      ? seoCongKhaiSanPham(d as Parameters<typeof seoCongKhaiSanPham>[0])
      : trang.loai === "nhom-san-pham"
        ? d.canDuyetVan === false && (d.seo?.moTa || d.moTa)
          ? { tieuDe: d.seo?.tieuDe || null, moTa: String(d.seo?.moTa || d.moTa) }
          : // Văn chưa duyệt, hoặc nhóm mới chưa có văn (Fable S-09): câu tự sinh không mang số liệu.
            { tieuDe: d.canDuyetVan === false ? d.seo?.tieuDe || null : null, moTa: `${String(d.ten ?? "")} do SKV Lighting phân phối, tư vấn và lắp đặt. Xem các sản phẩm trong nhóm và liên hệ để nhận báo giá.` }
        : {
            tieuDe: d.seo?.tieuDe || null,
            // Rà soát 07/12 mục 9: chưa có Mô tả SEO / tóm tắt → mô tả chuyên mục, rồi đoạn văn đầu của nội dung (không cho sản phẩm).
            moTa:
              (d.seo?.moTa as string | null | undefined) ||
              (typeof d.tomTat === "string" && d.tomTat.trim() ? d.tomTat : null) ||
              (trang.loai === "chuyen-muc" ? (typeof d.moTa === "string" && d.moTa.trim() ? catMoTa(d.moTa) : moTaChuyenMuc(String(d.ten ?? trang.slug))) : moTaTuHtml(typeof d.noiDung === "string" ? d.noiDung : null)),
          };
  const ten = String(d.tieuDe || d.ten || trang.slug);
  const n = trang.loai === "nhom-san-pham" || trang.loai === "chuyen-muc" ? await soTrang(searchParams) : 1;
  const hauTo = n > 1 ? ` – trang ${n}` : "";
  // Trang nhóm đang lọc (?hang=, ?buoc=…): noindex, không canonical trỏ trang khác — như /san-pham/ (P7-07).
  const dangLoc = trang.loai === "nhom-san-pham" && coLoc(docThamSo(await searchParams));
  // Ảnh chia sẻ: ảnh đầu của sản phẩm/nhóm hoặc ảnh đại diện bài; không có thì ảnh mặc định (phiếu 01, rà 03/12).
  const urlAnh = (x: unknown) => (x && typeof x === "object" && typeof (x as { url?: unknown }).url === "string" ? (x as { url: string }).url : null);
  const anhOg = urlAnh(Array.isArray(d.anh) ? d.anh[0] : d.anh) ?? urlAnh(d.anhDaiDien);
  const tieuDeTrang = seo.tieuDe ? tieuDeTab(`${seo.tieuDe}${hauTo}`) : `${ten}${hauTo} – ${TEN_HIEN_THI}`;
  return {
    title: { absolute: tieuDeTrang },
    description: seo.moTa ?? undefined,
    openGraph: {
      ...ogChung(anhOg),
      ...(trang.loai === "bai-viet" ? { type: "article" as const } : {}),
      title: tieuDeTrang,
      ...(seo.moTa ? { description: seo.moTa } : {}),
      url: siteUrl + duongDanChuan(trang.slug),
    },
    ...(dangLoc ? { robots: { index: false, follow: true } } : { alternates: { canonical: siteUrl + duongDanChuan(trang.slug) + (n > 1 ? `?trang=${n}` : "") } }),
    // Định danh cho trình quét: loai:wpId với tài liệu nhập từ WordPress, loai:payload-<id> với tài liệu tạo mới (SKV-21).
    other: { "skv:id": trang.doc.wpId ? `${trang.loai}:${trang.doc.wpId}` : `${trang.loai}:payload-${trang.doc.id}` },
  };
}

function MauTam({ trang }: { trang: TrangDaTra }) {
  return (
    <main style={{ padding: "4rem 1rem", maxWidth: 720, margin: "0 auto" }}>
      <h1>{String(trang.doc.tieuDe ?? trang.doc.ten ?? trang.slug)}</h1>
      <p>
        Trang {trang.loai} — đường dẫn {duongDanChuan(trang.slug)}
      </p>
    </main>
  );
}

async function NoiDung({ params, searchParams }: Props) {
  const trang = await layTrang(params);
  if (!trang) notFound(); // chỉ khi thiếu header (không qua proxy) — proxy luôn gắn header cho trang sống
  switch (trang.loai) {
    case "san-pham":
      return <TrangSanPham doc={trang.doc} />;
    case "nhom-san-pham":
      return <TrangNhomSanPham doc={trang.doc} trang={await soTrang(searchParams)} loc={await searchParams} />;
    case "bai-viet":
      return <TrangBaiViet doc={trang.doc} />;
    case "chuyen-muc":
      // /giai-phap/ (25/11): trang tổng giải pháp riêng — lưới ảnh không gian sử dụng + bài tư vấn.
      if (trang.slug === "giai-phap") return <TrangGiaiPhapTong doc={trang.doc} />;
      return <TrangChuyenMuc doc={trang.doc} trang={await soTrang(searchParams)} />;
    case "trang":
      // /thuong-hieu/ (trang WordPress cũ): mẫu tổng mục thương hiệu theo sườn, dựng từ dữ liệu hãng (21/11).
      if (trang.slug === "thuong-hieu") return <TrangDanhSachThuongHieu />;
      // Mục Về SKV và Tài nguyên (23/11): mẫu riêng, chữ từ src/lib/noi-dung-ve-skv.ts (không dựng `noiDung` CMS).
      switch (trang.slug) {
        case "ve-skv-lighting":
          return <TrangVeSkv />;
        case "ve-skv-lighting/loi-gioi-thieu":
          return <TrangLoiGioiThieu />;
        case "doi-ngu-nhan-su":
          return <TrangDoiNgu />;
        case "ve-skv-lighting/tuyen-dung":
          return <TrangTuyenDung />;
        case "ve-skv-lighting/tuyen-dung/thiet-ke-do-hoa":
          return <TrangViecLam />;
        case "download-3":
          return <TrangTaiVe />;
        case "tai-du-lieu-phu-kien-man-led":
        case "tai-du-lieu-den-san-khau":
        case "tai-thiet-bi-hieu-ung":
          return <TrangDuLieuTai doc={trang.doc} />;
        case "video":
          return <TrangVideo />;
        case "faq":
          return <TrangHoiDap doc={trang.doc} />;
      }
      return <TrangThuong doc={trang.doc} />;
    case "cong-trinh":
      return <TrangCongTrinh doc={trang.doc} />;
    default:
      return <MauTam trang={trang} />;
  }
}

/**
 * Không bọc <Suspense>: nội dung chính phải nằm sẵn trong HTML trả về, đọc được khi tắt JavaScript (hiến pháp — Codex
 * P3-12). Với cacheComponents, Suspense làm nội dung về sau trong khối `hidden` và chỉ hiện nhờ script. `instant = false`
 * cho phép tuyến này chờ dữ liệu trên máy chủ rồi mới gửi.
 */
export const instant = false;

export default async function Trang(props: Props) {
  return <NoiDung {...props} />;
}
