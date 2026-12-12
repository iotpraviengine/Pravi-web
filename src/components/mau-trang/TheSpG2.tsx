import type { CSSProperties } from "react";

import { AnhWp } from "@/components/AnhWp";
import { duongDanChuan } from "@/lib/chuanHoaUrl";

import { anhDau, type TheSp } from "./chung";

/**
 * Thẻ sản phẩm đúng markup mẫu GUDRIX 2 (g2-san-pham.html): `a.the.vuong.cam > .khung > img` + `.chu > h3 + p.ts-the`.
 * Mọi kiểu (khung 1:1, ảnh contain, hover, dòng thông số) do CSS toàn cục g2-the.css lo. `phu` là dòng dưới tên (`.ts-the`):
 * chuỗi thông số (sức tải…) hoặc tên hãng; null thì không có dòng. `chiSo` đặt độ trễ hiện dần (--i).
 * `anhChon` (trang hãng): ảnh thiết bị đã chọn, giữ phép phóng đều `bienDoi`.
 */
export function TheSpG2({ sp, anhChon, som, phu, chiSo = 0 }: { sp: TheSp; anhChon?: { url: string; bienDoi?: string; phu?: boolean } | null; som?: boolean; phu?: string | null; chiSo?: number }) {
  const anh = anhChon ?? anhDau(sp.anh);
  const hang = sp.thuongHieu && typeof sp.thuongHieu === "object" ? (sp.thuongHieu as { ten?: string; slug?: string }) : null;
  const dongPhu = phu !== undefined ? phu : hang && hang.slug !== "chua-ro-hang" ? (hang.ten ?? null) : null;
  return (
    <a className="the vuong cam" data-hien="" style={{ "--i": chiSo % 4 } as CSSProperties} href={duongDanChuan(sp.slug)}>
      <div className="khung">
        {anh?.url ? <AnhWp src={anh.url} alt={sp.ten} som={som} sizes="(min-width: 1280px) 300px, (min-width: 901px) 24vw, 46vw" style={anhChon?.bienDoi ? { transform: anhChon.bienDoi } : undefined} /> : null}
      </div>
      <div className="chu">
        <h3>{sp.ten}</h3>
        {dongPhu ? <p className="ts-the">{dongPhu}</p> : null}
      </div>
    </a>
  );
}
