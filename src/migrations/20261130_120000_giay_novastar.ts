import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 30/11 (Mạnh gửi ảnh giấy, mẫu trang hãng NovaStar): ghi giấy chứng nhận NovaStar vào hồ sơ phân phối sẵn có của thương hiệu
 * (T112 — trang chỉ hiện khi "có giấy", đã xác minh, còn hiệu lực; hết hạn 31/12/2026 thì tự ẩn).
 * Chép đúng chữ trên giấy: "Authorized Partner — Certificate … as Official Partner in Vietnam", valid from Nov 1, 2025 to
 * Dec 31, 2026, Xi'an NovaStar Tech Co., Ltd. — "đối tác chính thức", KHÔNG phải "độc quyền".
 * Ảnh: bản đã đăng ở bài tin skv.lighting (/wp-content/uploads/2026/05/0.jpg, cùng ảnh Mạnh gửi) — tạo Media trỏ đường dẫn
 * gốc (không chép tệp). Bỏ qua nếu hồ sơ đã có giấy (người đã nhập tay trong CMS). Chạy lại an toàn.
 */
const ANH = "/wp-content/uploads/2026/05/0.jpg";

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const th = (await payload.find({ collection: "thuong-hieu", where: { slug: { equals: "novastar" } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as
    | { id: number; hoSoPhanPhoi?: { trangThai?: string | null } | null }
    | undefined;
  if (!th) {
    payload.logger.info("giay_novastar: không có thương hiệu novastar, bỏ qua");
    return;
  }
  if (th.hoSoPhanPhoi?.trangThai === "co-giay") {
    payload.logger.info("giay_novastar: hồ sơ đã có giấy, giữ nguyên");
    return;
  }
  const co = (await payload.find({ collection: "media", where: { duongDanCu: { equals: ANH } }, limit: 1, depth: 0, req, overrideAccess: true })).docs[0] as unknown as { id: number } | undefined;
  const media =
    co ??
    ((await payload.create({
      collection: "media",
      data: {
        alt: "Giấy chứng nhận NovaStar: Công ty Cổ phần Đầu tư Phát triển Thương mại và Dịch vụ Hồ Gia là đối tác chính thức tại Việt Nam, hiệu lực 01/11/2025 – 31/12/2026",
        duongDanCu: ANH,
        filename: "novastar-giay-doi-tac-2025-2026.jpg",
        mimeType: "image/jpeg",
        width: 800,
        height: 600,
      } as never,
      req,
      overrideAccess: true,
      context: { heThong: true },
    })) as unknown as { id: number });
  await payload.update({
    collection: "thuong-hieu",
    id: th.id,
    data: {
      hoSoPhanPhoi: {
        trangThai: "co-giay",
        donViCap: "Xi'an NovaStar Tech Co., Ltd.",
        phamVi: "Đối tác chính thức tại Việt Nam (Official Partner in Vietnam)",
        hieuLucTu: "2025-11-01T00:00:00.000Z",
        hieuLucDen: "2026-12-31T00:00:00.000Z",
        anhGiay: [media.id],
      },
      xacMinh: { nguoi: "Nguyễn Đức Mạnh", vaiTro: "khac", ngay: "2026-11-30T00:00:00.000Z", canCu: "Ảnh giấy chứng nhận NovaStar Mạnh gửi 30/11/2026" },
    } as never,
    depth: 0,
    req,
    overrideAccess: true,
    context: { nhapWordPress: true },
  });
  payload.logger.info("giay_novastar: ghi giấy đối tác chính thức NovaStar 01/11/2025 – 31/12/2026");
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong CMS (Thương hiệu → NovaStar → Hồ sơ phân phối).
}
