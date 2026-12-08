import type { ReactNode } from "react";

import { demSanPham, type CayNhom } from "@/lib/cayNhom";
import { duongDanChuan } from "@/lib/chuanHoaUrl";
import { dinhDangSo } from "@/lib/dinhDangSo";
import { NHOM_AN } from "@/lib/nhomAn";

import { layPayload } from "./chung";
import m from "./nhom.module.css";

/**
 * Cột phải dùng chung cho trang nhóm sản phẩm và trang sản phẩm (25/11, bố cục kiểu Nam Long AV): cây "Danh mục sản phẩm"
 * (6 nhóm lớn có số sản phẩm; nhánh `idMo` mở ra nhóm con, mục `idDangXem` được đánh dấu), chỗ chèn ô riêng của trang
 * (`giua`: ô hãng), ô báo giá + gọi. Trên điện thoại cây ẩn (menu đầu trang đã đủ), các ô còn lại xuống dưới nội dung.
 */
export async function CotDanhMuc({ cay, idMo, idDangXem, baoGia, giua }: { cay: CayNhom; idMo: number | null; idDangXem: number | null; baoGia: string; giua?: ReactNode }) {
  const payload = await layPayload();
  const cayDm = (
    await Promise.all(
      cay
        .con(null)
        // Nhóm ẩn (Màn hình LED — Mạnh chốt 28/11, nhắc lại 08/12) không vào cây, như menu, /san-pham/ và trang chủ.
        .filter((g) => g.loaiNhom === "loai-thiet-bi" && !NHOM_AN.has(g.slug))
        .map(async (g) => ({
          ...g,
          so: await demSanPham(payload, cay, g.id),
          con:
            g.id === idMo
              ? (await Promise.all(cay.con(g.id).filter((c) => c.loaiNhom !== "khac").map(async (c) => ({ ...c, so: await demSanPham(payload, cay, c.id) })))).filter((c) => c.so > 0)
              : [],
        })),
    )
  ).filter((g) => g.so > 0);
  return (
    <aside className={m.cot} aria-label="Danh mục và liên hệ">
      <nav className={m.cay} aria-labelledby="cay-dm">
        <h2 id="cay-dm" className={m.tieuDeCot}>
          Danh mục sản phẩm
        </h2>
        <ul>
          {cayDm.map((g) => (
            <li key={g.id}>
              <a href={duongDanChuan(g.slug)} className={m.cayLk} aria-current={g.id === idDangXem ? "page" : undefined} data-mo={g.con.length ? "" : undefined}>
                <span>{g.ten}</span>
                <span className={m.caySo}>{dinhDangSo(g.so)}</span>
              </a>
              {g.con.length ? (
                <ul className={m.cayCon}>
                  {g.con.map((c) => (
                    <li key={c.id}>
                      <a href={duongDanChuan(c.slug)} className={m.cayLkCon} aria-current={c.id === idDangXem ? "page" : undefined}>
                        <span>{c.ten}</span>
                        <span className={m.caySo}>{dinhDangSo(c.so)}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      </nav>
      {giua}
      {/* Người dùng 27/11 (quyết định A): nút "Yêu cầu báo giá" duy nhất của trang nhóm; không nút gọi / số điện thoại. */}
      <div className={m.oBaoGia}>
        <p className={m.oBaoGiaTieuDe}>Cần tư vấn cấu hình?</p>
        <p className={m.oBaoGiaVan}>Gửi kích thước, nơi lắp đặt; kỹ thuật SKV tư vấn cấu hình và báo giá.</p>
        <a className={m.nutBaoGia} href={baoGia}>
          Yêu cầu báo giá <span aria-hidden="true">→</span>
        </a>
      </div>
    </aside>
  );
}
