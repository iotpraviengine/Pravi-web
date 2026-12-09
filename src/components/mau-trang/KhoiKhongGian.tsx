import { AnhWp, KHUNG_THE, NGUONG_THE } from "@/components/AnhWp";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { demSanPham, type docCayNhom } from "@/lib/cayNhom";
import { dinhDangSo } from "@/lib/dinhDangSo";
import type { KhongGianGiaiPhap } from "@/lib/heThongKhongGian";

import { anhDau, idCua, laySanPhamCongKhai, layPayload, ngayVN, type TheBai, type TheSp } from "./chung";
import { anhBiaCongTrinh, dichCongTrinh, NHAN_KHONG_GIAN, type AnhAlbumCt, type CongTrinhCongKhai } from "./TrangCongTrinh";
import { tieuDeGon } from "./TrangGiaiPhapTong";
import k from "./khong-gian.module.css";
import s from "./mau-trang.module.css";

/**
 * Trang giải pháp theo không gian (09/12, src/lib/heThongKhongGian.ts): ba phần khách cần khi bấm một ô không gian ở trang
 * chủ — thiết bị để màn chạy được, dự án SKV đã làm ở không gian đó, bài viết về không gian đó — và hàng mục lục nhảy nhanh.
 * Dữ liệu đọc một lần ở `docKhongGian` (số trên mục lục khớp số ở từng khối). Phần nào không có dữ liệu thì không hiện.
 */
const SO_DU_AN = 6;
const SO_BAI = 6;
const SO_SP = 4;

type Cay = Awaited<ReturnType<typeof docCayNhom>>;
type CtThe = CongTrinhCongKhai & { album?: AnhAlbumCt[] | null; anh?: unknown; anhDaiDien?: unknown };

