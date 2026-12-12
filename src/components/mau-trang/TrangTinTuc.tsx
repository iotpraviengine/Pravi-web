import { notFound } from "next/navigation";

import { JsonLd } from "@/components/JsonLd";
import { KhoiDau, KhungHub, LienHeGon, Mui, PhanTrangG2 } from "@/components/khung-hub/KhungHub";
import { AnhThe, TheTin } from "@/components/khung-hub/TheKhung";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { MUC_TIN, phanMucTin, type KhoaMucTin } from "@/lib/mucTin";
import { MOI_TRANG } from "@/lib/phanTrang";
import { absolute } from "@/lib/site";

import { chuThuong, layPayload, ngayVN } from "./chung";

/**
 * /tin-tuc/ (Mạnh 12/12): tin nổi bật to ở đầu, các tin mới khác nhỏ xếp quanh; hàng mục Giải pháp · Hoạt động công ty ·
 * Triển lãm · Kiến thức sản phẩm · Khác. Trang tổng (không ?muc, trang 1): mỗi mục một khối (1 tin lớn + 4 tin nhỏ) và nút
 * "Xem tất cả". Có ?muc=… (hoặc ?trang>1): danh sách đầy đủ của mục, phân trang ?trang=. Mục suy ra lúc hiển thị (lib/mucTin).
 */
// Cùng số bài mỗi trang với proxy (kiểm ?trang theo tổng bài / MOI_TRANG) để không trang nào bị proxy trả 404 nhầm.
const MOI_TRANG_MUC = MOI_TRANG;

type Bai = { id: number; tieuDe: string; slug: string; ngayDang?: string | null; anh?: number | null; muc: KhoaMucTin };
type Anh = { url?: string | null };

async function layDuLieu() {
  const payload = await layPayload();
  const [r, cm] = await Promise.all([
    payload.find({
      collection: "bai-viet",
      limit: 2000,
      depth: 0,
      sort: ["-ngayDang", "-id"],
      overrideAccess: false,
      pagination: false,
      select: { tieuDe: true, slug: true, ngayDang: true, chuyenMuc: true, anhDaiDien: true },
    }),
    payload.find({ collection: "chuyen-muc", limit: 50, depth: 0, overrideAccess: false, select: { slug: true } }),
  ]);
  const slugCm = new Map((cm.docs as unknown as { id: number; slug: string }[]).map((c) => [c.id, c.slug]));
  return (r.docs as unknown as { id: number; tieuDe: string; slug: string; ngayDang?: string; chuyenMuc?: unknown[]; anhDaiDien?: number | null }[]).map(
    (d): Bai => {
      const tieuDe = (d.tieuDe ?? "").trim();
      const cms = (Array.isArray(d.chuyenMuc) ? d.chuyenMuc : []).map((x) => slugCm.get(Number(x)) ?? "").filter(Boolean);
      return { id: d.id, tieuDe, slug: d.slug, ngayDang: d.ngayDang, anh: typeof d.anhDaiDien === "number" ? d.anhDaiDien : null, muc: phanMucTin(tieuDe, cms) };
    },
  );
}

async function layAnh(ids: number[]) {
  if (!ids.length) return new Map<number, string>();
  const payload = await layPayload();
  const r = await payload.find({ collection: "media", where: { id: { in: ids } }, limit: ids.length, depth: 0, overrideAccess: false, pagination: false, select: { url: true, duongDanCu: true, filename: true } });
  return new Map((r.docs as unknown as ({ id: number } & Anh)[]).filter((m) => m.url).map((m) => [m.id, m.url as string]));
}

async function layTomTat(id: number) {
  const payload = await layPayload();
  const r = await payload.find({ collection: "bai-viet", where: { id: { equals: id } }, limit: 1, depth: 0, overrideAccess: false, select: { tomTat: true } });
  const t = (r.docs[0] as { tomTat?: string | null } | undefined)?.tomTat;
  const s = t ? chuThuong(t) : "";
  return s.length > 200 ? s.slice(0, 197).trimEnd() + "…" : s;
}

