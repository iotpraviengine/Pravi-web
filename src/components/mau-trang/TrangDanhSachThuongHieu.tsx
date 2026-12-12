import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { absolute } from "@/lib/site";

import { demSanPham, docCayNhom } from "@/lib/cayNhom";

import { layPayload } from "./chung";
import { duongDanTrangHang } from "./KhoiLienQuan";
import { HienDanG2 } from "./HienDanG2";
import "@/app/(site)/g2/trang-san-pham.css";
import { laHangMucThuongHieu } from "@/lib/hangChinhThuc";

type Hang = { id: number; ten: string; slug: string; gioiThieu?: string | null; trongTam?: boolean | null; logoNenSang?: { url?: string | null } | number | null };
/** Logo bản nền sáng có sẵn trong public/images/menu/logo-sang/ (cùng dải logo trang Sản phẩm). */
const CO_LOGO = new Set(["boe", "djpower", "filmbase", "g-energy", "gloshine", "ledman", "magnimage", "muxwave", "novastar", "pixelhue", "yellow-river"]);

/**
 * Trang "Thương hiệu" (/thuong-hieu/, 21/11) — thay nội dung WordPress cũ (một cột ảnh và logo xếp dọc, lệch trái).
 * Sườn: trang tổng mục — giới thiệu mục, thẻ dẫn tới từng hãng, nhận báo giá. Mọi hãng chung một lưới thẻ cùng cỡ
 * (người dùng 23/11, bỏ chia trọng tâm / khác). Chỉ hãng đang có sản phẩm.
 */
export async function TrangDanhSachThuongHieu() {
  const payload = await layPayload();
  const [hR, dd, cay] = await Promise.all([
    payload.find({ collection: "thuong-hieu", limit: 0, pagination: false, depth: 1, sort: ["thuTu", "ten"], overrideAccess: false, select: { ten: true, slug: true, gioiThieu: true, trongTam: true, logoNenSang: true } }),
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
  const tongSp = coSp.reduce((t, h) => t + h.so, 0);

  const logoCua = (h: Hang) => {
    const cms = h.logoNenSang && typeof h.logoNenSang === "object" ? h.logoNenSang.url : null;
    const goc = h.slug.replace(/-mled$/, "");
    return cms || (CO_LOGO.has(goc) ? `/images/menu/logo-sang/${goc}.webp` : null);
  };

  return (
    <main data-g2="nhom-sp">
      <HienDanG2 />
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
      <section className="khoi trang dau-sang" data-khoi-dau="" aria-labelledby="t">
        <div className="day">
          <div>
            <nav className="duong" aria-label="Đường dẫn">
              <Link href="/" prefetch={false}>
                Trang chủ
              </Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">Thương hiệu</span>
            </nav>
            {/* Fable C2: không khẳng định SKV phân phối cả danh sách — khớp ô "Hãng SKV cung cấp" ở trang nhóm. */}
            <h1 id="t">Các hãng SKV cung cấp</h1>
          </div>
          <p className="dan">
            {dinhDangSo(tongSp)} sản phẩm của {coSp.length} hãng: bộ xử lý hình ảnh, màn hình LED, đèn sân khấu và thiết bị hiệu ứng. Mỗi hãng có trang riêng với các dòng sản phẩm, tài liệu và tin tức.
          </p>
        </div>
      </section>

      {/* Người dùng 23/11: một danh sách chung, không tách "hãng trọng tâm" / "hãng khác"; thứ tự theo thuTu trong CMS. */}
      {coSp.length ? (
        <section className="khoi sang" aria-labelledby="ds-hang">
          <h2 id="ds-hang" className="an-chu">
            Danh sách hãng
          </h2>
          <div className="luoi-the bon">
            {coSp.map((h, i) => {
              const logo = logoCua(h);
              const noi = (
                <>
                  <div className="khung">
                    {logo ? (
                      // eslint-disable-next-line @next/next/no-img-element -- logo tĩnh nền sáng
                      <img src={logo} alt={h.ten} loading="lazy" />
                    ) : (
                      <span className="ten-hang">{h.ten}</span>
                    )}
                  </div>
                  <div className="chu">
                    <h3>{h.ten}</h3>
                    <p className="ts-the">{[`${dinhDangSo(h.so)} sản phẩm`, h.mo].filter(Boolean).join(" · ")}</p>
                  </div>
                </>
              );
              const st = { "--i": i % 4 } as React.CSSProperties;
              return h.href ? (
                <a key={h.id} className="the vuong" data-hien="" style={st} href={h.href}>
                  {noi}
                </a>
              ) : (
                // Fable S2: hãng chưa có trang riêng — không trông như liên kết.
                <div key={h.id} className="the vuong khong-lk" data-hien="" style={st}>
                  {noi}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}
    </main>
  );
}
