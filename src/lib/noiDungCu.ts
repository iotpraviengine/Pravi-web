/**
 * Chuẩn hoá nội dung HTML chuyển từ web SKV cũ để hiện trong template mới (23/11). Dùng sau lamSachHtml (đã bỏ font, màu,
 * style lạ). Không đổi dữ liệu trong CSDL — chỉ cách hiển thị, nên chạy lại bộ nhập không ảnh hưởng.
 * - Bỏ đoạn chỉ có đường dẫn (YouTube… đã có mục Video riêng), đoạn trống, dòng ">>> Xem thêm" trỏ sang trang khác.
 * - Bỏ khối quảng cáo cuối bài ("SKV Lighting – Nhà phân phối…", "Vì sao chọn SKV", hotline, "Đặt hàng ngay") vì template
 *   đã có liên hệ, báo giá và phân phối chính hãng.
 * - `boBang`: bỏ bảng và tiêu đề "Thông số…" (thông số đã ở bảng riêng của template).
 * - Lấy đoạn mở đầu đủ nghĩa làm mô tả ngắn (cắt ở ranh giới câu, bỏ câu kiểu "hãy cùng SKV tìm hiểu") và bỏ nó khỏi bài.
 * - Hạ cấp tiêu đề (h1/h2 → h3…) để nằm dưới h2 của khối; ảnh tải lười.
 */
import { parse, type HTMLElement } from "node-html-parser";

const QUANG_CAO = /^(skv( lighting)?\s*[–\-:]|vì sao (nên )?chọn|tại sao (nên )?(chọn|lựa chọn|mua)|lý do (nên )?chọn|cam kết của skv|mua .* (ở|tại) đâu|địa chỉ (mua|bán|phân phối))/i;
const DONG_RAO = /(liên hệ ngay|đặt hàng ngay|gọi ngay|hotline|0968\s?240\s?789|024\.?\s?6686|zalo:)/i;
/** Đoạn tự giới thiệu/cam kết của SKV chen giữa bài (template đã có phân phối chính hãng, liên hệ). */
const QUANG_CAO_DOAN = /(skv (cam kết|tự hào|là đơn vị)|đơn vị (nhập khẩu|phân phối|cung cấp)[^.]*chính hãng|cam kết mang (đến|lại))/i;
const CHI_URL = /^\s*(https?:\/\/\S+|www\.\S+)\s*$/i;
const XEM_THEM = /^\s*(>>>|»|→)?\s*(xem (nhiều hơn|thêm|chi tiết)|tham khảo thêm|đọc thêm)\b/i;
const MO_DAU_THUA = /(vậy|hãy cùng|cùng skv|trong bài viết này|bài viết dưới đây)[^.?!]*[.?!]?\s*$/i;

const capTieuDe = (el: HTMLElement) => Number(/^h([1-6])$/i.exec(el.tagName ?? "")?.[1] ?? 0);

export type NoiDungChuan = { html: string; doanDau: string };

