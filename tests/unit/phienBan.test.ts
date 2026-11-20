import { describe, expect, it } from "vitest";

import { BaiViet } from "../../src/collections/BaiViet";
import { ChuyenMuc } from "../../src/collections/ChuyenMuc";
import { CongTrinh } from "../../src/collections/CongTrinh";
import { NhomSanPham } from "../../src/collections/NhomSanPham";
import { SanPham } from "../../src/collections/SanPham";
import { Trang } from "../../src/collections/Trang";

/**
 * Codex P5-01: proxy phân giải URL bằng bản `published` trong LỊCH SỬ phiên bản → mọi bộ có đường dẫn công khai phải giữ
 * toàn bộ lịch sử (maxPerDoc: 0). Giới hạn mặc định (100) có thể đẩy bản đã xuất bản cuối cùng ra ngoài sau nhiều lần lưu nháp.
 */
describe("phiên bản của bộ có URL không bị dọn", () => {
  for (const bo of [SanPham, NhomSanPham, BaiViet, ChuyenMuc, Trang, CongTrinh]) {
    it(bo.slug, () => {
      const v = bo.versions as { drafts?: unknown; maxPerDoc?: number };
      expect(v.drafts).toBeTruthy();
      expect(v.maxPerDoc).toBe(0);
    });
  }
});
