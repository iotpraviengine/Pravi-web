import { readFileSync } from "node:fs";
import path from "node:path";

import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 01/12 (Mạnh gửi "Đợt 1-01.12.2026- chứng nhận đại lý Hồ Gia.rar"): giấy chứng nhận của DJPOWER, MUXWAVE, Yellow River vào
 * hồ sơ phân phối của hãng (trang hãng hiện giấy khi "có giấy", đã xác minh, còn hiệu lực). Chép ĐÚNG chữ trên giấy:
 * - DJPOWER: "Certificate of Long-Term Strategic Partnership", Guangzhou DJPOWER Electronic Technology Co., Ltd. → HO GIA
 *   ITS., JSC, 2026.08–2027.12 (ảnh chụp tấm biển, đã cắt khung). Là ĐỐI TÁC CHIẾN LƯỢC, không ghi là nhà phân phối.
 * - MUXWAVE: Distributor, sản phẩm "LED Holographic Invisible Screen", khu vực Vietnam, 1/1/2026–31/12/2027, Shenzhen MUXWAVE
 *   Technology Co., Ltd.; "Non-exclusive authorization, distribution scope does not include online sales".
 * - Yellow River: "Authorized Distributor" — "one of the representative in Vietnam", Guangdong Yellow River Lighting
 *   Technology Limited, hết hạn 31/05/2027 (giấy không ghi ngày bắt đầu).
 * Huy hiệu (dòng "SKV Lighting là … <hãng>" ở trang sản phẩm/nhóm) theo đúng giấy; chỉ ghi khi đang trống.
 * NovaStar trong đợt này trùng giấy đã có (120000). BOE, G-Energy, HVAS: tệp trong gói không giải nén được (tên tệp lỗi mã).
 * Bỏ qua hãng đã "có giấy" (đã nhập tay). Chạy lại an toàn.
 */
type Giay = { slug: string; tep: string; alt: string; donViCap: string; phamVi: string; tu: string | null; den: string; huyHieu: string; canCu: string };
const DS: Giay[] = [
  {
    slug: "djpower",
    tep: "djpower-doi-tac-chien-luoc-2026-2027.jpg",
    alt: "Giấy chứng nhận DJPOWER: đối tác chiến lược dài hạn (Certificate of Long-Term Strategic Partnership) cấp cho HO GIA ITS., JSC, 2026.08–2027.12",
    donViCap: "Guangzhou DJPOWER Electronic Technology Co., Ltd.",
    phamVi: "Đối tác chiến lược dài hạn (Certificate of Long-Term Strategic Partnership)",
    tu: "2026-08-01T00:00:00.000Z",
    den: "2027-12-31T00:00:00.000Z",
    huyHieu: "Đối tác chiến lược dài hạn của",
    canCu: "Tấm chứng nhận DJPOWER (ảnh chụp) trong gói chứng nhận đại lý Hồ Gia đợt 1, Mạnh gửi 01/12/2026",
  },
  {
    slug: "muxwave",
    tep: "muxwave-nha-phan-phoi-2026-2027.jpg",
    alt: "Giấy ủy quyền MUXWAVE: Công ty Hồ Gia là nhà phân phối màn hình LED Holographic Invisible Screen tại Việt Nam, 01/01/2026 – 31/12/2027, không độc quyền",
    donViCap: "Shenzhen MUXWAVE Technology Co., Ltd.",
    phamVi: "Nhà phân phối màn hình LED holographic tàng hình tại Việt Nam (Distributor — LED Holographic Invisible Screen; non-exclusive, không gồm bán online)",
    tu: "2026-01-01T00:00:00.000Z",
    den: "2027-12-31T00:00:00.000Z",
    huyHieu: "Nhà phân phối",
    canCu: "Giấy ủy quyền MUXWAVE (PDF) trong gói chứng nhận đại lý Hồ Gia đợt 1, Mạnh gửi 01/12/2026",
  },
  {
    slug: "yellow-river",
    tep: "yellow-river-nha-phan-phoi-2027.jpg",
    alt: "Giấy chứng nhận Yellow River: nhà phân phối ủy quyền (Authorized Distributor), một trong các đại diện tại Việt Nam, hết hạn 31/05/2027",
    donViCap: "Guangdong Yellow River Lighting Technology Limited",
    phamVi: "Nhà phân phối ủy quyền tại Việt Nam (Authorized Distributor — one of the representative in Vietnam)",
    tu: null,
    den: "2027-05-31T00:00:00.000Z",
    huyHieu: "Nhà phân phối ủy quyền",
    canCu: "Giấy Authorized Distributor Yellow River (PNG) trong gói chứng nhận đại lý Hồ Gia đợt 1, Mạnh gửi 01/12/2026",
  },
];
const THU_MUC = "src/migrations/du-lieu/giay-dot1";

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  for (const g of DS) {
    const th = (await payload.find({ collection: "thuong-hieu", where: { slug: { equals: g.slug } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as
      | { id: number; huyHieu?: string | null; hoSoPhanPhoi?: { trangThai?: string | null } | null }
      | undefined;
    if (!th || th.hoSoPhanPhoi?.trangThai === "co-giay") {
      payload.logger.info(`giay_dot1 ${g.slug}: không có hãng hoặc đã có giấy, bỏ qua`);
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
    payload.logger.info(`giay_dot1 ${g.slug}: đã ghi giấy (${g.donViCap}, đến ${g.den.slice(0, 10)})`);
  }
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS (Thương hiệu → Hồ sơ phân phối).
}