const KHOI = new Set(["h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "table", "figure", "div", "blockquote", "p", "iframe", "video", "hr", "section"]);

/**
 * Dựng lại đoạn văn như WordPress (wpautop): bài cũ lưu chữ thô, xuống dòng thành <br>. Hai <br> liền nhau (bỏ qua khoảng
 * trắng) = sang đoạn mới; chữ/inline nằm giữa các khối được bọc <p>; <br> và khoảng trắng thừa trong ul/ol bị bỏ.
 */
function dungDoan(goc: HTMLElement) {
  for (const ds of goc.querySelectorAll("ul,ol")) {
    for (const n of [...ds.childNodes]) if ((n as HTMLElement).tagName === "BR" || (n.nodeType === 3 && !n.rawText.trim())) n.remove();
  }
  const ra: string[] = [];
  let dem: string[] = [];
  let soBr = 0;
  const xa = () => {
    const h = dem.join("").replace(/^(\s|<br\s*\/?>)+|(\s|<br\s*\/?>)+$/gi, "");
    if (h.replace(/<br\s*\/?>/gi, "").trim()) ra.push(`<p>${h}</p>`);
    dem = [];
  };
  for (const n of [...goc.childNodes]) {
    const tag = (n as HTMLElement).tagName?.toLowerCase();
    if (tag === "br") {
      soBr++;
      if (soBr >= 2) xa();
      else dem.push("<br>");
      continue;
    }
    if (n.nodeType === 3 && !n.rawText.trim()) {
      dem.push(n.rawText);
      continue;
    }
    soBr = 0;
    if (tag && KHOI.has(tag)) {
      xa();
      ra.push(n.toString());
    } else dem.push(n.toString());
  }
  xa();
  return parse(ra.join("\n"));
}

export function chuanHoaNoiDungCu(
  htmlSach: string,
  { boBang = false, layDoanDau = true, haCap = true, giuVideo = false }: { boBang?: boolean; layDoanDau?: boolean; haCap?: boolean; giuVideo?: boolean } = {},
): NoiDungChuan {
  const goc = dungDoan(parse(htmlSach));
  if (boBang) {
    goc.querySelectorAll("table").forEach((t) => t.remove());
    goc.querySelectorAll("h1,h2,h3,h4,h5,h6").forEach((t) => {
      if (/thông số|thong so|specification/i.test(t.textContent)) t.remove();
    });
  }
  // Khối quảng cáo: tiêu đề khớp → bỏ tiêu đề và mọi phần tử sau nó tới tiêu đề cùng cấp hoặc cao hơn.
  for (const h of goc.querySelectorAll("h1,h2,h3,h4,h5,h6")) {
    if (!h.parentNode || !QUANG_CAO.test(h.textContent.trim())) continue;
    const cap = capTieuDe(h);
    let n = h.nextElementSibling;
    while (n && !(capTieuDe(n) && capTieuDe(n) <= cap)) {
      const sau = n.nextElementSibling;
      n.remove();
      n = sau;
    }
    h.remove();
  }
  // Video YouTube nhúng trong bài: trang đã có mục Video riêng (và khung nhúng cũ hay tự phát) → bỏ khỏi bài.
  // (bài viết: giữ video nhưng tắt tự phát).
  goc.querySelectorAll("iframe").forEach((f) => {
    const src = f.getAttribute("src") ?? "";
    if (!/youtube|youtu\.be/i.test(src)) return;
    if (giuVideo) f.setAttribute("src", src.replace(/([?&])(autoplay|mute|loop)=1/g, "$1$2=0"));
    else f.remove();
  });
  for (const p of goc.querySelectorAll("p,li,blockquote")) {
    const t = p.textContent.replace(/ /g, " ").trim();
    const coAnh = p.querySelector("img,iframe,video");
    if (coAnh) continue;
    if (!t || CHI_URL.test(t) || XEM_THEM.test(t) || (DONG_RAO.test(t) && t.length < 220) || (QUANG_CAO_DOAN.test(t) && t.length < 500)) p.remove();
  }
  let doanDau = "";
  if (layDoanDau) {
    const p = goc.querySelectorAll("p").find((x) => !x.querySelector("img,iframe") && x.textContent.trim().length > 60);
    if (p) {
      const cau = p.textContent.replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+/);
      let ra = "";
      for (const c of cau) {
        if (MO_DAU_THUA.test(c) || /\?$/.test(c)) break;
        if ((ra + " " + c).trim().length > 280 && ra) break;
        ra = (ra + " " + c).trim();
      }
      if (ra.length > 40) {
        doanDau = ra;
        p.remove();
      }
    }
  }
  goc.querySelectorAll("img").forEach((i) => {
    i.setAttribute("loading", "lazy");
    i.setAttribute("decoding", "async");
  });
  const tho = goc.toString();
  const html = !haCap
    ? tho
    : tho
    .replace(/<(\/?)h4(\s|>)/gi, "<$1h5$2")
    .replace(/<(\/?)h3(\s|>)/gi, "<$1h4$2")
    .replace(/<(\/?)h[12](\s|>)/gi, "<$1h3$2");
  const conChu = html.replace(/<[^>]+>/g, "").replace(/&nbsp;|\s/g, "").length > 0 || /<img/i.test(html);
  return { html: conChu ? html : "", doanDau };
}
