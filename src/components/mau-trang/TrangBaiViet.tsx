import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { lamSachHtml } from "@/lib/lamSachHtml";
import { absolute } from "@/lib/site";

import { idsCua, laySanPhamCongKhai, layPayload, ngayVN, TheSanPham, type AnhCongKhai, type Ref } from "./chung";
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
  const idsCm = idsCua(b.chuyenMuc);
  const idsTep = idsCua(b.tepDinhKem);
  const idsSp = idsCua(b.sanPhamLienQuan);
  const [cmR, tepR, spR] = await Promise.all([
    idsCm.length ? payload.find({ collection: "chuyen-muc", where: { id: { in: idsCm } }, limit: 10, depth: 0, overrideAccess: false, select: { ten: true, slug: true } }) : null,
    idsTep.length ? payload.find({ collection: "tai-lieu", where: { id: { in: idsTep } }, limit: 50, depth: 1, overrideAccess: false, select: { ten: true, file: true } }) : null,
    idsSp.length ? laySanPhamCongKhai({ id: { in: idsSp } }, 12) : null,
  ]);
  const cm = (cmR?.docs ?? []) as unknown as { id: number | string; ten: string; slug: string }[];
  const tep = ((tepR?.docs ?? []) as unknown as { id: number | string; ten: string; file?: { url?: string | null } | null }[]).filter((t) => t.file && typeof t.file === "object" && t.file.url);
  const sp = spR?.docs ?? [];
  const anh = b.anhDaiDien && typeof b.anhDaiDien === "object" ? (b.anhDaiDien as AnhCongKhai) : null;
  const noiDung = b.noiDung ? lamSachHtml(b.noiDung).html : "";
  const url = absolute(duongDanChuan(b.slug));

  return (
    <main className="container">
      <JsonLd
        nodes={[
          {
            "@type": "BlogPosting",
            "@id": `${url}#bai`,
            headline: b.tieuDe,
            url,
            mainEntityOfPage: url,
            ...(b.ngayDang ? { datePublished: b.ngayDang } : {}),
            ...(b.ngaySua || b.ngayDang ? { dateModified: b.ngaySua || b.ngayDang } : {}),
            ...(anh?.url ? { image: absolute(anh.url) } : {}),
            ...(b.tomTat ? { description: b.tomTat } : {}),
            author: { "@type": "Organization", name: "SKV Lighting", url: absolute("/") },
            publisher: { "@type": "Organization", name: "SKV Lighting", url: absolute("/") },
          },
        ]}
      />
      <article className="container-narrow section-sm" style={{ paddingInline: 0 }}>
        <nav aria-label="Vị trí trang">
          <ol className="breadcrumb">
            <li>
              <Link href="/">Trang chủ</Link>
            </li>
            <li>
              <Link href="/tin-tuc/">Tin tức</Link>
            </li>
            {cm[0] ? (
              <li>
                <a href={duongDanChuan(cm[0].slug)}>{cm[0].ten}</a>
              </li>
            ) : null}
          </ol>
        </nav>
        <h1 className={s.tenSp}>{b.tieuDe}</h1>
        <p className="muted small" style={{ marginTop: 8 }}>
          {b.ngayDang ? (
            <>
              Đăng ngày <time dateTime={b.ngayDang}>{ngayVN(b.ngayDang)}</time>
            </>
          ) : null}
          {cm.length ? (
            <>
              {b.ngayDang ? " · " : ""}
              {cm.map((c, i) => (
                <span key={c.id}>
                  {i ? ", " : ""}
                  <a href={duongDanChuan(c.slug)}>{c.ten}</a>
                </span>
              ))}
            </>
          ) : null}
        </p>
        {anh?.url ? (
          <p style={{ marginTop: 24 }}>
            <img src={anh.url} alt={anh.alt || ""} style={{ width: "100%", height: "auto", borderRadius: 12 }} decoding="async" />
          </p>
        ) : null}
        {noiDung ? <div className="prose" data-van="noi-dung-bai" style={{ marginTop: 24 }} dangerouslySetInnerHTML={{ __html: noiDung }} /> : null}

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
      </article>

      {sp.length ? (
        <section className={`${s.khoi} section-sm`} aria-labelledby="sp-lien-quan">
          <h2 id="sp-lien-quan">Sản phẩm liên quan</h2>
          <div className={s.luoi}>
            {sp.map((x) => (
              <TheSanPham key={x.id} sp={x} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
