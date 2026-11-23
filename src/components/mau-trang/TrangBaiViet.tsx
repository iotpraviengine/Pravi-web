import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { thamChieuToChuc } from "@/lib/duLieuCauTruc";
import { docDieuHuong, tatCaMuc } from "@/lib/dieuHuong";
import type { CauHoi } from "@/fields/xacMinh";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { lamSachHtml } from "@/lib/lamSachHtml";
import { chuanHoaNoiDungCu } from "@/lib/noiDungCu";
import { absolute } from "@/lib/site";
import { taoSlug } from "@/lib/taoSlug";

import { chuThuong, idsCua, layBaiCongKhai, laySanPhamCongKhai, layPayload, ngayVN, NHAN_LOAI_BAI, TheBaiViet, TheSanPham, type AnhCongKhai, type Ref } from "./chung";
import { KhoiHoiDap } from "./KhoiHoiDap";
import { MoRong } from "./MoRong";
import s from "./mau-trang.module.css";

type Bai = {
  id: number | string;
  tieuDe: string;
  slug: string;
  ngayDang?: string | null;
  ngaySua?: string | null;
  tomTat?: string | null;
  noiDung?: string | null;
  anhDaiDien?: unknown;
  chuyenMuc?: Ref[] | null;
  mucChinh?: Ref;
  loaiBai?: string | null;
  nguoiViet?: string | null;
  kyThuatDuyet?: string | null;
  ngayCapNhatNoiDung?: string | null;
  tepDinhKem?: Ref[] | null;
  sanPhamLienQuan?: Ref[] | null;
};

/**
 * Mẫu trang bài viết (T068). Nội dung đọc từ phiên bản đã xuất bản proxy xác thực; mọi dữ liệu LIÊN QUAN (chuyên mục, tệp
 * đính kèm, sản phẩm) đọc lại với quyền KHÁCH — bản nháp hay tài liệu trong thùng rác không lọt ra trang.
 * Khối "Sản phẩm liên quan" ẩn khi trống.
 */
