import type { MigrateDownArgs, MigrateUpArgs } from "@payloadcms/db-postgres";

/**
 * 25/11 (người dùng: "sửa cả hai"):
 * 1. 31 liên kết hỏng nằm sẵn trong nội dung bài cũ (hỏng từ web WordPress, ví dụ /man-hinh-led/-bi-den/) → thêm chuyển
 *    hướng 301 tới đúng trang đang sống. Không sửa nội dung bài; người đọc bấm vào là tới trang đúng.
 * 2. Sản phẩm ghi sai hãng: YellowRiver ghi Novastar / chưa rõ hãng, DJPOWER chưa rõ hãng, hàng mang mã SKV chưa rõ hãng.
 *    Module BOE BTX-FL018A (đang ghi FilmBase) chưa đổi, chờ xác nhận.
 * Chạy lại an toàn: chuyển hướng đã có thì bỏ qua; sản phẩm đã đúng hãng thì bỏ qua.
 */
const CHUYEN: [string, string][] = [
  ["chon-bo-xu-ly-man-hinh-led", "/bo-xu-ly-hinh-anh-va-dieu-khien/"],
  ["he-thong-man-hinh-led", "/man-hinh-led/"],
  ["so-sanh-may-tao-khoi-dung-djpower-h-20v-va-djpower-h-ip20v", "/so-sanh-djpower-h-20v-va-djpower-h-ip20v/"],
  ["review-den-moving-head-beam-letelees-le-beam-300", "/review-den-moving-head-beam-litelees-le-beam-300/"],
  ["thi-cong-man-hinh-led-p2-5-indoor-tai-taki-academy-ha-noi/thi-cong-man-hinh-led-p2-5-indoor-tai-hoc-vien-taki-academy-ha-noi-9", "/thi-cong-man-hinh-led-p2-5-indoor-tai-taki-academy-ha-noi/"],
  ["thi-cong-man-hinh-led-p2-5-indoor-tai-taki-academy-ha-noi/thi-cong-man-hinh-led-p2-5-indoor-tai-hoc-vien-taki-academy-ha-noi-5", "/thi-cong-man-hinh-led-p2-5-indoor-tai-taki-academy-ha-noi/"],
  ["thi-cong-man-hinh-led-p10-outdoor-yen-phong-bac-ninh/thi-cong-man-hinh-led-p10-outdoor-tai-ubnd-huyen-yen-phong-bac-ninh-13", "/thi-cong-man-hinh-led-p10-outdoor-yen-phong-bac-ninh/"],
  ["thi-cong-man-hinh-led-p10-outdoor-yen-phong-bac-ninh/thi-cong-man-hinh-led-p10-outdoor-tai-ubnd-huyen-yen-phong-bac-ninh", "/thi-cong-man-hinh-led-p10-outdoor-yen-phong-bac-ninh/"],
  ["phu-kien-man-led/video-processor", "/bo-xu-ly-hinh-anh-va-dieu-khien/"],
  ["man-hinh-led/-poster-la-gi", "/man-hinh-led-poster-la-gi/"],
  ["man-hinh-led/-di-dong", "/man-hinh-led-di-dong/"],
  ["man-hinh-led/-online-hay-offline", "/man-hinh-led-online-hay-offline/"],
  ["man-hinh-led/-cong-tu-a-z-nhung-thong-tin-can-biet", "/man-hinh-led-cong-tu-a-z-nhung-thong-tin-can-biet/"],
  ["man-hinh-led/-hinh-khoi-la-gi", "/man-hinh-led-hinh-khoi-la-gi/"],
  ["man-hinh-led/-tuong-tac", "/man-hinh-led-tuong-tac/"],
  ["man-hinh-led/-quang-cao-ngoai-troi-su-dung-nhung-loai-module-led-nao", "/man-hinh-led-quang-cao-ngoai-troi-su-dung-nhung-loai-module-led-nao/"],
  ["man-hinh-led/-tron-la-gi-phan-loai-chuc-nang-va-ung-dung", "/man-hinh-led-tron-la-gi/"],
  ["man-hinh-led/-chay-chu-la-gi", "/man-hinh-led-chay-chu-la-gi/"],
  ["man-hinh-led/-bi-den", "/man-hinh-led-bi-den/"],
  ["man-hinh-led/-gob-va-5-tinh-nang-vat-ly-vuot-troi", "/man-hinh-led-gob-va-5-tinh-nang-vat-ly-vuot-troi/"],
  ["man-hinh-led/-ngoai-troi", "/man-hinh-led-ngoai-troi/"],
  ["may-phun-tuyet-2000w-sm1", "/may-phun-tuyet-2000w-skv-sm2000/"],
  ["danh-muc-san-pham/man-hinh-led", "/man-hinh-led/"],
  ["danh-muc-san-pham/den-san-khau", "/den-san-khau/"],
  ["may-phun-khoi-500w-led/-led", "/may-phun-khoi-500w-led/"],
  ["den-san-khau/den-chop-led", "/den-san-khau/"],
  ["den-san-khau/den-chieu-logo", "/den-chieu-logo/"],
  ["den-san-khau/den-hieu-ung", "/den-san-khau/"],
  ["den-san-khau/-skv", "/den-san-khau/"],
  ["den-led-pixcel-bar-yr-lb0340t", "/den-led-pixel-bar-yr-lb0340t/"],
  ["thiet-bi-hieu-ung-san-khau/may-phun-khoi", "/may-tao-khoi/"],
];

