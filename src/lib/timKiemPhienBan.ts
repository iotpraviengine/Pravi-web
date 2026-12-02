/**
 * Trạng thái chỉ mục tìm kiếm dùng chung TRONG TIẾN TRÌNH (02/12): lamMoi(tag tim-kiem) tăng phiên bản khi sản phẩm/bài đổi,
 * timKiem.ts thấy phiên bản đổi thì bỏ bản chỉ mục đang giữ (mục vừa gỡ không còn hiện). Đặt trên globalThis vì Next có thể đóng
 * gói cùng một tệp vào nhiều lớp máy chủ (hook Payload, trang, route) — biến cấp tệp khi đó không dùng chung. Tách riêng để
 * revalidate.ts không phải nhập timKiem.ts (Payload config).
 */
type TrangThai = { phienBan: number; giu: unknown; dangDung: unknown };
const KHOA = Symbol.for("skv.timKiem.chiMuc");
export function trangThaiChiMuc(): TrangThai {
  const g = globalThis as unknown as Record<symbol, TrangThai | undefined>;
  return (g[KHOA] ??= { phienBan: 0, giu: null, dangDung: null });
}
export const phienBanChiMuc = () => trangThaiChiMuc().phienBan;
export const doiPhienBanChiMuc = () => {
  trangThaiChiMuc().phienBan++;
};
