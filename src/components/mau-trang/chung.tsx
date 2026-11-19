import config from "@payload-config";
import { getPayload } from "payload";

import { duongDanChuan } from "@/lib/chuanHoaUrl";

import s from "./mau-trang.module.css";

/** Phần dùng chung của mẫu trang sản phẩm / nhóm. Dữ liệu liên quan luôn đọc lại với quyền KHÁCH (overrideAccess: false). */

export type Ref = number | string | { id: number | string } | null | undefined;
export const idCua = (x: Ref) => (x && typeof x === "object" ? x.id : x);
export const idsCua = (xs: Ref[] | null | undefined) => (xs ?? []).map(idCua).filter((x): x is number | string => x !== null && x !== undefined);

export type AnhCongKhai = { url?: string | null; alt?: string | null };
export const anhDau = (anh: unknown): AnhCongKhai | null => {
  const a = Array.isArray(anh) ? anh[0] : null;
  return a && typeof a === "object" && (a as AnhCongKhai).url ? (a as AnhCongKhai) : null;
};

export const layPayload = () => getPayload({ config });

export type TheSp = { id: number | string; ten: string; slug: string; anh?: unknown; thuongHieu?: unknown };

/** Sản phẩm đã xuất bản (quyền khách) để dựng thẻ. */
export async function laySanPhamCongKhai(where: Record<string, unknown>, limit: number, page = 1): Promise<{ docs: TheSp[]; tong: number }> {
  const payload = await layPayload();
  const r = await payload.find({
    collection: "san-pham",
    where: where as never,
    limit,
    page,
    sort: ["ten", "id"], // thứ tự ổn định giữa các trang
    depth: 1,
    overrideAccess: false,
    select: { ten: true, slug: true, anh: true, thuongHieu: true },
  });
  return { docs: r.docs as unknown as TheSp[], tong: r.totalDocs };
}

export function TheSanPham({ sp }: { sp: TheSp }) {
  const anh = anhDau(sp.anh);
  const hang = sp.thuongHieu && typeof sp.thuongHieu === "object" ? (sp.thuongHieu as { ten?: string; slug?: string }) : null;
  return (
    <a className={s.the} href={duongDanChuan(sp.slug)}>
      <span className={s.theAnh}>{anh ? <img src={anh.url!} alt="" loading="lazy" decoding="async" /> : null}</span>
      <span className={s.theThan}>
        <h3>{sp.ten}</h3>
        {hang && hang.slug !== "chua-ro-hang" ? <p className={s.theHang}>{hang.ten}</p> : null}
      </span>
    </a>
  );
}
