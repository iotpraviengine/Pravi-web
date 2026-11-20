import { docDieuHuong, mucCuaTrang } from "@/lib/dieuHuong";

import s from "./mau-trang.module.css";

/**
 * "Trong mục này" cho trang tổng mục (T105, FR-018): Dịch vụ, Về SKV, Tài nguyên, Giải pháp, Thương hiệu… liệt kê đúng
 * menu con của mục ứng với trang (menu tự động lấy nhóm ứng dụng / hãng từ dữ liệu). Trang không phải tổng mục → không hiện.
 */
export async function DanhSachTrongMuc({ href, tieuDe = "Trong mục này" }: { href: string; tieuDe?: string }) {
  const muc = mucCuaTrang(await docDieuHuong(), href);
  if (!muc) return null;
  return (
    <section className={s.trongMuc} aria-labelledby="trong-muc">
      <h2 id="trong-muc">{tieuDe}</h2>
      <ul>
        {muc.con
          .filter((c) => c.href !== href)
          .map((c) => (
            <li key={c.href}>
              <a href={c.href}>{c.nhan}</a>
            </li>
          ))}
      </ul>
    </section>
  );
}
