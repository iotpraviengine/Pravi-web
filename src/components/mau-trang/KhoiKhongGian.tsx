import type { CSSProperties } from "react";

import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { demSanPham, type docCayNhom } from "@/lib/cayNhom";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { KHONG_GIAN_GIAI_PHAP, type KhongGianGiaiPhap } from "@/lib/heThongKhongGian";
import { cauHoiCongKhai, type CauHoi } from "@/fields/xacMinh";

import { JsonLd } from "@/components/JsonLd";
import { Mui } from "@/components/khung-hub/KhungHub";
import { CHON_CT, TheCongTrinh, type CtThe as CtTheChung } from "@/components/khung-hub/TheCongTrinh";

import { anhDau, idCua, laySanPhamCongKhai, layPayload, type TheSp } from "./chung";
import { anhBiaCongTrinh, dichCongTrinh, NHAN_KHONG_GIAN } from "./TrangCongTrinh";

/**
 * Các khối của trang giải pháp theo không gian, theo mẫu g2-giai-phap-hoi-truong.html (12/12, Mạnh: "giống hệt 8093"):
 * "Nhu cầu" (danh sách đánh số), "Hệ thống" (ô thiết bị đi kèm), "SKV đã làm" (thẻ dự án cùng không gian), "Hỏi trước khi lắp".
 * Dữ liệu đọc một lần ở `docKhongGian` (src/lib/heThongKhongGian.ts). Phần nào không có dữ liệu thì không hiện.
 * Mẫu không có "Trên trang này", "Bài viết về …" nên các hàm cũ cùng tên trả về rỗng (giữ để nơi gọi cũ còn biên dịch).
 */
const SO_DU_AN = 4;
const SO_SP = 4;

type Cay = Awaited<ReturnType<typeof docCayNhom>>;
type CtThe = CtTheChung & { anh?: unknown; anhDaiDien?: unknown };

