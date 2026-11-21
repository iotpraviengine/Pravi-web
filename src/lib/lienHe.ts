/**
 * Liên hệ dùng chung cho web công khai (T048, T057) — đọc global LienHe, có bộ nhớ đệm theo tag `gl:lien-he`
 * (global LienHe làm mới tag khi sửa). Hằng số dưới đây chỉ là dự phòng khi DB chưa sẵn sàng.
 */
import config from "@payload-config";
import { cacheTag } from "next/cache";
import { getPayload } from "payload";

import { linkZalo, soTel, type LienHeDuLieu } from "@/globals/LienHe";

import { tag } from "./revalidate";

export const HOTLINE = "0968 240 789";
export const HOTLINE_TEL = "tel:0968240789";
export const ZALO = "https://zalo.me/0968240789";

const DU_PHONG: LienHeDuLieu = { hotline: HOTLINE, zalo: "0968240789", email: "info@skv.lighting" };

export type LienHeHienThi = LienHeDuLieu & { tel: string; zaloUrl: string };

export async function docLienHe(): Promise<LienHeHienThi> {
  "use cache";
  cacheTag(tag.global("lien-he"));
  let lh = DU_PHONG;
  try {
    const payload = await getPayload({ config });
    lh = { ...DU_PHONG, ...((await payload.findGlobal({ slug: "lien-he", depth: 0 })) as unknown as LienHeDuLieu) };
  } catch {
    // DB tạm lỗi: dùng dự phòng, không làm hỏng trang.
  }
  return { ...lh, tel: soTel(lh.hotline), zaloUrl: linkZalo(lh.zalo) };
}