export async function docKhongGian(kg: KhongGianGiaiPhap, cay: Cay, spIds: number[], coDanhSach: boolean) {
  const payload = await layPayload();
  const nhomTheoSlug = new Map([...cay.theoId.values()].map((x) => [x.slug, x]));
  const [heThong, ctR, tatCaCt] = await Promise.all([
    Promise.all(
      kg.heThong.map(async (b0) => {
        // Bước màn LED dẫn xuống danh sách sản phẩm phía trên chỉ khi trang có danh sách đó.
        const b = { ...b0, neo: Boolean(b0.neo && coDanhSach) };
        const nhom = nhomTheoSlug.get(b.nhom);
        const [so, spR] = await Promise.all([
          nhom ? demSanPham(payload, cay, nhom.id) : Promise.resolve(0),
          b.sp?.length && !b.neo ? laySanPhamCongKhai({ slug: { in: b.sp } }, b.sp.length, 1) : Promise.resolve({ docs: [] as TheSp[], tong: 0 }),
        ]);
        // Giữ thứ tự model như cấu hình (nhỏ → lớn), bỏ model không còn xuất bản.
        const sp = (b.sp ?? []).map((x) => spR.docs.find((d) => d.slug === x)).filter((x): x is TheSp => Boolean(x)).slice(0, SO_SP);
        return { ...b, href: nhom ? duongDanChuan(nhom.slug) : null, so, sp };
      }),
    ),
    payload.find({
      collection: "cong-trinh",
      where: { loaiKhongGian: { in: kg.khongGian } },
      limit: SO_DU_AN,
      sort: ["-ngay", "-id"],
      depth: 1,
      overrideAccess: false,
      select: { ten: true, diaDiem: true, loaiKhongGian: true, nam: true, anh: true, anhDaiDien: true, album: true, slug: true, baiViet: true },
    }),
    // Bài dự án của mọi công trình: không lặp ở phần bài viết (đã có ở phần dự án hoặc trang Dự án).
    payload.find({ collection: "cong-trinh", limit: 0, pagination: false, depth: 0, overrideAccess: false, select: { baiViet: true } }),
  ]);

  const ctDs = ctR.docs as unknown as CtThe[];
  const idsBai = ctDs.map((c) => idCua(c.baiViet as never)).filter((x): x is number | string => x !== null && x !== undefined);
  const baiR = idsBai.length ? await payload.find({ collection: "bai-viet", where: { id: { in: idsBai } }, limit: idsBai.length, depth: 0, overrideAccess: false, select: { slug: true } }) : null;
  const baiSong = new Map(((baiR?.docs ?? []) as unknown as { id: number | string; slug: string }[]).map((b) => [String(b.id), b.slug]));
  const duAn = ctDs.map((c) => ({ c, dich: dichCongTrinh(c, baiSong), anh: anhBiaCongTrinh(c) }));

  // Bài viết: tên bài có cụm từ của không gian (bài giải pháp, tin, hướng dẫn), trừ bài dự án và tin nội bộ / đối ngoại.
  // Ít hơn số thẻ thì thêm bài gắn các sản phẩm của trang (cùng nguồn với khối "Bài viết về …" cũ).
  const boBai = (tatCaCt.docs as unknown as { baiViet?: unknown }[]).map((c) => idCua(c.baiViet as never)).filter((x): x is number | string => x !== null && x !== undefined);
  const chung = [{ loaiBai: { not_in: ["du-an", "noi-bo", "doi-ngoai"] } }, ...(boBai.length ? [{ id: { not_in: boBai } }] : [])];
  const chonBai = { tieuDe: true, slug: true, ngayDang: true, tomTat: true, anhDaiDien: true, loaiBai: true } as const;
  const baiKw = kg.tuKhoa.length
    ? await payload.find({
        collection: "bai-viet",
        where: { and: [{ or: kg.tuKhoa.map((t) => ({ tieuDe: { contains: t } })) }, ...chung] } as never,
        limit: SO_BAI,
        sort: ["-ngayDang", "-id"],
        depth: 1,
        overrideAccess: false,
        select: chonBai,
      })
    : null;
  let bai = (baiKw?.docs ?? []) as unknown as TheBai[];
  let tongBai = baiKw?.totalDocs ?? 0;
  if (bai.length < SO_BAI && spIds.length) {
    const da = bai.map((b) => b.id);
    const them = await payload.find({
      collection: "bai-viet",
      where: { and: [{ sanPhamLienQuan: { in: spIds } }, ...chung, ...(da.length ? [{ id: { not_in: da } }] : [])] } as never,
      limit: SO_BAI - bai.length,
      sort: ["-ngayDang", "-id"],
      depth: 1,
      overrideAccess: false,
      select: chonBai,
    });
    bai = [...bai, ...(them.docs as unknown as TheBai[])];
    tongBai += them.totalDocs;
  }

  return {
    heThong: heThong.filter((b) => b.href || b.sp.length),
    duAn: { ds: duAn, tong: ctR.totalDocs },
    bai: { ds: bai, tong: tongBai, xemThem: baiKw && baiKw.totalDocs > bai.length ? `/tim-kiem/?q=${encodeURIComponent(kg.tuKhoa[0])}&loai=bai-viet` : null },
  };
}

type DuLieu = Awaited<ReturnType<typeof docKhongGian>>;

/**
 * Câu mở đầu khi trang chưa có văn đã duyệt (3 trang mới 09/12, Mạnh: "dựa vào dữ liệu"): chỉ dựng từ dữ kiện có trong CSDL —
 * số công trình cùng loại không gian và tên nơi lắp của các công trình mới nhất. Không có công trình thì không có câu.
 */
export function moDauKhongGian(d: DuLieu, loai: string): string | null {
  if (!d.duAn.tong) return null;
  const noi = [...new Set(d.duAn.ds.map(({ c }) => (c.diaDiem ?? "").split(",")[0].trim()).filter(Boolean))].slice(0, 3);
  const nhan = NHAN_KHONG_GIAN[loai]?.toLowerCase() ?? "";
  const nhu = noi.length ? `, như ${noi.length > 1 ? `${noi.slice(0, -1).join(", ")} và ${noi[noi.length - 1]}` : noi[0]}` : "";
  return `SKV đã làm ${dinhDangSo(d.duAn.tong)} công trình ${nhan}${nhu}. Trang này gom thiết bị cần cho một hệ màn LED, các dự án đã làm và bài viết liên quan.`;
}

