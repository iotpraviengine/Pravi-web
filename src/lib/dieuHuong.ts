/**
 * Menu công khai (T098, FR-017): đọc global Điều hướng (rỗng → MENU_MAC_DINH), chỉ giữ liên kết đang sống.
 * Bộ nhớ đệm theo tag `gl:dieu-huong` (sửa menu → làm mới ngay); đích bị gỡ sau đó tự ẩn trong ≤ 1 phút (cacheLife).
 */
import config from "@payload-config";
import { cacheLife, cacheTag } from "next/cache";
import { getPayload } from "payload";

import { MENU_MAC_DINH, type MucMenu } from "@/globals/DieuHuong";

import { dichDangSong, hrefSong } from "./dichSong";
import { tag } from "./revalidate";

export type MucHienThi = { nhan: string; href: string | null; con: { nhan: string; href: string }[] };

export function locMenu(muc: MucMenu[], song: Set<string>): MucHienThi[] {
  return muc
    .map((m) => ({
      nhan: m.nhan,
      href: hrefSong(m.url, song),
      con: (m.con ?? []).map((c) => ({ nhan: c.nhan, href: hrefSong(c.url, song) })).filter((c): c is { nhan: string; href: string } => c.href !== null),
    }))
    .filter((m) => m.href !== null || m.con.length > 0);
}

export async function docDieuHuong(): Promise<MucHienThi[]> {
  "use cache";
  cacheTag(tag.global("dieu-huong"));
  cacheLife("minutes");
  try {
    const payload = await getPayload({ config });
    const g = (await payload.findGlobal({ slug: "dieu-huong", depth: 0 })) as unknown as { muc?: MucMenu[] | null };
    const muc = g.muc?.length ? g.muc : MENU_MAC_DINH;
    const song = await dichDangSong(payload, muc.flatMap((m) => [m.url, ...(m.con ?? []).map((c) => c.url)]));
    return locMenu(muc, song);
  } catch {
    // DB tạm lỗi: không có menu còn hơn menu trỏ 404 (trang vẫn có logo, gọi, Zalo, báo giá).
    return [];
  }
}
