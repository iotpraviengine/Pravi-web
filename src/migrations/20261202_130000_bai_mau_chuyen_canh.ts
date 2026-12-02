import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 02/12 — tối ưu mẫu trang chi tiết tin tức, CHỈ bài mẫu "Nhiều nguồn hình, chuyển cảnh màn hình LED sao cho mượt?".
 * Ảnh trong bài là bộ 6 thẻ mạng xã hội, mỗi thẻ in lại đúng tiêu đề mục ngay trên nó. Chỉ bỏ ảnh thực sự lặp, không thêm thông tin:
 * - "-1": in lại tiêu đề bài, cùng nội dung ảnh đại diện đã hiện ngay dưới tiêu đề;
 * - "-2" (mục 1) và "-6" (mục 5): chỉ có tiêu đề mục + biểu tượng nhắc lại danh sách ngay bên dưới.
 * Giữ "-4" (màn PVW/PGM), "-5" (nguồn khác độ phân giải/tần số), "-3" (luồng Camera → Slide → Video → Camera), đổi alt mô tả đúng ảnh.
 * Loại bài: "kien-thuc" (giá trị có sẵn; bài hướng dẫn vận hành, không phải tin). CTA cuối bài theo chủ đề, liên kết trang nhóm Switcher.
 * Không sửa chữ hay thông số kỹ thuật của bài. Chạy lại an toàn (chỉ ghi khi còn ảnh cũ / trường trống).
 */
const SLUG = "nhieu-nguon-hinh-chuyen-canh-man-hinh-led-sao-cho-muot";
const ANH = "/wp-content/uploads/2026/11/Nhieu-nguon-hinh-chuyen-canh-man-hinh-LED-sao-cho-muot";
const BO = ["-1", "-2", "-6"];
const ALT: Record<string, string> = {
  "-4": "Bàn điều khiển chuyển cảnh với hai màn hình xem trước Preview (PVW) và đầu ra Program (PGM)",
  "-5": "Ba nguồn hình camera, laptop, video khác độ phân giải và tần số đưa vào cùng một bàn chuyển cảnh",
  "-3": "Luồng chuyển nguồn theo kịch bản chương trình: Camera, Slide, Video rồi trở lại Camera",
};
const KEU_GOI = {
  tieuDe: "Cần chọn switcher cho camera, laptop và màn LED?",
  moTa: "Gửi số nguồn Input và cấu hình màn hình LED để SKV tư vấn thiết bị chuyển cảnh phù hợp.",
  nhanLienKet: "Xem các dòng switcher",
  lienKet: "/switcher/",
};
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

type Bai = { id: number; noiDung?: string | null; loaiBai?: string | null; keuGoi?: { tieuDe?: string | null } | null };

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const b = (await payload.find({ collection: "bai-viet", where: { slug: { equals: SLUG } }, limit: 1, depth: 0, req, overrideAccess: true, select: { noiDung: true, loaiBai: true, keuGoi: true } }))
    .docs[0] as unknown as Bai | undefined;
  if (!b) {
    payload.logger.info("bai_mau_chuyen_canh: không có bài, bỏ qua");
    return;
  }
  let html = b.noiDung ?? "";
  for (const h of BO) html = html.replace(new RegExp(`\\s*<a href="${esc(ANH + h)}\\.jpg"><img [^>]*></a>`, "g"), "");
  for (const [h, alt] of Object.entries(ALT))
    html = html.replace(new RegExp(`(<img src="${esc(ANH + h)}\\.jpg" alt=")[^"]*"`), `$1${alt}"`);
  const data: Record<string, unknown> = {};
  if (html !== b.noiDung) data.noiDung = html;
  if (!b.loaiBai || b.loaiBai === "tin-tuc") data.loaiBai = "kien-thuc";
  if (!b.keuGoi?.tieuDe) data.keuGoi = KEU_GOI;
  if (!Object.keys(data).length) {
    payload.logger.info("bai_mau_chuyen_canh: đã sửa trước đó, giữ nguyên");
    return;
  }
  await payload.update({ collection: "bai-viet", id: b.id, data: data as never, depth: 0, req, overrideAccess: true, context: { nhapWordPress: true } });
  payload.logger.info(`bai_mau_chuyen_canh: đã ghi ${Object.keys(data).join(", ")}`);
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  // Ảnh đã bỏ khôi phục được từ phiên bản trước của bài (_bai_viet_v) trong trang quản trị; không tự hoàn tác nội dung.
  payload.logger.info("bai_mau_chuyen_canh: hoàn tác nội dung qua lịch sử phiên bản của bài");
}
