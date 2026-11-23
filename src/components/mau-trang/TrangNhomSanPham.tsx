import Link from "next/link";
import { notFound } from "next/navigation";

import { BoLocSanPham } from "@/components/BoLocSanPham";
import { JsonLd } from "@/components/JsonLd";
import { chuoiLoc, coLoc, docThamSo, sapXep, tinhBoLoc } from "@/lib/boLocSanPham";
import { docDuLieuLoc } from "@/lib/boLocMayChu";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { MOI_TRANG, tongSoTrang } from "@/lib/phanTrang";
import { docLienHe } from "@/lib/lienHe";
import { absolute } from "@/lib/site";

import { phanPhoiHien, type CauHoi } from "@/fields/xacMinh";
import { demSanPham, dieuKienSanPham, docCayNhom, viTriNhom } from "@/lib/cayNhom";

import { logoHang } from "@/lib/logoHang";
import { noiDungGiaiPhap, noiDungNhom } from "@/lib/noiDungTrang";

import { anhDau, laySanPhamCongKhai, layPayload, ngayVN, TheSanPham, type Ref } from "./chung";
import { KhoiBaiLienQuan, KhoiDuAnDung, KhoiHangTrongNhom, KhoiQuyTrinh, KhoiTaiLieuHang, sanPhamGon } from "./KhoiLienQuan";
import { KhoiChungToiLaAi } from "./KhoiChungToiLaAi";
import { KhoiHoiDap } from "./KhoiHoiDap";
import { MoRong } from "./MoRong";
import { NutBaoGia } from "./NutBaoGia";
import s from "./mau-trang.module.css";

/**
 * Mẫu trang nhóm sản phẩm (T044, FR-018): breadcrumb theo cây sườn (Sản phẩm / Giải pháp / Thương hiệu → nhóm cha),
 * nhóm con kèm số sản phẩm (ẩn nhóm "khác" và nhóm chưa có sản phẩm), sản phẩm của nhóm và mọi nhóm con.
 */
/** Viết thường chữ cái đầu (giữ chữ viết tắt: "Màn hình LED" → "màn hình LED"). */
const thuongDau = (v: string) => v.charAt(0).toLocaleLowerCase("vi") + v.slice(1);

