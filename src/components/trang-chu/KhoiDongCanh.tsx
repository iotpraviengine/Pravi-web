"use client";

import { useEffect } from "react";

/**
 * Client Component duy nhất của trang chủ (T054, T055): chạy hiệu ứng bản duyệt sau khi HTML (Server Component) đã có.
 * Không JavaScript: trang vẫn đủ chữ, ảnh tĩnh, liên kết gọi/Zalo và form gửi được (CSS bản duyệt chỉ bật hiệu ứng khi
 * <html> có lớp `js`).
 */
export function KhoiDongCanh() {
  useEffect(() => {
    let huy = false;
    void import("./canh").then(({ khoiDongCanh }) => {
      if (huy) return;
      khoiDongCanh();
      // Hội trường 3D: tải lười three r170 sau khi bản 2D đã chạy (canh.ts đặt window.skvSoi).
      void import("./hoiTruong3D").then(({ khoiDongHoiTruong3D }) => {
        if (!huy) void khoiDongHoiTruong3D();
      });
    });
    return () => {
      huy = true;
    };
  }, []);
  return null;
}