const tenMuc = (k: KhoaMucTin) => MUC_TIN.find((m) => m.khoa === k)?.ten ?? "";
const hrefMuc = (k?: KhoaMucTin | null, trang = 1) => {
  const q = new URLSearchParams();
  if (k) q.set("muc", k);
  if (trang > 1) q.set("trang", String(trang));
  const s = q.toString();
  return "/tin-tuc/" + (s ? `?${s}` : "");
};

/** Tin lớn: ảnh 16:9 đầy khung, ngày · mục, tiêu đề lớn, tóm tắt (nếu có). */
function TinLon({ b, anh, tomTat, cap = "h2", som = false }: { b: Bai; anh?: string; tomTat?: string; cap?: "h2" | "h3"; som?: boolean }) {
  const H = cap;
  return (
    <a className="tt-lon" href={duongDanChuan(b.slug)} data-hien="">
      <div className="khung">{anh ? <AnhThe src={anh} alt={b.tieuDe} sizes="(min-width: 1100px) 760px, 92vw" som={som} /> : null}</div>
      <div className="chu">
        <p className="phu">
          {b.ngayDang ? <time dateTime={b.ngayDang}>{ngayVN(b.ngayDang)}</time> : null}
          <span className="tt-muc">{tenMuc(b.muc)}</span>
        </p>
        <H>{b.tieuDe}</H>
        {tomTat ? <p className="dan">{tomTat}</p> : null}
        <span className="nut-vien">
          Đọc tin <Mui />
        </span>
      </div>
    </a>
  );
}

/** Tin nhỏ: ảnh nhỏ bên trái, ngày + tiêu đề 2–3 dòng bên phải. */
function TinNho({ b, anh, hienMuc = false }: { b: Bai; anh?: string; hienMuc?: boolean }) {
  return (
    <a className="tt-nho" href={duongDanChuan(b.slug)} data-hien="">
      <div className="khung">{anh ? <AnhThe src={anh} alt="" sizes="200px" /> : null}</div>
      <div className="chu">
        <p className="phu">
          {b.ngayDang ? <time dateTime={b.ngayDang}>{ngayVN(b.ngayDang)}</time> : null}
          {hienMuc ? <span className="tt-muc">{tenMuc(b.muc)}</span> : null}
        </p>
        <h3>{b.tieuDe}</h3>
      </div>
    </a>
  );
}