export async function TrangNhomSanPham({ doc, trang: trang0 = 1, loc }: { doc: Record<string, unknown>; trang?: number; loc?: Record<string, string | string[] | undefined> }) {
  const n0 = doc as unknown as { id: number; ten: string; slug: string; moTa?: string | null; cha?: Ref; canDuyetVan?: boolean | null; hoiDap?: CauHoi[] | null };
  // Văn nhóm chưa duyệt không hiện (Codex P3-18) — trang đọc phiên bản bằng overrideAccess nên lọc tại đây.
  // id ép về số: tài liệu đọc từ bảng phiên bản có thể mang id dạng chuỗi, cây nhóm khóa theo số.
  const n = { ...n0, id: Number(n0.id), moTa: n0.canDuyetVan === false ? n0.moTa : null };
  const payload = await layPayload();
  const cay = await docCayNhom(payload);
  // Bộ lọc trong nhóm (23/11, src/lib/boLocSanPham.ts): loại con, hãng, thuộc tính thông số của chính sản phẩm nhóm này.
  const duLieuLoc = await docDuLieuLoc(cay, n.id);
  const bl = tinhBoLoc(duLieuLoc.ds, docThamSo(loc ?? {}), duLieuLoc.nc);
  const dangLoc = coLoc(bl.t);
  const trang = bl.boDi.length ? 1 : trang0;
  const idsLoc = dangLoc ? sapXep(bl.kq, duLieuLoc.nc).slice((trang - 1) * MOI_TRANG, trang * MOI_TRANG).map((x) => x.id) : [];
  const [conDem, spR] = await Promise.all([
    Promise.all(cay.con(n.id).filter((c) => c.loaiNhom !== "khac").map(async (c) => ({ ...c, so: await demSanPham(payload, cay, c.id) }))),
    // Fable F-07: xếp theo thứ tự nhóm con trong sườn rồi theo tên — ở "Đèn sân khấu", đèn đứng trước bàn điều khiển, phụ kiện.
    // Sếp 21/11: sản phẩm hãng chính (NovaStar, PixelHue, BOE, rồi LedMan, DJPower, Muxwave) lên đầu — theo thứ tự hãng.
    dangLoc
      ? (idsLoc.length ? laySanPhamCongKhai({ id: { in: idsLoc } }, MOI_TRANG, 1) : Promise.resolve({ docs: [], tong: 0 })).then((r) => ({
          docs: idsLoc.map((i) => r.docs.find((x) => Number(x.id) === i)).filter((x): x is NonNullable<typeof x> => Boolean(x)),
          tong: bl.kq.length,
        }))
      : laySanPhamCongKhai(dieuKienSanPham(cay, n.id), MOI_TRANG, trang, ["thuongHieu.thuTu", "nhomChinh.thuTu", "ten", "id"]),
  ]);
  const viTri = viTriNhom(cay, n.id);
  const lh = await docLienHe();
  // Luxwave "Nhóm khác": các nhóm cùng cấp (cùng nhóm cha) có sản phẩm — nhóm lá không có nhóm con thì vẫn chuyển nhanh được.
  const cha = cay.theoId.get(n.id)?.cha ?? null;
  const cungCap = cha === null ? [] : await Promise.all(cay.con(cha).filter((c) => c.loaiNhom !== "khac").map(async (c) => ({ ...c, so: c.id === n.id ? 1 : await demSanPham(payload, cay, c.id) })));
  // Trang hãng (nhóm loại "hãng", sườn: "Thương hiệu"): hồ sơ phân phối của thương hiệu cùng slug — chỉ hiện khi có giấy đã
  // xác minh và còn hiệu lực (T112). Đọc nội bộ (khách không đọc được hồ sơ qua API), hiện đúng phần được phép.
  const laHang = cay.theoId.get(n.id)?.loaiNhom === "hang";
  // Trang giải pháp (nhóm loại "ứng dụng", sườn: Giải pháp): thêm "Quy trình 5 bước", tên khối theo bản trình sếp 21/11.
  const laGiaiPhap = cay.theoId.get(n.id)?.loaiNhom === "ung-dung" || cay.chuoiCha(n.id)[0]?.loaiNhom === "ung-dung";
  const th = laHang
    ? ((await payload.find({ collection: "thuong-hieu", where: { or: [{ slug: { equals: n.slug } }, { slug: { equals: n.slug.replace(/-mled$/, "") } }] }, limit: 1, depth: 1, overrideAccess: true }))
        .docs[0] as unknown as (Parameters<typeof phanPhoiHien>[0] & { id: number; ten: string; slug: string; gioiThieu?: string | null; logoNenToi?: unknown; hoiDap?: CauHoi[] | null; hoSoPhanPhoi?: { donViCap?: string | null; phamVi?: string | null; hieuLucDen?: string | null; anhGiay?: { url?: string | null; alt?: string | null }[] | null } | null }) | undefined)
    : undefined;
  const coGiay = th ? phanPhoiHien(th) : false;
  const con = conDem.filter((c) => c.so > 0);
  // Khối liên kết theo sườn (21/11): mọi sản phẩm công khai của nhóm (id + hãng) để tìm hãng, bài, dự án liên quan.
  const spGon = await sanPhamGon(payload, dieuKienSanPham(cay, n.id));
  const spIds = spGon.map((x) => x.id);
  // Trang hãng, khối "Dòng sản phẩm": mỗi nhóm con kèm 3 model đầu (ảnh model đầu làm ảnh thẻ).
  // Trang hãng ("Dòng sản phẩm") và trang nhóm có nhóm con ("Các loại …", bản trình sếp): mỗi nhóm con kèm 3 model đầu.
  const dong = await Promise.all(con.map(async (c) => ({ ...c, mau: (await laySanPhamCongKhai(dieuKienSanPham(cay, c.id), 3, 1, ["ten", "id"])).docs })));
  const logo = laHang ? logoHang(n.slug, th?.logoNenToi) : null;
  // Fable C1: ThuongHieu.gioiThieu là văn WordPress chưa duyệt (có câu "độc quyền", "hàng đầu thế giới") — không hiện. Trang
  // hãng dùng mô tả nhóm đã duyệt; chưa có thì một dòng dựng từ các dòng sản phẩm thật, không cam kết.
  const dongTen = con.map((c) => c.ten.replace(new RegExp(`\\s*${n.ten.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`, "i"), "").trim());
  // Người dùng 21/11: hiện lại giới thiệu hãng (giấy chứng nhận bổ sung sau) — ưu tiên ThuongHieu.gioiThieu.
  // Nội dung viết sẵn (src/lib/noi-dung-trang.json): câu mở đầu nhóm, cách chọn; trang giải pháp: bài toán, cấu hình điển hình.
  const nd = noiDungNhom(n.slug);
  const ndGp = laGiaiPhap ? noiDungGiaiPhap(n.slug) : undefined;
  const gioiThieu = (laHang ? th?.gioiThieu : null) || n.moTa || ndGp?.baiToan || nd?.moDau || (laHang && dongTen.length ? `${n.ten} tại SKV Lighting: ${dongTen.slice(0, 3).join(" · ")}.` : null);
  // Trang nhóm: có sản phẩm của ít nhất một hãng thật → ô "Hãng SKV cung cấp" bên phải đầu trang (cân màn đầu).
  // Trang giải pháp: "Thương hiệu phù hợp" đứng sau "Dự án SKV đã làm" (bản trình sếp, Codex 21/11) — không đặt ở đầu trang.
  const coHangPhai = !laHang && !laGiaiPhap && spGon.some((x) => x.thuongHieu !== null);
  const url = absolute(duongDanChuan(n.slug));
  // Phân trang ?trang=N bằng liên kết thường (chạy khi tắt JavaScript — Codex P3-13). Mã 404 cho trang vượt phạm vi do
  // proxy quyết (P3-14); đây chỉ là lớp phòng thủ khi gọi thẳng không qua proxy.
  const soTrang = tongSoTrang(spR.tong);
  if (!dangLoc && (trang < 1 || trang > soTrang)) notFound();
  const lienKet = (k: number) => duongDanChuan(n.slug) + chuoiLoc({ ...bl.t, trang: k });
  const luoiSp = (
    <>
      <div className={s.luoi}>
        {spR.docs.map((x) => (
          <TheSanPham key={x.id} sp={x} />
        ))}
      </div>
      {dangLoc && bl.kq.length > 0 && !spR.docs.length ? (
        <p>
          Trang này không có sản phẩm. <a href={lienKet(1)}>Về trang đầu của kết quả</a>.
        </p>
      ) : null}
    </>
  );

  return (
    <main className="container">
      <JsonLd
        nodes={[
          {
            "@type": "CollectionPage",
            "@id": `${url}#nhom`,
            name: n.ten,
            url,
            ...(n.moTa ? { description: n.moTa } : {}),
            mainEntity: {
              "@type": "ItemList",
              numberOfItems: spR.tong,
              itemListElement: spR.docs.map((x, i) => ({ "@type": "ListItem", position: (trang - 1) * MOI_TRANG + i + 1, url: absolute(duongDanChuan(x.slug)), name: x.ten })),
            },
          },
        ]}
      />
      <div className={s.dau}>
        <nav aria-label="Vị trí trang">
          <ol className="breadcrumb">
            <li>
              <Link href="/" prefetch={false}>Trang chủ</Link>
            </li>
            {viTri.map((v) => (
              <li key={v.href}>
                <a href={v.href}>{v.ten}</a>
              </li>
            ))}
            <li aria-current="page">{n.ten}</li>
          </ol>
        </nav>
        {/* Bố cục đầu trang nhóm theo luxwave.vn (sếp chốt 21/11): tên, mô tả, hàng nút báo giá · hotline · xem sản phẩm.
            Trang hãng (sườn "Thương hiệu", 21/11): hai cột — giới thiệu hãng bên trái, ô logo + số liệu thật bên phải. */}
        <div className={laHang || coHangPhai ? s.hangDau : undefined}>
        <div>
        <h1 className={s.tenSp}>{n.ten}</h1>
        {gioiThieu ? <p className={laHang ? s.dongDanLon : s.moTaNhom}>{gioiThieu}</p> : null}
        <div className={s.nhomCta}>
          <a className={s.spNutChinh} href={`/bao-gia/?nguon=${encodeURIComponent(n.slug)}`}>
            Nhận báo giá <span aria-hidden="true">→</span>
          </a>
          <a className={s.spNutPhu} href={lh.tel}>
            {lh.hotline}
          </a>
          {spR.tong ? (
            <a className={s.nhomXem} href="#san-pham">
              Xem sản phẩm ngay <span aria-hidden="true">↓</span>
            </a>
          ) : null}
        </div>
        </div>
        {laHang ? (
          <div className={`${s.oLogo} theme-dark`}>
            {logo ? <img src={logo} alt={`Logo ${n.ten}`} decoding="async" /> : <span className={s.tenHangChu}>{n.ten}</span>}
            <p className={s.soLieuHang}>
              {dinhDangSo(spR.tong)} sản phẩm{con.length ? ` · ${dinhDangSo(con.length)} dòng` : ""}
            </p>
          </div>
        ) : coHangPhai ? (
          <KhoiHangTrongNhom sp={spGon} tenNhom={n.ten} gon />
        ) : null}
        </div>
      </div>

      {dong.length ? (
        <section className={s.khoiLon} aria-labelledby="dong-san-pham">
          <h2 id="dong-san-pham" className={s.tieuDeKhoi}>
            {laHang ? `Dòng sản phẩm ${n.ten}` : `Các loại ${thuongDau(n.ten)}`}
          </h2>
          <ul className={s.luoiDong}>
            {dong.map((d) => {
              const anh = anhDau(d.mau[0]?.anh);
              return (
                <li key={d.id}>
                  <a className={s.theDong} href={duongDanChuan(d.slug)}>
                    <span className={s.anhDong}>{anh?.url ? <img src={anh.url} alt="" loading="lazy" decoding="async" /> : null}</span>
                    <span className={s.thanDong}>
                      <h3 className={s.tenDong}>{d.ten}</h3>
                      <span className={s.mauDong}>{d.mau.map((m) => m.ten).join(" · ")}</span>
                      <span className={s.chanHang}>
                        <span>{dinhDangSo(d.so)} sản phẩm</span>
                        <span aria-hidden="true">→</span>
                      </span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {cungCap.filter((c) => c.so > 0).length > 1 ? (
        <nav className={`${s.nhomKhac} ${s.dai}`} aria-label="Nhóm khác">
          <span>Nhóm khác:</span>
          <ul>
            {cungCap
              .filter((c) => c.so > 0)
              .map((c) => (
                <li key={c.id}>
                  {c.id === n.id ? <span aria-current="page">{c.ten}</span> : <a href={duongDanChuan(c.slug)}>{c.ten}</a>}
                </li>
              ))}
          </ul>
        </nav>
      ) : null}

      <section id="san-pham" className={`${s.khoi}`} aria-label={`Sản phẩm thuộc ${n.ten}`}>
        <div className={s.dauKhoi}>
          <h2 className={s.tieuDeKhoi}>Sản phẩm {laHang ? n.ten : thuongDau(n.ten)}</h2>
          <span className={s.demKhoi}>
            {(dangLoc ? bl.tong : spR.tong) ? `${dinhDangSo(dangLoc ? bl.tong : spR.tong)} sản phẩm` : "Chưa có sản phẩm đang bán"}
            {soTrang > 1 ? ` · trang ${trang}/${soTrang}` : ""}
          </span>
        </div>
        {bl.truong.length || dangLoc ? (
          <BoLocSanPham goc={duongDanChuan(n.slug)} t={bl.t} truong={bl.truong} chip={bl.chip} soKq={bl.kq.length} boDi={bl.boDi}>
            {luoiSp}
          </BoLocSanPham>
        ) : (
          luoiSp
        )}
        {soTrang > 1 ? (
          <nav className={s.phanTrang} aria-label="Phân trang">
            {trang > 1 ? (
              <a href={lienKet(trang - 1)} rel="prev">
                ← Trang trước
              </a>
            ) : null}
            <ol>
              {Array.from({ length: soTrang }, (_, i) => i + 1).map((k) => (
                <li key={k}>
                  {k === trang ? (
                    <span aria-current="page">{k}</span>
                  ) : (
                    <a href={lienKet(k)} aria-label={`Trang ${k}`}>
                      {k}
                    </a>
                  )}
                </li>
              ))}
            </ol>
            {trang < soTrang ? (
              <a href={lienKet(trang + 1)} rel="next">
                Trang sau →
              </a>
            ) : null}
          </nav>
        ) : null}
      </section>
      {/* Thiết kế lại 23/11: danh sách sản phẩm lên trước; hướng dẫn chọn, cấu hình, sai lầm thường gặp gom sau danh sách,
          dài thì thu gọn ("Xem thêm"). */}
      {ndGp?.cauHinh?.length || (!laHang && nd?.cachChon?.length) || ndGp?.luuY?.length ? (
        <div className={s.vungHuongDan}>
          <MoRong cao={720} nhan="hướng dẫn">
      {ndGp?.cauHinh?.length ? (
        <section className={s.khoiLon} aria-labelledby="cau-hinh">
          <h2 id="cau-hinh" className={s.tieuDeKhoi}>
            Cấu hình điển hình
          </h2>
          <ul className={s.luoiCauHinh}>
            {ndGp.cauHinh.map((c) => (
              <li key={c.ten}>
                <h3>{c.ten}</h3>
                {c.moTa ? <p>{c.moTa}</p> : null}
                {c.thietBi?.length ? (
                  <ul className={s.dsThietBi}>
                    {c.thietBi.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {!laHang && nd?.cachChon?.length ? (
        <section className={s.khoiLon} aria-labelledby="cach-chon">
          <h2 id="cach-chon" className={s.tieuDeKhoi}>
            Cách chọn {thuongDau(n.ten)}
          </h2>
          <ul className={s.luoiChon}>
            {nd.cachChon.map((m) => (
              <li key={m.tieuDe}>
                <h3>{m.tieuDe}</h3>
                <p>{m.noiDung}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {ndGp?.luuY?.length ? (
        <section className={s.khoiLon} aria-labelledby="luu-y">
          <h2 id="luu-y" className={s.tieuDeKhoi}>
            Sai lầm thường gặp
          </h2>
          <ul className={s.luoiLuuY}>
            {ndGp.luuY.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      ) : null}
          </MoRong>
        </div>
      ) : null}
      {coGiay ? (
        <section className={s.phanPhoi} aria-labelledby="phan-phoi">
          <div>
            <h2 id="phan-phoi" style={{ margin: 0, fontSize: "var(--step-lead)" }}>
              Phân phối chính hãng {th!.ten}
            </h2>
            <p style={{ margin: "8px 0 0" }}>
              {[th!.hoSoPhanPhoi?.donViCap && `Cấp bởi ${th!.hoSoPhanPhoi.donViCap}`, th!.hoSoPhanPhoi?.phamVi, th!.hoSoPhanPhoi?.hieuLucDen && `hiệu lực đến ${ngayVN(th!.hoSoPhanPhoi.hieuLucDen)}`]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {th!.hoSoPhanPhoi?.anhGiay?.length ? (
              <div className={s.giayHang}>
                {th!.hoSoPhanPhoi.anhGiay
                  .filter((a) => a?.url)
                  .map((a) => (
                    <img key={a.url!} src={a.url!} alt={a.alt || `Giấy chứng nhận phân phối ${th!.ten}`} loading="lazy" />
                  ))}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
      <KhoiDuAnDung spIds={spIds} tieuDe={laHang ? `Dự án dùng ${n.ten}` : laGiaiPhap ? "Dự án SKV đã làm" : "Dự án tiêu biểu"} />
      {laGiaiPhap ? <KhoiHangTrongNhom sp={spGon} tenNhom={n.ten} tieuDe="Thương hiệu phù hợp" /> : null}
      {laGiaiPhap ? <KhoiQuyTrinh /> : null}
      <KhoiBaiLienQuan spIds={spIds} id="bai-lien-quan-nhom" tieuDe={laHang ? `Tin và bài viết về ${n.ten}` : `Bài viết về ${thuongDau(n.ten)}`} />
      {laHang && th ? <KhoiTaiLieuHang hangId={Number(th.id)} tenHang={n.ten} /> : null}
      <KhoiChungToiLaAi />
      <KhoiHoiDap ds={[...(n0.hoiDap ?? []), ...(th?.hoiDap ?? [])]} />
      <NutBaoGia nguon={n.slug} loiMoi={`Cần tư vấn cấu hình và báo giá ${n.ten}? Gửi nhu cầu, kỹ thuật SKV gọi lại.`} />
    </main>
  );
}
