import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { logoHang } from "@/lib/logoHang";
import { absolute } from "@/lib/site";

import { demSanPham, docCayNhom } from "@/lib/cayNhom";

import { layPayload } from "./chung";
import { duongDanTrangHang } from "./KhoiLienQuan";
import { NutBaoGia } from "./NutBaoGia";
import s from "./mau-trang.module.css";
import { laHangMucThuongHieu } from "@/lib/hangChinhThuc";

type Hang = { id: number; ten: string; slug: string; gioiThieu?: string | null; trongTam?: boolean | null; logoNenToi?: unknown };

/**
 * Trang "Thương hiệu" (/thuong-hieu/, 21/11) — thay nội dung WordPress cũ (một cột ảnh và logo xếp dọc, lệch trái).
 * Sườn: trang tổng mục — giới thiệu mục, thẻ dẫn tới từng hãng, nhận báo giá. Hãng trọng tâm (sếp 21/11: NovaStar, PixelHue,
 * BOE, rồi LedMan, DJPower, Muxwave) là khối lớn như ô trang chủ; hãng còn lại xếp lưới gọn. Chỉ hãng đang có sản phẩm.
 */
export async function TrangDanhSachThuongHieu() {
  const payload = await layPayload();
  const [hR, dd, cay] = await Promise.all([
    payload.find({ collection: "thuong-hieu", limit: 0, pagination: false, depth: 1, sort: ["thuTu", "ten"], overrideAccess: false, select: { ten: true, slug: true, gioiThieu: true, trongTam: true, logoNenToi: true } }),
    duongDanTrangHang(payload),
    docCayNhom(payload),
  ]);
  // Chỉ 11 hãng của mục Thương hiệu (sườn v5, người dùng 22/11).
  const ds = (hR.docs as unknown as Hang[]).filter((h) => laHangMucThuongHieu(h.slug));
  // Fable N1: số sản phẩm đếm cùng cách với trang hãng (cây nhóm của nhóm loại "hãng"); hãng không có trang thì đếm theo hãng.
  // Fable C1: không hiện ThuongHieu.gioiThieu (văn WordPress chưa duyệt, có câu cam kết) — dòng mô tả dựng từ các dòng sản phẩm thật.
  const nhomHang = [...cay.theoId.values()].filter((n) => n.loaiNhom === "hang");
  const thongTin = await Promise.all(
    ds.map(async (h) => {
      const nh = nhomHang.find((n) => n.slug === h.slug || n.slug.replace(/-mled$/, "") === h.slug);
      if (!nh) return { so: (await payload.count({ collection: "san-pham", where: { thuongHieu: { equals: h.id } }, overrideAccess: false })).totalDocs, mo: "" };
      const con = await Promise.all(cay.con(nh.id).filter((c) => c.loaiNhom !== "khac").map(async (c) => ({ ten: c.ten, so: await demSanPham(payload, cay, c.id) })));
      const ten = con.filter((c) => c.so > 0).map((c) => c.ten.replace(new RegExp(`\\s*${h.ten.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`, "i"), "").trim());
      const mo = ten.slice(0, 3).join(" · ");
      return { so: await demSanPham(payload, cay, nh.id), mo };
    }),
  );
  const coSp = ds.map((h, i) => ({ ...h, so: thongTin[i].so, mo: thongTin[i].mo, href: dd.get(h.slug) ?? null })).filter((h) => h.so > 0);
  const lon = coSp.filter((h) => h.trongTam);
  const nho = coSp.filter((h) => !h.trongTam);
  const tongSp = coSp.reduce((t, h) => t + h.so, 0);

  return (
    <main className="container">
      <JsonLd
        nodes={[
          {
            "@type": "CollectionPage",
            name: "Các hãng SKV cung cấp",
            url: absolute("/thuong-hieu/"),
            mainEntity: { "@type": "ItemList", numberOfItems: coSp.length, itemListElement: coSp.filter((h) => h.href).map((h, i) => ({ "@type": "ListItem", position: i + 1, name: h.ten, url: absolute(h.href!) })) },
          },
        ]}
      />
      <div className={s.dau}>
        <nav aria-label="Vị trí trang">
          <ol className="breadcrumb">
            <li>
              <Link href="/" prefetch={false}>
                Trang chủ
              </Link>
            </li>
            <li aria-current="page">Thương hiệu</li>
          </ol>
        </nav>
        {/* Fable C2: không khẳng định SKV phân phối cả danh sách — khớp ô "Hãng SKV cung cấp" ở trang nhóm. */}
        <h1 className={s.tenSp}>Các hãng SKV cung cấp</h1>
        <p className={s.dongDanLon}>
          {dinhDangSo(tongSp)} sản phẩm của {coSp.length} hãng: bộ xử lý hình ảnh, màn hình LED, đèn sân khấu và thiết bị hiệu ứng. Mỗi hãng có trang riêng với các dòng sản phẩm, tài liệu và tin tức.
        </p>
      </div>

      {lon.length ? (
        <section className={s.khoiLon} aria-labelledby="hang-trong-tam">
          <h2 id="hang-trong-tam" className={s.tieuDeKhoi}>
            Hãng trọng tâm
          </h2>
          <ul className={s.luoiHangLon}>
            {lon.map((h) => (
              <li key={h.id}>
                <TheHang h={h} lon />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {nho.length ? (
        <section className={s.khoiLon} aria-labelledby="hang-khac">
          <h2 id="hang-khac" className={s.tieuDeKhoi}>
            Các hãng khác
          </h2>
          <ul className={s.luoiHangNho}>
            {nho.map((h) => (
              <li key={h.id}>
                <TheHang h={h} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <NutBaoGia nguon="thuong-hieu" loiMoi="Chưa biết chọn hãng nào cho công trình? Gửi nhu cầu, kỹ thuật SKV tư vấn cấu hình và báo giá." />
    </main>
  );
}

function TheHang({ h, lon = false }: { h: Hang & { so: number; mo: string; href: string | null }; lon?: boolean }) {
  const logo = logoHang(h.slug, h.logoNenToi);
  const noi = (
    <>
      {logo ? (
        <span className={s.logoHangO}>
          <img src={logo} alt="" loading="lazy" decoding="async" />
        </span>
      ) : null}
      <span className={s.tenHang}>{h.ten}</span>
      {/* Người dùng 21/11: hiện giới thiệu hãng; chưa có thì dòng dựng từ các dòng sản phẩm. */}
      {lon && (h.gioiThieu || h.mo) ? <span className={s.gioiThieuHang}>{h.gioiThieu || h.mo}</span> : null}
      <span className={s.chanHang}>
        <span>{dinhDangSo(h.so)} sản phẩm</span>
        {h.href ? <span aria-hidden="true">→</span> : null}
      </span>
    </>
  );
  // Logo hãng là bản cho nền tối (chữ trắng) → thẻ hãng giữ nền tối trên trang con nền sáng (rà /impeccable 21/11).
  const lop = `${lon ? s.theHangLon : s.theHangNho} theme-dark`;
  return h.href ? (
    <a className={lop} href={h.href}>
      {noi}
    </a>
  ) : (
    // Fable S2: hãng chưa có trang riêng — không trông như liên kết (không mũi tên, không đổi nền khi rê chuột).
    <div className={`${lop} ${s.theKhongLink}`}>{noi}</div>
  );
}