/** Hàng "Trên trang này" ngay dưới đầu trang: khách thấy ngay trang có những gì và nhảy tới phần mình cần. */
export function MucLucKhongGian({ d, soSp }: { d: DuLieu; soSp: number }) {
  const muc = [
    soSp ? { href: "#san-pham", nhan: "Màn hình LED", so: soSp } : null,
    d.heThong.length ? { href: "#thiet-bi", nhan: "Thiết bị đi kèm", so: null } : null,
    d.duAn.ds.length ? { href: "#du-an", nhan: "Dự án đã làm", so: d.duAn.tong } : null,
    d.bai.ds.length ? { href: "#bai-viet", nhan: "Bài viết", so: d.bai.tong } : null,
  ].filter((x): x is { href: string; nhan: string; so: number | null } => x !== null);
  if (muc.length < 2) return null;
  return (
    <nav className={k.mucLuc} aria-label="Trên trang này">
      <ul>
        {muc.map((m) => (
          <li key={m.href}>
            <a href={m.href}>
              {m.nhan}
              {m.so ? <span>{dinhDangSo(m.so)}</span> : null}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Chuỗi thiết bị: mỗi bước là một loại thiết bị, vai trò một dòng, vài model đã nêu trong cấu hình, liên kết cả nhóm. */
export function KhoiHeThong({ d, tenKhongGian }: { d: DuLieu; tenKhongGian: string }) {
  if (!d.heThong.length) return null;
  return (
    <section id="thiet-bi" className={`${s.khoiLon} ${k.khoi}`} aria-labelledby="tieu-de-thiet-bi">
      <h2 id="tieu-de-thiet-bi" className={s.tieuDeKhoi}>
        Thiết bị cho một hệ {tenKhongGian}
      </h2>
      <p className={s.dongDan}>
        {d.heThong.some((b) => b.nhom.startsWith("man-hinh-led")) ? "Một màn LED chạy được cần đủ các thiết bị dưới đây." : "Các thiết bị thường dùng cùng nhau."} {d.heThong.some((b) => b.sp.length) ? "Model lấy từ cấu hình điển hình và các công trình SKV đã lắp; số lượng, dòng máy chốt sau khảo sát." : "Dòng máy và số lượng SKV chọn sau khảo sát."}
      </p>
      <ol className={k.buoc}>
        {d.heThong.map((b, i) => {
            const anh = b.sp.map((x) => anhDau(x.anh));
            return (
              <li key={b.ten + i} className={k.mot}>
                <div className={k.dauBuoc}>
                  <span className={k.so} aria-hidden="true">
                    {i + 1}
                  </span>
                  <div className={k.chuBuoc}>
                    <h3>
                      {b.ten}
                      {b.khi ? <span className={k.khi}>{b.khi}</span> : null}
                    </h3>
                    <p>{b.vaiTro}</p>
                  </div>
                  {b.neo ? (
                    <a className={k.lienKet} href="#san-pham">
                      Xem các mẫu ở trên <span aria-hidden="true">↑</span>
                    </a>
                  ) : b.href ? (
                    <a className={k.lienKet} href={b.href}>
                      {b.so ? `Xem ${dinhDangSo(b.so)} sản phẩm` : "Xem nhóm"} <span aria-hidden="true">→</span>
                    </a>
                  ) : null}
                </div>
                {b.sp.length ? (
                  <ul className={k.dai}>
                    {b.sp.map((x, j) => (
                      <li key={x.id}>
                        <a className={k.sp} href={duongDanChuan(x.slug)}>
                          <span className={k.spAnh}>{anh[j]?.url ? <AnhWp src={anh[j]!.url} alt="" sizes="(min-width: 1040px) 200px, (min-width: 640px) 22vw, 40vw" /> : null}</span>
                          <span className={k.spTen}>{x.ten}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            );
          })}
      </ol>
    </section>
  );
}

/** Dự án SKV đã làm ở không gian này: thẻ ảnh 16:9 hiện trọn ảnh, không cắt (Mạnh 09/12), dẫn tới danh sách đã lọc. */
export async function KhoiDuAnKhongGian({ d, loai }: { d: DuLieu; loai: string }) {
  if (!d.duAn.ds.length) return null;
  const nhan = NHAN_KHONG_GIAN[loai]?.toLowerCase() ?? "";
  return (
    <section id="du-an" className={`${s.khoiLon} ${k.khoi}`} aria-labelledby="tieu-de-du-an">
      <div className={s.dauKhoi}>
        <h2 id="tieu-de-du-an" className={s.tieuDeKhoi}>
          Dự án SKV đã làm
        </h2>
        <a className={s.xemTatCa} href={`/cong-trinh/?khong-gian=${loai}`}>
          {d.duAn.tong > d.duAn.ds.length ? `Xem tất cả ${dinhDangSo(d.duAn.tong)} dự án ${nhan}` : `Dự án ${nhan}`} <span aria-hidden="true">→</span>
        </a>
      </div>
      <ul className={k.luoiDuAn}>
        {d.duAn.ds.map(({ c, dich, anh }) => {
          const than = (
            <>
              <span className={k.anh}>{anh ? <AnhWp src={anh.url} alt="" khung={KHUNG_THE} nguong={0.995} sizes="(min-width: 1040px) 400px, (min-width: 640px) 46vw, 112px" /> : null}</span>
              <span className={k.chu}>
                <span className={k.ten}>{c.ten}</span>
                {[c.diaDiem, c.nam].filter(Boolean).length ? <span className={k.phu}>{[c.diaDiem, c.nam].filter(Boolean).join(" · ")}</span> : null}
              </span>
            </>
          );
          return (
            <li key={c.id}>
              {dich ? (
                <a className={k.the} href={dich}>
                  {than}
                </a>
              ) : (
                <div className={k.the}>{than}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Bài viết về không gian: bài giải pháp, tin, hướng dẫn — thẻ 16:9 như các thẻ bài khác của site. */
export async function KhoiBaiKhongGian({ d, tenKhongGian }: { d: DuLieu; tenKhongGian: string }) {
  if (!d.bai.ds.length) return null;
  return (
    <section id="bai-viet" className={`${s.khoiLon} ${k.khoi}`} aria-labelledby="tieu-de-bai-viet">
      <div className={s.dauKhoi}>
        <h2 id="tieu-de-bai-viet" className={s.tieuDeKhoi}>
          Bài viết về {tenKhongGian}
        </h2>
        {d.bai.xemThem ? (
          <a className={s.xemTatCa} href={d.bai.xemThem}>
            Xem thêm bài viết <span aria-hidden="true">→</span>
          </a>
        ) : null}
      </div>
      <ul className={k.luoiDuAn}>
        {d.bai.ds.map((b) => {
          const a = b.anhDaiDien && typeof b.anhDaiDien === "object" ? (b.anhDaiDien as { url?: string | null }) : null;
          return (
            <li key={b.id}>
              <a className={k.the} href={duongDanChuan(b.slug)}>
                <span className={k.anh}>{a?.url ? <AnhWp src={a.url} alt="" khung={KHUNG_THE} nguong={NGUONG_THE} sizes="(min-width: 1040px) 400px, (min-width: 640px) 46vw, 112px" /> : null}</span>
                <span className={k.chu}>
                  <span className={k.ten}>{tieuDeGon(b.tieuDe)}</span>
                  {b.ngayDang ? (
                    <time className={k.phu} dateTime={b.ngayDang}>
                      {ngayVN(b.ngayDang)}
                    </time>
                  ) : null}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
