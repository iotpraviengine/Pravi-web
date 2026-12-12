"use client";

import { useEffect } from "react";

/**
 * Ô tìm trong bảng thông số (trang chi tiết sản phẩm): [data-ts-khoi] chứa ô [data-loc-ts] và các nhóm [data-nhom-ts].
 * Tìm không phân biệt hoa thường và dấu; khớp tên nhóm (h3) thì hiện cả nhóm; nhóm không còn dòng nào thì ẩn. Chỉ ẩn/hiện,
 * không đụng nội dung — nút chép báo giá dùng dữ liệu riêng, không đọc bảng.
 */
export function CuonSp() {
  useEffect(() => {
    const khoi = document.querySelector<HTMLElement>("[data-ts-khoi]");
    const o = khoi?.querySelector<HTMLInputElement>("[data-loc-ts]");
    if (!khoi || !o) return;
    const dem = khoi.querySelector<HTMLElement>("[data-loc-dem]");
    const trong = khoi.querySelector<HTMLElement>("[data-ts-trong]");
    const xoa = trong?.querySelector<HTMLButtonElement>("[data-xoa-tim]");
    const bo = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();
    const loc = () => {
      const q = bo(o.value.trim());
      let n = 0;
      khoi.querySelectorAll<HTMLElement>("[data-nhom-ts]").forEach((g) => {
        const khopNhom = Boolean(q) && bo(g.querySelector("h3")?.textContent ?? "").includes(q);
        let con = 0;
        g.querySelectorAll<HTMLElement>("tr").forEach((tr) => {
          const ok = !q || khopNhom || bo(tr.textContent ?? "").includes(q);
          tr.hidden = !ok;
          if (ok) con++;
        });
        g.hidden = con === 0;
        n += con;
      });
      if (dem) dem.textContent = q && n ? `${n} dòng khớp` : "";
      if (trong) trong.hidden = !(q && n === 0);
    };
    const xoaTim = () => {
      o.value = "";
      loc();
      o.focus();
    };
    o.addEventListener("input", loc);
    xoa?.addEventListener("click", xoaTim);
    return () => {
      o.removeEventListener("input", loc);
      xoa?.removeEventListener("click", xoaTim);
    };
  }, []);
  return null;
}
