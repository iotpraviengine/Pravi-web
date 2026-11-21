/**
 * Đọc global "Giới thiệu SKV" cho khối Chúng tôi là ai, có bộ nhớ đệm theo tag `gl:gioi-thieu-skv`. Kèm tập đường dẫn đang
 * sống của các liên kết trong khối (trang bị gỡ thì liên kết tự ẩn). DB lỗi thì trả rỗng — khối không hiện.
 */
import config from "@payload-config";
import { cacheLife, cacheTag } from "next/cache";
import { getPayload } from "payload";

import type { GioiThieuDuLieu } from "@/globals/GioiThieuSKV";

import { dichDangSong } from "./dichSong";
import { tag } from "./revalidate";

export async function docGioiThieu(): Promise<{ gt: GioiThieuDuLieu; song: Set<string> }> {
  "use cache";
  cacheTag(tag.global("gioi-thieu-skv"));
  cacheLife("minutes");
  try {
    const payload = await getPayload({ config });
    const gt = (await payload.findGlobal({ slug: "gioi-thieu-skv", depth: 0 })) as unknown as GioiThieuDuLieu;
    const song = await dichDangSong(payload, [gt.lienKet, ...(gt.viecLam ?? []).map((v) => v.url)]);
    return { gt, song };
  } catch (e) {
    console.error("[gioi-thieu-skv] không đọc được:", e);
    return { gt: {}, song: new Set() };
  }
}
