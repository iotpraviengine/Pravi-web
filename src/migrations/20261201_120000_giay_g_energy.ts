import { readFileSync } from "node:fs";
import path from "node:path";

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 01/12: giấy G-Energy trong gói "Đợt 1-01.12.2026- chứng nhận đại lý Hồ Gia.rar" — lần đầu không giải nén được (tên tệp tiếng Việt;
 * đã đọc lại 01/12). "Certificate of Authorization": Shenzhen G-Energy Technology Co., Ltd. ủy quyền Hồ Gia là nhà phân phối nguồn
 * điện G-Energy tại Việt Nam, 2026/1/1–2026/12/31, số G-energy-VN-20260101. Chép đúng chữ trên giấy; cùng cách ghi như
 * 20261201_090000_giay_dot1. Bỏ qua nếu hãng đã có giấy. Chạy lại an toàn.
 */
type Giay = { slug: string; tep: string; alt: string; donViCap: string; phamVi: string; tu: string | null; den: string; huyHieu: string; canCu: string };
const DS: Giay[] = [
  {
    slug: "g-energy",
    tep: "g-energy-nha-phan-phoi-2026.jpg",
    alt: "Giấy ủy quyền G-Energy: Công ty Hồ Gia là nhà phân phối nguồn điện G-Energy tại Việt Nam, số G-energy-VN-20260101, hiệu lực 01/01/2026 – 31/12/2026",
    donViCap: "Shenzhen G-Energy Technology Co., Ltd.",
    phamVi: "Nhà phân phối nguồn điện G-Energy tại Việt Nam (Certificate of Authorization — distributor in Vietnam, G-energy brand power supply)",
    tu: "2026-01-01T00:00:00.000Z",
    den: "2026-12-31T00:00:00.000Z",
    huyHieu: "Nhà phân phối",
    canCu: "Giấy ủy quyền G-Energy số G-energy-VN-20260101 (PDF \"G-ENERGY/Ủy quyền đại lý.pdf\") trong gói chứng nhận đại lý Hồ Gia đợt 1, Mạnh gửi 01/12/2026",
  },
];
const THU_MUC = "src/migrations/du-lieu/giay-dot1";

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  for (const g of DS) {
    const th = (await payload.find({ collection: "thuong-hieu", where: { slug: { equals: g.slug } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as
      | { id: number; huyHieu?: string | null; hoSoPhanPhoi?: { trangThai?: string | null } | null }
      | undefined;
    if (!th || th.hoSoPhanPhoi?.trangThai === "co-giay") {
      payload.logger.info(`giay_g_energy ${g.slug}: không có hãng hoặc đã có giấy, bỏ qua`);
      continue;
    }
    const co = (await payload.find({ collection: "media", where: { filename: { equals: g.tep } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as { id: number } | undefined;
    const media =
      co ??
      ((await payload.create({
        collection: "media",
        data: { alt: g.alt } as never,
        file: (() => {
          const data = readFileSync(path.resolve(THU_MUC, g.tep));
          return { data, mimetype: "image/jpeg", name: g.tep, size: data.length };
        })(),
        req,
        overrideAccess: true,
        context: { heThong: true },
      })) as unknown as { id: number });
    await payload.update({
      collection: "thuong-hieu",
      id: th.id,
      data: {
        ...(th.huyHieu?.trim() ? {} : { huyHieu: g.huyHieu }),
        hoSoPhanPhoi: { trangThai: "co-giay", donViCap: g.donViCap, phamVi: g.phamVi, hieuLucTu: g.tu, hieuLucDen: g.den, anhGiay: [media.id] },
        xacMinh: { nguoi: "Nguyễn Đức Mạnh", vaiTro: "khac", ngay: "2026-12-01T00:00:00.000Z", canCu: g.canCu },
      } as never,
      depth: 0,
      req,
      overrideAccess: true,
      context: { nhapWordPress: true },
    });
    payload.logger.info(`giay_g_energy ${g.slug}: đã ghi giấy (${g.donViCap}, đến ${g.den.slice(0, 10)})`);
  }
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS (Thương hiệu → Hồ sơ phân phối).
}
