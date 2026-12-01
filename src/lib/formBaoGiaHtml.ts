/**
 * Trang form báo giá trả lại khi gửi KHÔNG JavaScript mà sai dữ liệu (contracts/bao-gia-api.md: mã 422, giữ giá trị đã
 * nhập, lỗi cạnh từng ô, tóm tắt lỗi ở đầu form). HTML thuần, CSS nội tuyến — không phụ thuộc bundle của Next.
 */
import { TEN_HIEN_THI } from "./site";
import { KHI_NAO_CAN, LOAI_CONG_TRINH, LOAI_SAN_PHAM, MOI_TRUONG } from "./kiemSoDienThoai";

const e = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const TEN_O: Record<string, string> = {
  soDienThoai: "Số điện thoại hoặc Zalo",
  dienTich: "Diện tích màn",
  loaiCongTrinh: "Loại công trình",
  khiNaoCan: "Khi nào cần",
  hoTen: "Họ tên",
  moTa: "Mô tả nhu cầu",
  sanPham: "Model quan tâm",
  soLuong: "Số lượng",
  moiTruong: "Môi trường lắp",
  khuVuc: "Khu vực",
  emailKhach: "Email",
  loaiSanPham: "Loại sản phẩm cần tư vấn",
};

export function trangFormLoi(gt: Record<string, string>, loi: Record<string, string>, hotline: string): string {
  // Form nhanh ở nút nổi (28/11) gửi loaiSanPham và không có họ tên: trang lỗi giữ đúng hai ô bắt buộc của nó.
  const nhanh = "loaiSanPham" in gt;
  const o = (ten: string) => (loi[ten] ? `<p class="loi" id="${ten}-loi">${e(loi[ten])}</p>` : "");
  const aria = (ten: string) => (loi[ten] ? ` aria-invalid="true" aria-describedby="${ten}-loi"` : "");
  const chon = (ten: string, ds: readonly string[]) =>
    `<select name="${ten}" id="${ten}"${aria(ten)}><option value="">Chọn…</option>${ds.map((v) => `<option${(gt[ten] ?? "").trim() === v ? " selected" : ""}>${e(v)}</option>`).join("")}</select>`;
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>Kiểm tra lại thông tin – ${TEN_HIEN_THI}</title>
<style>
body{margin:0;font:17px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif;background:#0a0c0f;color:#f5f5f7}
main{max-width:560px;margin:0 auto;padding:40px 16px}h1{font-size:28px;line-height:1.2;margin:0 0 16px}
a{color:#ff7a5c}.tom{border:1px solid #ff7a5c;padding:12px 16px;margin:0 0 24px}.tom ul{margin:8px 0 0;padding-left:20px}
label{display:block;font-weight:600;margin:18px 0 6px}input,select,textarea{width:100%;box-sizing:border-box;min-height:44px;padding:10px 12px;font:inherit;background:#16181c;color:#f5f5f7;border:1px solid #55585e}
[aria-invalid=true]{border-color:#ff7a5c}.loi{color:#ff9c84;margin:6px 0 0;font-size:15px}
button{margin-top:24px;min-height:48px;padding:0 24px;font:inherit;font-weight:600;background:#c8321a;color:#fff;border:0;border-radius:999px;cursor:pointer}
.an{position:absolute;left:-10000px}
</style></head><body><main>
<h1>Kiểm tra lại thông tin</h1>
<div class="tom" role="alert" tabindex="-1"><b>Còn ${Object.keys(loi).length} chỗ cần sửa:</b><ul>${Object.keys(loi)
    .map((k) => `<li><a href="#${k}">${e(TEN_O[k] ?? k)}</a>: ${e(loi[k])}</li>`)
    .join("")}</ul></div>
<form method="post" action="/api/bao-gia" novalidate>
<label for="soDienThoai">Số điện thoại hoặc Zalo *</label>
<input id="soDienThoai" name="soDienThoai" type="tel" inputmode="tel" autocomplete="tel" required value="${e(gt.soDienThoai)}"${aria("soDienThoai")}>${o("soDienThoai")}
<label for="loaiCongTrinh">Loại công trình</label>${chon("loaiCongTrinh", LOAI_CONG_TRINH)}${o("loaiCongTrinh")}
<label for="dienTich">Diện tích màn, m²</label>
<input id="dienTich" name="dienTich" inputmode="decimal" value="${e(gt.dienTich)}"${aria("dienTich")}>${o("dienTich")}
<label for="khiNaoCan">Khi nào cần</label>${chon("khiNaoCan", KHI_NAO_CAN)}${o("khiNaoCan")}
${
  nhanh
    ? `<label for="loaiSanPham">Loại sản phẩm cần tư vấn *</label>${chon("loaiSanPham", LOAI_SAN_PHAM)}${o("loaiSanPham")}`
    : `<label for="hoTen">Họ tên *</label>
<input id="hoTen" name="hoTen" autocomplete="name" required value="${e(gt.hoTen)}"${aria("hoTen")}>${o("hoTen")}`
}
${["emailKhach", "sanPham", "khuVuc"].map((k) => `<label for="${k}">${TEN_O[k]}</label><input id="${k}" name="${k}" value="${e(gt[k])}"${aria(k)}>${o(k)}`).join("")}
<label for="soLuong">Số lượng</label>
<input id="soLuong" name="soLuong" inputmode="numeric" value="${e(gt.soLuong)}"${aria("soLuong")}>${o("soLuong")}
<label for="moiTruong">Môi trường lắp</label>${chon("moiTruong", MOI_TRUONG)}${o("moiTruong")}
<label for="moTa">Mô tả nhu cầu</label>
<textarea id="moTa" name="moTa" rows="4"${aria("moTa")}>${e(gt.moTa)}</textarea>${o("moTa")}
<input type="hidden" name="trangGui" value="${e(gt.trangGui)}">
<div class="an" aria-hidden="true"><label for="website">Để trống ô này</label><input id="website" name="website" tabindex="-1" autocomplete="off"></div>
<button type="submit">Nhận báo giá</button>
</form>
<p>Hoặc gọi ngay <a href="tel:${e(hotline.replace(/[^\d+]/g, ""))}">${e(hotline)}</a>.</p>
</main></body></html>`;
}
