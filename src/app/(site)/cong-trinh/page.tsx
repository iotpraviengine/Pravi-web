import type { Metadata } from "next";
import { BannerTrang } from "@/components/BannerTrang";
import Link from "next/link";
import { notFound } from "next/navigation";

import { layPayload } from "@/components/mau-trang/chung";
import { KhoiBanner, KhungHub, LienHeGon, PhanTrangG2 } from "@/components/khung-hub/KhungHub";
import { baiSongCua, CHON_CT, TheCongTrinh, type CtThe } from "@/components/khung-hub/TheCongTrinh";
import { GhiChuDauDuAn } from "@/components/khung-hub/TheKhung";
import { NHAN_KHONG_GIAN } from "@/components/mau-trang/TrangCongTrinh";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { docLienHe } from "@/lib/lienHe";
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
  // Thứ tự nút lọc theo mẫu g2-du-an: hội trường, phòng họp, sân khấu/sự kiện, tiệc cưới/nhà hàng, trường học/cơ quan, quảng cáo, thể thao; còn lại sau.
  const THU_TU = ["hoi-truong", "phong-hop", "san-khau-su-kien", "tiec-cuoi-nha-hang", "truong-hoc-co-quan", "quang-cao-ngoai-troi", "the-thao-cong-cong"];
  const loc = Object.keys(NHAN_KHONG_GIAN)
    .filter((k) => dem.get(k))
    .sort((x, y) => (THU_TU.indexOf(x) + 1 || 99) - (THU_TU.indexOf(y) + 1 || 99));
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

  const lienKetTrang = (k: number) => goc + (k > 1 ? `${goc.includes("?") ? "&" : "?"}trang=${k}` : "") + "#ds";
  const lh = await docLienHe();

  return (
    <KhungHub>
      {/* Banner moi (chốt 05/12) — Mạnh 12/12: giữ banner moi khi đưa GUDRIX 2 lên. */}
      <KhoiBanner>
        <BannerTrang loai="du-an" soDuAn={tong} />
      </KhoiBanner>
      <section className="khoi sang" aria-labelledby="ds-da" data-trong="">
        <h2 id="ds-da" className="an-chu">
          Danh sách dự án
        </h2>
        {loc.length > 1 ? (
          <div className="loc" role="group" aria-label="Lọc theo không gian">
            {/* Lọc bằng liên kết thường (?khong-gian=…): đổi URL, chạy cả khi tắt JavaScript, quay lại giữ đúng bộ lọc. */}
            <Link href="/cong-trinh/" prefetch={false} scroll={false} aria-current={kg || kgLa ? undefined : "page"}>
              Tất cả
            </Link>
            {loc.map((k) => (
              <Link key={k} href={`/cong-trinh/?khong-gian=${k}`} prefetch={false} scroll={false} aria-current={kg === k ? "page" : undefined}>
                {NHAN_KHONG_GIAN[k]}
              </Link>
            ))}
          </div>
        ) : null}
        {kgLa || kg ? (
          <p id="ket-qua-du-an" className="ket-qua-loc" aria-live="polite">
            {kgLa ? (
              <>Không có nhóm không gian này.</>
            ) : (
              <>
                <b>{dinhDangSo(soKq)} công trình {nhanKg}</b> · trong tổng {dinhDangSo(tong)} dự án{soTrang > 1 ? ` · trang ${trang}/${soTrang}` : ""} ·{" "}
                <Link href="/cong-trinh/" prefetch={false} scroll={false}>
                  Xóa lọc
                </Link>
              </>
            )}
          </p>
        ) : null}
        <GhiChuDauDuAn />
        <div className="luoi-the" id="ds">
          {ds.map((ct, i) => (
            <TheCongTrinh key={ct.id} ct={ct} baiSong={baiSong} i={i} />
          ))}
          <a className="the o-sang the-them" data-hien="" href={lh.zaloUrl}>
            <b>Công trình của bạn có thể là dự án tiếp theo</b>
            <span>Nhắn Zalo mặt bằng và kích thước, kỹ thuật SKV đề xuất cấu hình.</span>
          </a>
        </div>
        {!ds.length ? (
          <p className="trong">
            {kgLa ? null : <>Chưa có công trình trong nhóm này. </>}
            <Link href="/cong-trinh/" prefetch={false}>
              Xem tất cả {dinhDangSo(tong)} dự án
            </Link>
          </p>
        ) : null}
        <PhanTrangG2 trang={trang} soTrang={soTrang} lienKet={lienKetTrang} />
      </section>
      <LienHeGon
        tieuDe="Muốn có công trình tương tự?"
        dan="Gửi SKV ảnh và kích thước vị trí lắp, kèm dự án bạn thấy giống nhất."
        ds={["Kích thước vị trí lắp, ảnh mặt bằng", "Loại không gian, khoảng cách người xem", "Ngân sách dự kiến"]}
        nut="Nhắn Zalo cho SKV"
      />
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
