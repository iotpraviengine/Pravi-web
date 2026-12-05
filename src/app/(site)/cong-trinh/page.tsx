import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { idCua, layPayload, PhanTrang } from "@/components/mau-trang/chung";
import s from "@/components/mau-trang/mau-trang.module.css";
import { anhBiaCongTrinh, dichCongTrinh, NHAN_KHONG_GIAN, nhanKhongGian, type AnhAlbumCt, type CongTrinhCongKhai } from "@/components/mau-trang/TrangCongTrinh";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { docSoTrang, MOI_TRANG_CONG_TRINH, tongSoTrang } from "@/lib/phanTrang";
import { siteUrl } from "@/lib/site";
import { BannerThuongHieu } from "@/components/BannerThuongHieu";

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

type Ct = CongTrinhCongKhai & { album?: AnhAlbumCt[] | null; vaiTro?: string | null; hangMuc?: string | null };

/** Vai trò SKV theo hồ sơ (vaiTro + hạng mục biên tập từ bài gốc); không đủ căn cứ thì không ghi. */
function vaiTroSkv(c: Ct): string | null {
  if (c.vaiTro === "cung-cap") return "Cung cấp thiết bị";
  if (c.vaiTro !== "thi-cong") return null;
  const hm = (c.hangMuc ?? "").toLowerCase();
  return /cung cấp/.test(hm) && /lắp|thi công/.test(hm) ? "Cung cấp và lắp đặt" : "Thi công lắp đặt";
}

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
        select: { ten: true, diaDiem: true, loaiKhongGian: true, buocDiemAnh: true, anh: true, anhDaiDien: true, album: true, vaiTro: true, hangMuc: true, slug: true, baiViet: true, xacMinh: true },
      });
  const soKq = r?.totalDocs ?? 0;
  const soTrang = tongSoTrang(soKq, MOI_TRANG_CONG_TRINH);
  // Proxy đã trả 404 cho ?trang vượt phạm vi (cùng quy tắc); đây là lớp phòng thêm.
  if (r && trang > soTrang && trang > 1) notFound();
  // Bước điểm ảnh: collection tự ẩn với khách khi chưa xác minh (beforeRead cần xacMinh trong select).
  const ds = (r?.docs ?? []) as unknown as Ct[];
  // Bài dự án gắn với công trình: chỉ trỏ tới khi bài đang xuất bản (đọc với quyền khách).
  const idsBai = ds.map((c) => idCua(c.baiViet as never)).filter((x): x is number | string => x !== null && x !== undefined);
  const baiR = idsBai.length
    ? await payload.find({ collection: "bai-viet", where: { id: { in: idsBai } }, limit: idsBai.length, depth: 0, overrideAccess: false, select: { slug: true } })
    : null;
  const baiSong = new Map(((baiR?.docs ?? []) as unknown as { id: number | string; slug: string }[]).map((b) => [String(b.id), b.slug]));
  const goc = kg ? `/cong-trinh/?khong-gian=${kg}` : "/cong-trinh/";
  const nhanKg = kg ? NHAN_KHONG_GIAN[kg].toLowerCase() : "";

  return (
    <>
      <BannerThuongHieu />
      <main className="container">
      <div className="sr-only">
        <nav aria-label="Vị trí trang">
          <ol className="breadcrumb">
            <li>
              <Link href="/">Trang chủ</Link>
            </li>
            <li aria-current="page">Dự án</li>
          </ol>
        </nav>
        <h1 className={s.tenSp}>Dự án và công trình</h1>
        <p className={s.danDuAn}>Các công trình lắp đặt và dự án cung cấp thiết bị của SKV.</p>
      </div>
      {loc.length > 1 ? (
        <nav className={s.locDuAn} aria-label="Lọc theo không gian" aria-describedby="goi-y-loc" data-loc-nav="" suppressHydrationWarning>
          <p id="goi-y-loc" className={s.goiYLoc}>
            Vuốt ngang để xem thêm nhóm
          </p>
          <ul data-loc-du-an="" suppressHydrationWarning>
            <li>
              <Link href="/cong-trinh/" prefetch={false} scroll={false} aria-current={kg || kgLa ? undefined : "page"}>
                Tất cả <span>{dinhDangSo(tong)}</span>
              </Link>
            </li>
            {loc.map((k) => (
              <li key={k}>
                <Link href={`/cong-trinh/?khong-gian=${k}`} prefetch={false} scroll={false} aria-current={kg === k ? "page" : undefined}>
                  {NHAN_KHONG_GIAN[k]} <span>{dem.get(k)}</span>
                </Link>
              </li>
            ))}
          </ul>
          {/* Hàng lọc: đo tràn để hiện mép mờ / dòng gợi ý; nhóm đang chọn nằm ngoài vùng nhìn thì cuộn ngang tới (không cuộn cả
              trang). Chọn nhóm dùng Link scroll={false}: trang không nhảy lên đầu, hàng lọc giữ nguyên vị trí cuộn ngang. */}
          <script
            dangerouslySetInnerHTML={{
              __html:
                '(function(){var n=document.querySelector("[data-loc-nav]"),u=n&&n.querySelector("ul");if(!u)return;function d(){var t=u.scrollWidth>u.clientWidth+1;n.toggleAttribute("data-tran",t);u.toggleAttribute("data-trai",t&&u.scrollLeft>2);u.toggleAttribute("data-phai",t&&u.scrollLeft+u.clientWidth<u.scrollWidth-2)}var a=u.querySelector("[aria-current=page]");if(a&&u.scrollWidth>u.clientWidth){var l=a.parentElement.offsetLeft;if(l+a.offsetWidth>u.clientWidth-40)u.scrollLeft=l-24}d();u.addEventListener("scroll",d,{passive:true});u.addEventListener("focusin",function(e){var x=e.target.closest("li");if(!x)return;var r=x.getBoundingClientRect(),q=u.getBoundingClientRect();if(r.right>q.right-8)u.scrollLeft+=r.right-q.right+24;else if(r.left<q.left+8)u.scrollLeft-=q.left-r.left+24});addEventListener("resize",d);new MutationObserver(d).observe(u,{subtree:true,attributes:true,attributeFilter:["aria-current"]})})()',
            }}
          />
        </nav>
      ) : null}
      <section id="ds-du-an" className={s.khoiDuAn} aria-labelledby="ket-qua-du-an">
        <p id="ket-qua-du-an" className={s.ketQuaDuAn} aria-live="polite">
          {kgLa ? (
            <>Không có nhóm không gian này.</>
          ) : kg ? (
            <>
              <b>
                {dinhDangSo(soKq)} công trình {nhanKg}
              </b>
              <span>
                {" "}
                · trong tổng {dinhDangSo(tong)} dự án{soTrang > 1 ? ` · trang ${trang}/${soTrang}` : ""} ·{" "}
                <Link href="/cong-trinh/" prefetch={false} scroll={false}>
                  Xóa lọc
                </Link>
              </span>
            </>
          ) : (
            <>
              <b>{dinhDangSo(tong)} dự án và công trình</b>
              {soTrang > 1 ? <span> · trang {trang}/{soTrang}</span> : null}
            </>
          )}
        </p>
        {!ds.length ? (
          <div className={s.trongDuAn}>
            {kgLa ? null : <p>Chưa có công trình trong nhóm này.</p>}
            <Link href="/cong-trinh/" prefetch={false}>
              Xem tất cả {dinhDangSo(tong)} dự án
            </Link>
          </div>
        ) : null}
        <div className={s.luoiDuAn}>
          {ds.map((ct, i) => {
            const dich = dichCongTrinh(ct, baiSong);
            // Ảnh đại diện: ảnh hoàn thiện đã chọn trong album (01/12), không có thì ảnh đầu.
            const anh = anhBiaCongTrinh(ct);
            const nho = [kg ? null : nhanKhongGian(ct.loaiKhongGian), vaiTroSkv(ct), ct.buocDiemAnh].filter(Boolean).join(" · ");
            const than = (
              <>
                <span className={s.anhDuAn}>
                  {anh ? (
                    // eslint-disable-next-line @next/next/no-img-element -- ảnh công trình (thư viện hoặc ảnh bài cũ)
                    <img src={anh.url} alt="" width={600} height={400} loading={i < 3 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : undefined} decoding="async" />
                  ) : null}
                </span>
                <h2>{ct.ten}</h2>
                {ct.diaDiem ? <p className={s.theHang}>{ct.diaDiem}</p> : null}
                {nho ? <p className={s.theNhoDuAn}>{nho}</p> : null}
              </>
            );
            return dich ? (
              <a key={ct.id} className={s.theDuAn} href={dich}>
                {than}
              </a>
            ) : (
              <div key={ct.id} className={s.theDuAn}>
                {than}
              </div>
            );
          })}
        </div>
        <PhanTrang goc={goc} trang={trang} soTrang={soTrang} neo="ds-du-an" />
      </section>
      {/* Mở chi tiết rồi bấm Back: về đúng bộ lọc, trang (nằm trong URL) và vị trí cuộn đã xem — lưu khi rời trang, khôi phục khi
          quay lại bằng Back/Forward (lưới ảnh giữ chỗ bằng aspect-ratio nên chiều cao trang đã ổn định ở thời điểm này). */}
      <script
        dangerouslySetInnerHTML={{
          __html:
            '(function(){var k="skv-cuon:"+location.pathname+location.search;try{var n=performance.getEntriesByType("navigation")[0];var y=sessionStorage.getItem(k);if(y!==null&&n&&n.type==="back_forward"){history.scrollRestoration="manual";scrollTo(0,+y)}}catch(e){}addEventListener("pagehide",function(){try{sessionStorage.setItem(k,String(scrollY))}catch(e){}})})()',
        }}
      />
    </main>
      </>
  );
}
