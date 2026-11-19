import { NextResponse, type NextRequest } from "next/server";

/**
 * Proxy TẠM (T008) — chỉ chuẩn hóa đường dẫn: chữ thường và dấu "/" cuối, trả đúng một 301.
 * T021 thay bằng bản đầy đủ: tra chuyển hướng và bảng Đường dẫn theo contracts/duong-dan.md.
 *
 * next.config.ts bật skipProxyUrlNormalize nên proxy thấy URL gốc; yêu cầu điều hướng nội bộ (RSC) được cho qua.
 */
export function proxy(request: NextRequest) {
  if (request.headers.has("rsc") || request.headers.has("next-router-prefetch")) return NextResponse.next();

  const url = request.nextUrl;
  let pathname: string;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return NextResponse.next(); // %xx hỏng: để trang 404 xử lý
  }

  const lastSegment = pathname.split("/").pop() ?? "";
  const isFile = lastSegment.includes(".");
  let canonical = pathname.toLowerCase();
  if (!isFile && !canonical.endsWith("/")) canonical += "/";

  if (canonical === pathname) return NextResponse.next();

  const target = new URL(url.toString());
  target.pathname = canonical;
  return NextResponse.redirect(target, 301);
}

export const config = {
  // Bỏ qua tài nguyên nội bộ, trang quản trị, API và tệp có đuôi (contracts/duong-dan.md bước 2).
  // Tệp có đuôi (favicon.ico, icon.png, robots.txt, sitemap.xml, llms.txt…) đã bị loại bởi mẫu cuối.
  matcher: ["/((?!_next/|api/|admin(?:/|$)|wp-content/|media/|.*\\.[a-z0-9]+$).*)"],
};
