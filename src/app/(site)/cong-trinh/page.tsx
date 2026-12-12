import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { layPayload, PhanTrang } from "@/components/mau-trang/chung";
import { BannerTrang } from "@/components/BannerTrang";
import { kh, KhoiBanner, KhoiTran, KhungHub } from "@/components/khung-hub/KhungHub";
import { baiSongCua, CHON_CT, TheCongTrinh, type CtThe } from "@/components/khung-hub/TheCongTrinh";
import { GhiChuDauDuAn, lopThe } from "@/components/khung-hub/TheKhung";
import { NHAN_KHONG_GIAN } from "@/components/mau-trang/TrangCongTrinh";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { docSoTrang, MOI_TRANG_CONG_TRINH, tongSoTrang } from "@/lib/phanTrang";
import { siteUrl } from "@/lib/site";

/**
 * /cong-trinh/ "Dự án và công trình" (T069; làm lại 01/12; tối ưu 02/12 theo yêu cầu của Mạnh):
 * - 12 công trình một trang (?trang=N, proxy đếm cùng quy tắc theo bộ lọc); bộ lọc giữ khi chuyển trang, đổi bộ lọc về trang 1.
 * - Lọc theo loại không gian (?khong-gian=…, liên kết thường); dòng kết quả ngay trên danh sách phân biệt tổng số với số đang lọc.
 *   Giá trị lọc lạ → trạng thái "không có nhóm này" + liên kết xem tất cả (không lặng lẽ hiện toàn bộ). Trang lọc noindex.
 * - Thẻ: ảnh hoàn thiện đã chọn (3:2), tên ngắn (CongTrinh.ten), dòng phụ địa điểm, dòng nhỏ "không gian · vai trò SKV"
 *   (vai trò chỉ từ hồ sơ đã biên tập theo bài gốc; chưa rõ thì không ghi). Ảnh: 3 thẻ đầu tải ngay, còn lại tải lười.
 * Thứ tự: ngày công trình mới nhất trước (CongTrinh.ngay, rồi id).
 */
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const docLoc = async (sp: Props["searchParams"]) => {
  const q = await sp;
  const v = q["khong-gian"];
  const tho = typeof v === "string" ? v : Array.isArray(v) ? v[0] : null;
  const kg = tho && tho in NHAN_KHONG_GIAN ? tho : null;
  return { trang: docSoTrang(q.trang) ?? 1, kg, kgLa: tho !== null && tho !== "" && !kg ? tho : null };
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { trang: n, kg, kgLa } = await docLoc(searchParams);
  const ten = kg ? `Dự án ${NHAN_KHONG_GIAN[kg].toLowerCase()}` : "Dự án và công trình";
  return {
    title: n > 1 ? `${ten} – trang ${n}` : ten,
    description: "Công trình SKV thi công lắp đặt và thiết bị SKV cung cấp cho đối tác: màn hình LED, đèn sân khấu cho hội trường, phòng họp, sân khấu, trường học.",
    alternates: { canonical: kg || kgLa ? `${siteUrl}/cong-trinh/` : `${siteUrl}/cong-trinh/${n > 1 ? `?trang=${n}` : ""}` },
    ...(kg || kgLa ? { robots: { index: false, follow: true } } : {}),
    other: { "skv:id": "tuyen-co-dinh:cong-trinh" },
  };
}

export const instant = false;

