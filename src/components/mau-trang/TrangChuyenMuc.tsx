import { notFound } from "next/navigation";

import { JsonLd } from "@/components/JsonLd";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { MOI_TRANG, tongSoTrang } from "@/lib/phanTrang";
import { absolute } from "@/lib/site";

import { docDieuHuong, tatCaMuc } from "@/lib/dieuHuong";

import { nhanChuyenMuc } from "@/lib/chuyenMucGon";

import { chuThuong, layBaiCongKhai, layPayload, ngayVN, type AnhCongKhai, type TheBai } from "./chung";
import { DanhSachTrongMuc } from "./DanhSachTrongMuc";
import { KhoiDau, KhungHub, LienHeGon, Mui, PhanTrangG2 } from "@/components/khung-hub/KhungHub";
import { AnhThe, TheTin } from "@/components/khung-hub/TheKhung";

/**
 * Danh sách bài (T068, T069): dùng cho trang chuyên mục (`chuyenMuc` có giá trị) và tuyến cố định /tin-tuc/ (mọi bài).
 * Mã 404 cho ?trang vượt phạm vi do proxy quyết; notFound() ở đây chỉ là lớp phòng thủ khi gọi thẳng.
 * 12/12 theo mẫu g2-tin-tuc.html: khối đầu "Tin tức SKV", một tin nổi bật (ảnh trái, chữ phải), hàng lọc theo chủ đề (liên kết tới trang
 * chuyên mục), các nhóm tin theo chủ đề (tên nhóm + số tin, lưới thẻ Tin), phân trang bằng liên kết, khối Zalo cuối trang.
 * Mẫu có thêm một danh sách chữ "Kiến thức" (bài cũ) — web thật gom mọi bài vào lưới thẻ theo chủ đề nên không dựng riêng.
 */
type CmTin = { id: number | string; ten: string; slug: string };
type CmBai = { id?: number | string; ten?: string; slug?: string };

const anhCua = (bai: TheBai) => (bai.anhDaiDien && typeof bai.anhDaiDien === "object" ? (bai.anhDaiDien as AnhCongKhai) : null);
const cmDau = (bai: TheBai): CmBai | null => {
  const ds = Array.isArray(bai.chuyenMuc) ? (bai.chuyenMuc as unknown[]) : [];
  const x = ds.find((d) => d && typeof d === "object");
  return (x as CmBai) ?? null;
};