export async function docKhongGian(kg: KhongGianGiaiPhap, cay: Cay, spIds: number[], coDanhSach: boolean) {
  void spIds;
  const payload = await layPayload();
  const nhomTheoSlug = new Map([...cay.theoId.values()].map((x) => [x.slug, x]));
  const slug = Object.entries(KHONG_GIAN_GIAI_PHAP).find(([, v]) => v === kg)?.[0] ?? "";
  const [heThong, ctR] = await Promise.all([
    Promise.all(
      kg.heThong.map(async (b0) => {
        // Bước màn LED dẫn xuống danh sách sản phẩm phía trên chỉ khi trang có danh sách đó.
        const b = { ...b0, neo: Boolean(b0.neo && coDanhSach) };
        const nhom = nhomTheoSlug.get(b.nhom);
        const [so, spR] = await Promise.all([
          nhom ? demSanPham(payload, cay, nhom.id) : Promise.resolve(0),
          b.sp?.length ? laySanPhamCongKhai({ slug: { in: b.sp } }, b.sp.length, 1) : Promise.resolve({ docs: [] as TheSp[], tong: 0 }),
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
      select: CHON_CT,
    }),
  ]);

  const ctDs = ctR.docs as unknown as CtThe[];
  const idsBai = ctDs.map((c) => idCua(c.baiViet as never)).filter((x): x is number | string => x !== null && x !== undefined);
  const baiR = idsBai.length ? await payload.find({ collection: "bai-viet", where: { id: { in: idsBai } }, limit: idsBai.length, depth: 0, overrideAccess: false, select: { slug: true } }) : null;
  const baiSong = new Map(((baiR?.docs ?? []) as unknown as { id: number | string; slug: string }[]).map((b) => [String(b.id), b.slug]));
  const duAn = ctDs.map((c) => ({ c, dich: dichCongTrinh(c, baiSong), anh: anhBiaCongTrinh(c) }));

  return {
    slug,
    heThong: heThong.filter((b) => b.href || b.sp.length),
    duAn: { ds: duAn, tong: ctR.totalDocs },
    bai: { ds: [] as never[], tong: 0, xemThem: null as string | null },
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

/** Mẫu không có hàng "Trên trang này": không hiện. */
export function MucLucKhongGian(_p: { d: DuLieu; soSp: number }) {
  void _p;
  return null;
}

/** "Nhu cầu" (mẫu .can > .buoc): mỗi cấu hình điển hình đã viết cho không gian là một dòng đánh số 01, 02, 03. */
export function KhoiNhuCau({ cauHinh, tenNgan }: { cauHinh: { ten: string; moTa?: string }[]; tenNgan: string }) {
  if (!cauHinh.length) return null;
  return (
    <section className="khoi trang can" aria-labelledby="nc">
      <div data-hien="">
        <p className="nhan">Nhu cầu</p>
        <h2 id="nc">{tenNgan} dùng màn LED để làm gì</h2>
      </div>
      <ol className="buoc" data-hien="" style={{ "--i": 1 } as CSSProperties}>
        {cauHinh.map((c) => (
          <li key={c.ten}>
            <div>
              <h3>{c.ten}</h3>
              {c.moTa ? <p>{c.moTa}</p> : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** "Hệ thống" (mẫu .he-thong > .o-ht): ô thiết bị đi kèm, mỗi ô số thứ tự, ảnh, tên, một dòng vai trò. */
export function KhoiHeThong({ d, tenKhongGian, tenNgan }: { d: DuLieu; tenKhongGian: string; tenNgan?: string }) {
  if (!d.heThong.length) return null;
  const anhMan = d.duAn.ds.find((x) => x.anh)?.anh;
  return (
    <section className="khoi sang" aria-labelledby="ht">
      <div className="dau-muc" data-hien="">
        <div>
          <p className="nhan">Hệ thống</p>
          <h2 id="ht">Một {tenNgan ? tenNgan.toLocaleLowerCase("vi") : tenKhongGian} gồm những gì</h2>
        </div>
      </div>
      <div className="he-thong">
        <div className="o-ht">
          {d.heThong.map((b, i) => {
            const a = b.sp.length ? anhDau(b.sp.find((x) => anhDau(x.anh))?.anh) : null;
            const hinh = a?.url ?? (b.neo || /^man-hinh-led/.test(b.nhom) ? anhMan?.url : null);
            const dich = b.href ?? (b.sp[0] ? duongDanChuan(b.sp[0].slug) : "/san-pham/");
            return (
              <a key={b.ten + i} data-hien="" style={{ "--i": (i % 2) + 1 } as CSSProperties} href={dich}>
                <span className="so">{String(i + 1).padStart(2, "0")}</span>
                {hinh ? (
                  // eslint-disable-next-line @next/next/no-img-element -- ảnh sản phẩm / công trình tĩnh
                  <img className={`anh-o${a?.url ? " sp" : ""}`} src={hinh} alt={a?.alt || b.ten} loading="lazy" decoding="async" />
                ) : null}
                <h3>{b.ten}</h3>
                <p>
                  {b.vaiTro}
                  {b.khi ? ` (${b.khi.charAt(0).toLocaleLowerCase("vi")}${b.khi.slice(1)})` : ""}
                </p>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** "SKV đã làm" (mẫu: .luoi-the.hai + nút viền "N dự án …"): thẻ dự án cùng không gian, dẫn tới danh sách đã lọc. */
export async function KhoiDuAnKhongGian({ d, loai, tenNgan }: { d: DuLieu; loai: string; tenNgan?: string }) {
  if (!d.duAn.ds.length) return null;
  const nhan = NHAN_KHONG_GIAN[loai]?.toLowerCase() ?? "";
  const ten = tenNgan ?? NHAN_KHONG_GIAN[loai] ?? "";
  return (
    <section className="khoi trang" aria-labelledby="dlq" data-trong="">
      <div className="dau-muc" data-hien="">
        <div>
          <p className="nhan">Dự án {nhan}</p>
          <h2 id="dlq">{ten} SKV đã làm</h2>
        </div>
        <a className="nut-vien" href={`/cong-trinh/?khong-gian=${loai}`}>
          {dinhDangSo(d.duAn.tong)} dự án {nhan} <Mui />
        </a>
      </div>
      <div className="luoi-the hai">
        {d.duAn.ds.map(({ c, dich }, i) => (
          <TheCongTrinh key={c.id} ct={c as CtThe} i={i} dich={dich} />
        ))}
      </div>
    </section>
  );
}

/** Mẫu không có khối bài viết riêng ở trang không gian: không hiện (giữ để nơi gọi cũ còn biên dịch). */
export function KhoiBaiKhongGian(_p: { d: DuLieu; tenKhongGian: string }) {
  void _p;
  return null;
}

/** "Hỏi trước khi lắp" (mẫu .hoi-wrap > .hoi): chỉ câu đã xác minh; FAQPage chỉ cho các câu đang hiện. */
export function KhoiHoiKhongGian({ ds }: { ds: CauHoi[] | null | undefined }) {
  const cau = cauHoiCongKhai(ds);
  if (!cau.length) return null;
  return (
    <section className="khoi sang hoi-wrap" aria-labelledby="hd">
      <JsonLd nodes={[{ "@type": "FAQPage", mainEntity: cau.map((c) => ({ "@type": "Question", name: c.hoi, acceptedAnswer: { "@type": "Answer", text: c.dap } })) }]} />
      <div data-hien="">
        <p className="nhan">Câu hỏi</p>
        <h2 id="hd">Hỏi trước khi lắp</h2>
      </div>
      <div className="hoi" data-hien="" style={{ "--i": 1 } as CSSProperties}>
        {cau.map((c, i) => (
          <details key={c.id ?? i} open={i === 0}>
            <summary>{c.hoi}</summary>
            <p>{c.dap}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