export async function TrangBaiViet({ doc }: { doc: Record<string, unknown> }) {
  const b = doc as unknown as Bai;
  const payload = await layPayload();
  // Mục hiển thị chính đứng đầu (T114): breadcrumb theo nó; chưa chọn thì theo chuyên mục đầu như trước.
  const idsCm = [...new Set([...idsCua([b.mucChinh]), ...idsCua(b.chuyenMuc)])];
  const idsTep = idsCua(b.tepDinhKem);
  const idsSp = idsCua(b.sanPhamLienQuan);
  const [cmR, tepR, spR] = await Promise.all([
    idsCm.length ? payload.find({ collection: "chuyen-muc", where: { id: { in: idsCm } }, limit: 10, depth: 0, overrideAccess: false, select: { ten: true, slug: true } }) : null,
    idsTep.length ? payload.find({ collection: "tai-lieu", where: { id: { in: idsTep } }, limit: 50, depth: 1, overrideAccess: false, select: { ten: true, file: true } }) : null,
    idsSp.length ? laySanPhamCongKhai({ id: { in: idsSp } }, 12) : null,
  ]);
  const cm0 = (cmR?.docs ?? []) as unknown as { id: number | string; ten: string; slug: string }[];
  const cm = idsCm.map((id) => cm0.find((c) => String(c.id) === String(id))).filter((c): c is (typeof cm0)[number] => Boolean(c));
  // Mục là mục menu cấp 1 (Giải pháp) thì không nằm dưới "Tin tức".
  const dh = await docDieuHuong();
  const cap1 = cm[0] ? tatCaMuc(dh).some((m) => m.href === duongDanChuan(cm[0].slug)) : false;
  const laTin = !b.loaiBai || ["tin-tuc", "doi-ngoai", "su-kien", "noi-bo"].includes(b.loaiBai);
  const tep = ((tepR?.docs ?? []) as unknown as { id: number | string; ten: string; file?: { url?: string | null } | null }[]).filter((t) => t.file && typeof t.file === "object" && t.file.url);
  const sp = spR?.docs ?? [];
  const anh = b.anhDaiDien && typeof b.anhDaiDien === "object" ? (b.anhDaiDien as AnhCongKhai) : null;
  // Bài theo luxwave.vn (sếp chốt 21/11): mỗi H2 có neo để làm mục lục "Trên trang" ở cột phải (máy tính).
  const mucLuc: { id: string; ten: string }[] = [];
  // 23/11: dựng đoạn kiểu WordPress, bỏ link thô / dòng rao / "Xem nhiều hơn"; giữ bảng, cấp tiêu đề, video (tắt tự phát).
  const htmlSach = b.noiDung ? chuanHoaNoiDungCu(lamSachHtml(b.noiDung).html, { layDoanDau: false, haCap: false, giuVideo: true }).html : "";
  // Fable X-08: giữ id sẵn có (link chia sẻ #ftoc-heading-… vẫn nhảy đúng); id mới không trùng bất kỳ id nào trong bài.
  const daDung = new Set<string>([...htmlSach.matchAll(/\sid="([^"]+)"/gi)].map((m) => m[1]));
  const noiDung = htmlSach.replace(/<h2(\s[^>]*)?>([\s\S]*?)<\/h2>/gi, (_m, thuocTinh: string | undefined, ben: string) => {
    // Fable X-02: chữ mục lục giải mã thực thể (&amp; → &) trước khi hiện và trước khi tạo neo.
    const ten = chuThuong(ben);
    const idCu = (thuocTinh ?? "").match(/\sid="([^"]+)"/i)?.[1];
    let id = idCu;
    if (!id) {
      id = taoSlug(ten) || `muc-${mucLuc.length + 1}`;
      while (daDung.has(id)) id += "-2";
      daDung.add(id);
    }
    if (ten) mucLuc.push({ id, ten });
    return idCu ? `<h2${thuocTinh}>${ben}</h2>` : `<h2${thuocTinh ?? ""} id="${id}">${ben}</h2>`;
  });
  const phutDoc = Math.max(1, Math.round(noiDung.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length / 220));
  const lienQuan = cm[0] ? await layBaiCongKhai({ and: [{ chuyenMuc: { in: [cm[0].id] } }, { id: { not_equals: b.id } }] }, 3) : null;
  const tomTatSach = b.tomTat ? chuThuong(b.tomTat) : "";
  const url = absolute(duongDanChuan(b.slug));

  return (
    <main className={`container ${s.baiMain}`}>
      <JsonLd
        nodes={[
          {
            // Sườn "Cho máy đọc": NewsArticle cho tin thật; Article cho kiến thức, so sánh, bài dự án.
            "@type": laTin ? "NewsArticle" : "Article",
            "@id": `${url}#bai`,
            headline: b.tieuDe,
            url,
            mainEntityOfPage: url,
            ...(b.ngayDang ? { datePublished: b.ngayDang } : {}),
            ...(b.ngayCapNhatNoiDung || b.ngaySua || b.ngayDang ? { dateModified: b.ngayCapNhatNoiDung || b.ngaySua || b.ngayDang } : {}),
            ...(anh?.url ? { image: absolute(anh.url) } : {}),
            ...(b.tomTat ? { description: b.tomTat } : {}),
            author: b.nguoiViet ? { "@type": "Person", name: b.nguoiViet } : thamChieuToChuc,
            publisher: thamChieuToChuc,
          },
        ]}
      />
      {/* Đầu bài nền tối theo luxwave.vn: nhãn loại · tiêu đề · đoạn dẫn · ngày, cập nhật, thời gian đọc, người viết. */}
      <nav aria-label="Vị trí trang" className={s.baiViTri}>
        <ol className="breadcrumb">
          <li>
            <Link href="/" prefetch={false}>Trang chủ</Link>
          </li>
          {cap1 ? null : (
            <li>
              <Link href="/tin-tuc/">Tin tức</Link>
            </li>
          )}
          {cm[0] ? (
            <li>
              <a href={duongDanChuan(cm[0].slug)}>{cm[0].ten}</a>
            </li>
          ) : null}
        </ol>
      </nav>
      <article>
      <header className={s.baiDau}>
        <h1 className={s.baiTieuDe}>{b.tieuDe}</h1>
        {tomTatSach ? <p className={s.baiDan}>{tomTatSach}</p> : null}
        {/* Loại bài nằm trong dòng ngày giờ, không làm nhãn chữ hoa trên tiêu đề (/impeccable cấm eyebrow, rà 21/11). */}
        <p className={s.baiMeta}>
          <span>{NHAN_LOAI_BAI[b.loaiBai ?? "tin-tuc"] ?? cm[0]?.ten ?? "Tin tức"}</span>
          {b.ngayDang ? <time dateTime={b.ngayDang}>{ngayVN(b.ngayDang)}</time> : null}
          {b.ngayCapNhatNoiDung ? <span>cập nhật {ngayVN(b.ngayCapNhatNoiDung)}</span> : null}
          {noiDung ? <span>{phutDoc} phút đọc</span> : null}
          {b.nguoiViet ? <span data-tac-gia="">Người viết: {b.nguoiViet}</span> : null}
          {b.kyThuatDuyet ? <span>Kỹ thuật duyệt: {b.kyThuatDuyet}</span> : null}
        </p>
      </header>

      <div className={s.baiKhung}>
        <div className={s.baiThan}>
          {/* Fable X-09: điện thoại không có cột mục lục → khối gập "Trên trang" (chạy khi tắt JS). */}
          {mucLuc.length > 1 ? (
            <details className={s.baiMucLucNho}>
              <summary>Trên trang ({mucLuc.length} mục)</summary>
              <ol>
                {mucLuc.map((m) => (
                  <li key={m.id}>
                    <a href={`#${m.id}`}>{m.ten}</a>
                  </li>
                ))}
              </ol>
            </details>
          ) : null}
          {anh?.url ? (
            <p className={s.baiAnh}>
              <img src={anh.url} alt={anh.alt || ""} decoding="async" />
            </p>
          ) : null}
          {noiDung ? (
            <MoRong thuGonDuoc={false}>
              <div className="prose" data-van="noi-dung-bai" dangerouslySetInnerHTML={{ __html: noiDung }} />
            </MoRong>
          ) : null}

          {tep.length ? (
            <section className={s.khoi} aria-labelledby="tep-dinh-kem">
              <h2 id="tep-dinh-kem">Tài liệu tải về</h2>
              <ul className={s.dsTaiLieu}>
                {tep.map((t) => (
                  <li key={t.id}>
                    <a href={t.file!.url!}>{t.ten} (PDF)</a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {cm.length > 1 ? (
            <p className={s.baiChuyenMuc} aria-label="Chuyên mục">
              {cm.map((c) => (
                <a key={c.id} href={duongDanChuan(c.slug)}>
                  {c.ten}
                </a>
              ))}
            </p>
          ) : null}
          <p className={s.baiCta}>
            Cần tư vấn cấu hình cho dự án? <a href={`/bao-gia/?nguon=${encodeURIComponent(b.slug)}`}>Nhận báo giá →</a>
          </p>
        </div>
        {mucLuc.length > 1 ? (
          <aside className={s.baiMucLuc} aria-label="Trên trang">
            <p>Trên trang</p>
            <ol>
              {mucLuc.map((m) => (
                <li key={m.id}>
                  <a href={`#${m.id}`}>{m.ten}</a>
                </li>
              ))}
            </ol>
          </aside>
        ) : null}
      </div>
      </article>

      {sp.length ? (
        <section className={`${s.khoi} section-sm`} aria-labelledby="sp-lien-quan">
          <h2 id="sp-lien-quan">{laTin ? "Sản phẩm nhắc tới" : "Sản phẩm liên quan"}</h2>
          <div className={s.luoi}>
            {sp.map((x) => (
              <TheSanPham key={x.id} sp={x} />
            ))}
          </div>
        </section>
      ) : null}
      <KhoiHoiDap ds={(doc as { hoiDap?: CauHoi[] | null }).hoiDap} />
      {lienQuan?.docs.length ? (
        <section className={`${s.khoi} section-sm ${s.dai}`} aria-labelledby="bai-lien-quan">
          <h2 id="bai-lien-quan">Bài liên quan</h2>
          <div className={s.luoiBai}>
            {lienQuan.docs.map((x) => (
              <TheBaiViet key={x.id} bai={x} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