/** Sửa hãng: slug sản phẩm → slug hãng. Hàng mang mã SKV (đèn chiếu logo SKV-…) lấy theo tên ở dưới. */
const HANG: Record<string, string> = {
  "den-blinder-4x100w": "yellow-river",
  "ban-dieu-khien-anh-sang-yellowriver-yr-380": "yellow-river",
  "djpower-h-sip7": "djpower",
  "may-tao-khoi-haze-djpower-dhz-670": "djpower",
};

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const ctx = { heThong: true, nhapWordPress: true };
  let soCh = 0;
  for (const [tu, den] of CHUYEN) {
    const co = await payload.find({ collection: "chuyen-huong", where: { tu: { equals: tu } }, limit: 1, depth: 0, req, overrideAccess: true });
    if (co.docs.length) continue;
    await payload.create({ collection: "chuyen-huong", data: { tu, den, lyDo: "gop", ghiChu: "Liên kết hỏng sẵn trong nội dung bài cũ (25/11)" } as never, req, overrideAccess: true, context: ctx });
    soCh++;
  }
  if (soCh) {
    const g = await payload.findGlobal({ slug: "phien-ban-url", req, overrideAccess: true });
    await payload.updateGlobal({ slug: "phien-ban-url", data: { so: Number((g as { so?: number }).so ?? 0) + 1 } as never, req, overrideAccess: true, context: ctx });
  }

  const hangR = await payload.find({ collection: "thuong-hieu", limit: 100, depth: 0, req, overrideAccess: true, select: { slug: true } });
  const idHang = new Map((hangR.docs as unknown as { id: number; slug: string }[]).map((h) => [h.slug, h.id]));
  const chuaRo = idHang.get("chua-ro-hang");
  const spR = await payload.find({ collection: "san-pham", limit: 0, pagination: false, depth: 0, req, overrideAccess: true, select: { slug: true, ten: true, thuongHieu: true } });
  let soSp = 0;
  for (const sp of spR.docs as unknown as { id: number; slug: string; ten: string; thuongHieu: number | { id: number } }[]) {
    const hienTai = typeof sp.thuongHieu === "object" ? sp.thuongHieu?.id : sp.thuongHieu;
    let moi = HANG[sp.slug];
    if (!moi && hienTai === chuaRo && /\bSKV[-\s]/i.test(sp.ten)) moi = "skv";
    const id = moi ? idHang.get(moi) : undefined;
    if (!id || id === hienTai) continue;
    await payload.update({ collection: "san-pham", id: sp.id, data: { thuongHieu: id, _status: "published" } as never, depth: 0, req, overrideAccess: true, context: ctx });
    soSp++;
  }
  payload.logger.info(`lien_ket_hong_va_hang: ${soCh} chuyển hướng mới, ${soSp} sản phẩm sửa hãng`);
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Không gỡ: sửa trong trang quản trị hoặc khôi phục bản sao lưu.
}
