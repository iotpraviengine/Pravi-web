"use client";

import { useEffect } from "react";

/**
 * Client Component duy nhất của trang chủ (T054, T055): chạy hiệu ứng bản duyệt sau khi HTML (Server Component) đã có.
 * Không JavaScript: trang vẫn đủ chữ, ảnh tĩnh, liên kết gọi/Zalo và form gửi được (CSS bản duyệt chỉ bật hiệu ứng khi
 * <html> có lớp `js`). Lớp `js` bật ở <head> (không nhảy bố cục); giám sát ở layout bỏ lớp này nếu chunk lỗi hoặc
 * không khởi động xong — trang về bản tĩnh đầy đủ (Codex P4-10).
 */
export function KhoiDongCanh() {
  useEffect(() => {
    let huy = false;
    // Lỗi tải hoặc khởi tạo → quay về bản tĩnh (CSS chỉ ẩn nội dung khi <html> có lớp `js`) — Codex P4-10.
    const banTinh = (e: unknown) => {
      console.warn("[trang-chu] dùng bản tĩnh:", (e as Error)?.message);
      document.documentElement.classList.remove("js", "co-3d");
    };
    const w = window as unknown as { __skvTinh?: number; __skvDaChay?: boolean };
    if (w.__skvTinh) return; // giám sát ở <head> đã chuyển về bản tĩnh → giữ nguyên, không bật lại muộn
    void import("./canh").then(({ khoiDongCanh }) => {
      if (huy || w.__skvTinh) return;
      try {
        khoiDongCanh();
        w.__skvDaChay = true;
      } catch (e) {
        banTinh(e);
        return;
      }
      // Hội trường 3D: tải lười three r170 sau khi bản 2D đã chạy (canh.ts đặt window.skvSoi).
      // Lỗi tải mô-đun 3D → giữ bản 2D đang chạy (Codex P4-20).
      void import("./hoiTruong3D").then(
        ({ khoiDongHoiTruong3D }) => {
          if (!huy) void khoiDongHoiTruong3D();
        },
        (e: unknown) => console.warn("[trang-chu] giữ bản 2D:", (e as Error)?.message),
      );
    }, banTinh);
    return () => {
      huy = true;
    };
  }, []);
  return null;
}