export default async function CongTrinhPage({ searchParams }: Props) {
  const { trang, kg, kgLa } = await docLoc(searchParams);
  const payload = await layPayload();
  // Đếm theo loại không gian cho thanh lọc (chỉ đọc một trường; công trình đã xuất bản, quyền khách).
  const tatCa = await payload.find({ collection: "cong-trinh", pagination: false, depth: 0, overrideAccess: false, select: { loaiKhongGian: true } });
  const dem = new Map<string, number>();
  for (const c of tatCa.docs as unknown as { loaiKhongGian?: string | null }[]) if (c.loaiKhongGian) dem.set(c.loaiKhongGian, (dem.get(c.loaiKhongGian) ?? 0) + 1);
  const loc = Object.keys(NHAN_KHONG_GIAN).filter((k) => dem.get(k));
  const tong = tatCa.totalDocs;

  const r = kgLa
    ? null
    : await payload.find({
        collection: "cong-trinh",
        ...(kg ? { where: { loaiKhongGian: { equals: kg } } } : {}),
        limit: MOI_TRANG_CONG_TRINH,
        page: trang,
        sort: ["-ngay", "-id"],
        depth: 1,
        overrideAccess: false,
        select: CHON_CT,
      });
  const soKq = r?.totalDocs ?? 0;
  const soTrang = tongSoTrang(soKq, MOI_TRANG_CONG_TRINH);
  // Proxy đã trả 404 cho ?trang vượt phạm vi (cùng quy tắc); đây là lớp phòng thêm.
  if (r && trang > soTrang && trang > 1) notFound();
  // Bước điểm ảnh: collection tự ẩn với khách khi chưa xác minh (beforeRead cần xacMinh trong select).
  const ds = (r?.docs ?? []) as unknown as CtThe[];
  const baiSong = await baiSongCua(ds);
  const goc = kg ? `/cong-trinh/?khong-gian=${kg}` : "/cong-trinh/";
  const nhanKg = kg ? NHAN_KHONG_GIAN[kg].toLowerCase() : "";

  return (
    <KhungHub>
      <KhoiBanner>
        <BannerTrang loai="du-an" soDuAn={tong} />
      </KhoiBanner>
      <div className="sr-only">
        <nav aria-label="Vị trí trang">
          <ol className="breadcrumb">
            <li>
              <Link href="/">Trang chủ</Link>
            </li>
            <li aria-current="page">Dự án</li>
          </ol>
        </nav>
      </div>
      {/* Một khối: hàng lọc + số kết quả + lưới + phân trang (như mẫu duyệt). */}
      <KhoiTran id="ds-du-an" nhan="Danh sách dự án">
        {loc.length > 1 ? (
          <nav className={kh.dauKhoi} aria-label="Lọc theo không gian">
            {/* Chọn nhóm dùng Link scroll={false}: trang không nhảy lên đầu; điện thoại hàng nút cuộn ngang, nhóm đang chọn được cuộn tới. */}
            <ul className={kh.chon} data-chon="">
              <li>
                <Link href="/cong-trinh/" prefetch={false} scroll={false} aria-current={kg || kgLa ? undefined : "page"}>
                  Tất cả <small>{dinhDangSo(tong)}</small>
                </Link>
              </li>
              {loc.map((k) => (
                <li key={k}>
                  <Link href={`/cong-trinh/?khong-gian=${k}`} prefetch={false} scroll={false} aria-current={kg === k ? "page" : undefined}>
                    {NHAN_KHONG_GIAN[k]} <small>{dem.get(k)}</small>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
        <p id="ket-qua-du-an" className={kh.dem} aria-live="polite" style={{ marginBottom: 16 }}>
          {kgLa ? (
            <>Không có nhóm không gian này.</>
          ) : kg ? (
            <>
              <b>
                {dinhDangSo(soKq)} công trình {nhanKg}
              </b>
              {" "}· trong tổng {dinhDangSo(tong)} dự án{soTrang > 1 ? ` · trang ${trang}/${soTrang}` : ""} ·{" "}
              <Link href="/cong-trinh/" prefetch={false} scroll={false}>
                Xóa lọc
              </Link>
            </>
          ) : (
            <>
              <b>{dinhDangSo(tong)} dự án và công trình</b>
              {soTrang > 1 ? <> · trang {trang}/{soTrang}</> : null}
            </>
          )}
        </p>
        <GhiChuDauDuAn />
        {!ds.length ? (
          <p className={kh.rong}>
            {kgLa ? null : <>Chưa có công trình trong nhóm này. </>}
            <Link href="/cong-trinh/" prefetch={false}>
              Xem tất cả {dinhDangSo(tong)} dự án
            </Link>
          </p>
        ) : null}
        {ds.length ? (
          <ul className={`${kh.luoi} ${lopThe.luoiDuAn}`}>
            {ds.map((ct, i) => (
              <li key={ct.id}>
                <TheCongTrinh ct={ct} baiSong={baiSong} i={i} />
              </li>
            ))}
          </ul>
        ) : null}
        <div className={kh.phanTrang}>
          <PhanTrang goc={goc} trang={trang} soTrang={soTrang} neo="ds-du-an" />
        </div>
      </KhoiTran>
      {/* Mở chi tiết rồi bấm Back: về đúng bộ lọc, trang (nằm trong URL) và vị trí cuộn đã xem. */}
      <script
        dangerouslySetInnerHTML={{
          __html:
            '(function(){var k="skv-cuon:"+location.pathname+location.search;try{var n=performance.getEntriesByType("navigation")[0];var y=sessionStorage.getItem(k);if(y!==null&&n&&n.type==="back_forward"){history.scrollRestoration="manual";scrollTo(0,+y)}}catch(e){}addEventListener("pagehide",function(){try{sessionStorage.setItem(k,String(scrollY))}catch(e){}})})()',
        }}
      />
    </KhungHub>
  );
}