export async function DanhSachBai({
  tieuDe,
  moTa,
  goc,
  trang,
  chuyenMuc,
  banner = false,
}: {
  tieuDe: string;
  moTa?: string | null;
  goc: string;
  trang: number;
  chuyenMuc?: number | string;
  /** Trang tổng /tin-tuc/: có tin nổi bật ở trang 1. */
  banner?: boolean;
}) {
  const payload = await layPayload();
  const [r, dh, cmR] = await Promise.all([
    layBaiCongKhai(chuyenMuc !== undefined ? { chuyenMuc: { in: [chuyenMuc] } } : {}, MOI_TRANG, trang),
    docDieuHuong(),
    payload.find({ collection: "chuyen-muc", limit: 20, depth: 0, sort: ["thuTu", "ten"], overrideAccess: false, select: { ten: true, slug: true } }),
  ]);
  // Chuyên mục là mục menu cấp 1 (Giải pháp) thì là trang tổng mục riêng: không nằm dưới Tin tức, giữ khối mục con.
  const laCap1 = tatCaMuc(dh).some((m) => m.href === goc);
  const laTin = !laCap1;
  const soTrang = tongSoTrang(r.tong);
  if (trang < 1 || trang > soTrang) notFound();
  const dsCm = (cmR.docs as unknown as CmTin[]).map((c) => ({ ...c, href: duongDanChuan(c.slug) }));
  // URL của CHÍNH trang danh sách này (kể cả ?trang=N) — cùng quy tắc với canonical và liên kết phân trang (Codex P5-09).
  const url = absolute(goc) + (trang > 1 ? `?trang=${trang}` : "");
  // Trang /tin-tuc/ trang 1: một tin nổi bật, phần còn lại chia nhóm theo chủ đề.
  const coNoiBat = banner && trang === 1 && r.docs.length >= 1;
  const luoi = coNoiBat ? r.docs.slice(1) : r.docs;
  const nb = coNoiBat ? r.docs[0] : null;
  const nbAnh = nb ? anhCua(nb) : null;
  const nbTomTat = nb?.tomTat ? chuThuong(nb.tomTat) : "";
  const nbCm = nb ? cmDau(nb) : null;

  // Nhóm theo chủ đề (chủ đề đầu của bài), giữ thứ tự xuất hiện (mới nhất trước).
  const nhom: { khoa: string; ten: string; ds: TheBai[] }[] = [];
  for (const b of luoi) {
    const c = cmDau(b);
    const khoa = c?.slug ?? "khac";
    let n = nhom.find((x) => x.khoa === khoa);
    if (!n) {
      n = { khoa, ten: c?.ten ? nhanChuyenMuc(c.ten, c.slug) : "Tin khác", ds: [] };
      nhom.push(n);
    }
    n.ds.push(b);
  }
  const lienKetTrang = (k: number) => goc + (k > 1 ? `?trang=${k}` : "") + "#ds";
  const muc = [
    { ten: "Trang chủ", href: "/" },
    ...(laTin && chuyenMuc !== undefined ? [{ ten: "Tin tức", href: "/tin-tuc/" }] : []),
    { ten: tieuDe },
  ];

  return (
    <KhungHub trang="tin">
      <JsonLd
        nodes={[
          {
            "@type": "CollectionPage",
            "@id": `${url}#danh-sach`,
            name: tieuDe,
            url,
            mainEntity: {
              "@type": "ItemList",
              numberOfItems: r.tong,
              itemListElement: r.docs.map((x, i) => ({ "@type": "ListItem", position: (trang - 1) * MOI_TRANG + i + 1, url: absolute(duongDanChuan(x.slug)), name: x.tieuDe })),
            },
          },
        ]}
      />
      <KhoiDau muc={muc} tieuDe={tieuDe} dan={moTa} />
      {trang === 1 && laCap1 ? (
        <section className="khoi sang">
          <DanhSachTrongMuc href={goc} tieuDe={goc === "/giai-phap/" ? "Giải pháp theo ứng dụng" : "Trong mục này"} />
        </section>
      ) : null}
      <section className="khoi sang" aria-label="Danh sách tin" data-trong="">
        {nb ? (
          <a className="tin-noi" href={duongDanChuan(nb.slug)} data-hien="">
            <div className="khung">{nbAnh?.url ? <AnhThe src={nbAnh.url} alt={nb.tieuDe.trim()} sizes="(min-width: 1100px) 640px, 92vw" som /> : null}</div>
            <div className="chu">
              <p className="phu">
                {nb.ngayDang ? ngayVN(nb.ngayDang) : null}
                {nb.ngayDang && nbCm?.ten ? " · " : null}
                {nbCm?.ten ? nhanChuyenMuc(nbCm.ten, nbCm.slug) : null}
              </p>
              <h2>{nb.tieuDe.trim()}</h2>
              {nbTomTat ? <p className="dan">{nbTomTat.length > 220 ? nbTomTat.slice(0, 217).trimEnd() + "…" : nbTomTat}</p> : null}
              <span className="nut-vien">
                Đọc tin <Mui />
              </span>
            </div>
          </a>
        ) : null}
        {laTin && dsCm.length ? (
          <div className="loc" role="group" aria-label="Lọc theo chủ đề">
            {[{ id: "tat-ca", ten: "Tất cả", slug: "", href: "/tin-tuc/" }, ...dsCm].map((c) => (
              <a key={c.href} href={`${c.href}#ds`} aria-current={c.href === goc ? "page" : undefined}>
                {c.slug ? nhanChuyenMuc(c.ten, c.slug) : c.ten}
              </a>
            ))}
          </div>
        ) : null}
        <div id="ds">
          {!r.tong ? <p className="ket-qua-loc">Chưa có bài viết.</p> : null}
          {nhom.map((n) => (
            <div className="hub-tin" data-cd={n.khoa} key={n.khoa}>
              <div className="dau-hub">
                <h2>{n.ten}</h2>
                <span className="so">{n.ds.length} tin</span>
              </div>
              <div className="luoi-the">
                {n.ds.map((b, i) => {
                  const a = anhCua(b);
                  return <TheTin key={b.id} i={i} cd={n.khoa} href={duongDanChuan(b.slug)} anhUrl={a?.url} alt={b.tieuDe.trim()} ngay={ngayVN(b.ngayDang)} ngayIso={b.ngayDang} tieuDe={b.tieuDe.trim()} />;
                })}
              </div>
            </div>
          ))}
        </div>
        <PhanTrangG2 trang={trang} soTrang={soTrang} lienKet={lienKetTrang} />
      </section>
      <LienHeGon
        tieuDe="Muốn gặp SKV ở triển lãm tới?"
        dan="Nhắn Zalo để hẹn gặp kỹ thuật SKV, xem thiết bị chạy thật tại gian hàng hoặc showroom."
        ds={["Thiết bị bạn muốn xem", "Thời gian dự kiến ghé gian hàng", "Công trình đang chuẩn bị (nếu có)"]}
        nut="Nhắn Zalo cho SKV"
      />
    </KhungHub>
  );
}

/** Mẫu trang chuyên mục (T068). */
export async function TrangChuyenMuc({ doc, trang = 1 }: { doc: Record<string, unknown>; trang?: number }) {
  const c = doc as unknown as { id: number | string; ten: string; slug: string; moTa?: string | null };
  return <DanhSachBai tieuDe={c.ten} moTa={c.moTa} goc={duongDanChuan(c.slug)} trang={trang} chuyenMuc={c.id} />;
}