export async function TrangTinTuc({ trang, muc }: { trang: number; muc: KhoaMucTin | null }) {
  const tatCa = await layDuLieu();
  const dem = new Map<KhoaMucTin, number>();
  for (const b of tatCa) dem.set(b.muc, (dem.get(b.muc) ?? 0) + 1);

  const tongQuan = !muc && trang === 1;
  const ds = muc ? tatCa.filter((b) => b.muc === muc) : tatCa;
  const soTrang = tongQuan ? 1 : Math.max(1, Math.ceil(ds.length / MOI_TRANG_MUC));
  if (trang < 1 || trang > soTrang) notFound();

  // Trang tổng: 5 tin mới nhất (1 lớn + 4 nhỏ), rồi mỗi mục 5 tin không trùng phần đầu.
  const dau = tongQuan ? tatCa.slice(0, 5) : trang === 1 ? ds.slice(0, 5) : [];
  const daDung = new Set(dau.map((b) => b.id));
  const khoiMuc = tongQuan
    ? MUC_TIN.map((m) => ({ ...m, ds: tatCa.filter((b) => b.muc === m.khoa && !daDung.has(b.id)).slice(0, 5) })).filter((m) => m.ds.length)
    : [];
  const luoi = tongQuan ? [] : ds.slice((trang - 1) * MOI_TRANG_MUC, trang * MOI_TRANG_MUC).filter((b) => !daDung.has(b.id));

  const can = [...dau, ...khoiMuc.flatMap((m) => m.ds), ...luoi].map((b) => b.anh).filter((x): x is number => typeof x === "number");
  const [anh, tomTat] = await Promise.all([layAnh([...new Set(can)]), dau[0] ? layTomTat(dau[0].id) : Promise.resolve("")]);
  const a = (b: Bai) => (b.anh ? anh.get(b.anh) : undefined);

  const tieuDe = muc ? tenMuc(muc) : "Tin tức SKV";
  const moTa = muc ? MUC_TIN.find((m) => m.khoa === muc)?.dan : "Triển lãm, hoạt động công ty, giải pháp theo không gian và kiến thức sản phẩm từ SKV.";
  const url = absolute(hrefMuc(muc, trang));
  const hienThi = [...dau, ...khoiMuc.flatMap((m) => m.ds), ...luoi];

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
              numberOfItems: ds.length,
              itemListElement: hienThi.map((x, i) => ({ "@type": "ListItem", position: i + 1, url: absolute(duongDanChuan(x.slug)), name: x.tieuDe })),
            },
          },
        ]}
      />
      <KhoiDau muc={[{ ten: "Trang chủ", href: "/" }, ...(muc ? [{ ten: "Tin tức", href: "/tin-tuc/" }] : []), { ten: tieuDe }]} tieuDe={tieuDe} dan={moTa} />

      <section className="khoi sang tt" aria-label="Tin tức" data-trong="">
        <nav className="loc" aria-label="Mục tin">
          <a href={`${hrefMuc(null)}#ds`} aria-current={!muc ? "page" : undefined}>
            Tất cả <small>{tatCa.length}</small>
          </a>
          {MUC_TIN.map((m) => (
            <a key={m.khoa} href={`${hrefMuc(m.khoa)}#ds`} aria-current={muc === m.khoa ? "page" : undefined}>
              {m.ten} <small>{dem.get(m.khoa) ?? 0}</small>
            </a>
          ))}
        </nav>

        <div id="ds">
          {!ds.length ? <p className="ket-qua-loc">Chưa có bài viết.</p> : null}

          {dau.length ? (
            <div className="tt-noi">
              <TinLon b={dau[0]} anh={a(dau[0])} tomTat={tomTat} som />
              {dau.length > 1 ? (
                <div className="tt-quanh">
                  {dau.slice(1).map((b) => (
                    <TinNho key={b.id} b={b} anh={a(b)} hienMuc={!muc} />
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {khoiMuc.map((m) => (
            <section className="tt-muc-khoi" key={m.khoa} aria-labelledby={`m-${m.khoa}`}>
              <div className="dau-hub">
                <div>
                  <h2 id={`m-${m.khoa}`}>{m.ten}</h2>
                  <p className="tt-dan">{m.dan}</p>
                </div>
                <a className="tt-xem" href={`${hrefMuc(m.khoa)}#ds`}>
                  Xem tất cả <span className="so">{dem.get(m.khoa) ?? 0} tin</span> <Mui />
                </a>
              </div>
              <div className="tt-muc-luoi">
                <TinLon b={m.ds[0]} anh={a(m.ds[0])} cap="h3" />
                {m.ds.length > 1 ? (
                  <div className="tt-quanh">
                    {m.ds.slice(1).map((b) => (
                      <TinNho key={b.id} b={b} anh={a(b)} />
                    ))}
                  </div>
                ) : null}
              </div>
            </section>
          ))}

          {luoi.length ? (
            <div className="luoi-the tt-luoi">
              {luoi.map((b, i) => (
                <TheTin key={b.id} i={i} href={duongDanChuan(b.slug)} anhUrl={a(b)} alt={b.tieuDe} ngay={ngayVN(b.ngayDang)} ngayIso={b.ngayDang} tieuDe={b.tieuDe} />
              ))}
            </div>
          ) : null}
        </div>

        {!tongQuan ? <PhanTrangG2 trang={trang} soTrang={soTrang} lienKet={(k) => hrefMuc(muc, k) + "#ds"} /> : null}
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
