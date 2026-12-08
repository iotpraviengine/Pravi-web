/**
 * Làm sạch HTML nhập từ WordPress (T027) — research 6 "Làm sạch HTML nhập".
 * - Shortcode [..]: thay bằng nội dung tương đương nếu biết (caption, embed), còn lại bỏ và ghi báo cáo.
 * - Bỏ script/style/iframe lạ, thuộc tính sự kiện (onclick…), giữ ảnh, bảng, liên kết, iframe YouTube.
 * - Liên kết nội bộ tuyệt đối (https://skv.lighting/…) → tương đối (/…).
 */
import sanitizeHtml from "sanitize-html";

export type GhiChuLamSach = { shortcodeBo: string[]; lienKetNoiBo: number };

const MIEN_NOI_BO = /^https?:\/\/(www\.)?skv\.lighting(?=\/|$)/i;
const NHUNG_CHO_PHEP = /^(https?:)?\/\/(www\.)?(youtube\.com|youtube-nocookie\.com|player\.vimeo\.com|www\.google\.com\/maps)\//i;

/** Shortcode WordPress — CHỈ dùng khi nhập từ WordPress (lamSachHtmlNhap), không dùng khi lưu/dựng trang (Codex P5-12). */
export function xuLyShortcodeWp(html: string, ghi: GhiChuLamSach): string {
  // [caption ...]<img ...> Chú thích[/caption] → <figure><img><figcaption>
  let s = html.replace(/\[caption[^\]]*\]([\s\S]*?)\[\/caption\]/gi, (_m, ben: string) => {
    const anh = ben.match(/<img[^>]*>/i)?.[0] ?? "";
    const chuThich = ben.replace(/<a[^>]*>\s*<img[^>]*>\s*<\/a>|<img[^>]*>/i, "").trim();
    return `<figure>${anh}${chuThich ? `<figcaption>${chuThich}</figcaption>` : ""}</figure>`;
  });
  // [embed]url[/embed] → liên kết
  s = s.replace(/\[embed[^\]]*\]([\s\S]*?)\[\/embed\]/gi, (_m, url: string) => `<p><a href="${url.trim()}">${url.trim()}</a></p>`);
  // Shortcode còn lại (vc_row, et_pb, contact-form-7, gallery…): bỏ thẻ mở/đóng, giữ nội dung bên trong. Chỉ nhận đúng
  // dạng shortcode: tên viết thường, thuộc tính dạng khóa="giá trị" — chữ thường trong ngoặc vuông như "[Fine Grayscale]"
  // hay "[22bit+]" là văn, giữ nguyên.
  s = s.replace(/\[\/?([a-z][a-z0-9_-]*)((?:\s+[a-z_][a-z0-9_-]*(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s\]"']+))?)*)\s*\/?\]/g, (m, ten: string) => {
    ghi.shortcodeBo.push(ten.toLowerCase());
    return "";
  });
  return s;
}

/**
 * Làm sạch HTML khi LƯU và khi DỰNG trang: không nhận diện shortcode (nội dung đã lưu là HTML; chữ "[xyz]" — kể cả đến từ
 * thực thể &#91;xyz&#93; đã giải mã ở lần trước — là văn và giữ nguyên). Phép bất biến: làm sạch lần hai không đổi gì.
 */
export function lamSachHtml(html: string): { html: string; ghi: GhiChuLamSach } {
  return lamSachTrong(html ?? "", { shortcodeBo: [], lienKetNoiBo: 0 });
}

/** Làm sạch HTML NHẬP từ WordPress: xử lý shortcode trên bản gốc (một lần) rồi làm sạch như khi lưu. */
export function lamSachHtmlNhap(html: string): { html: string; ghi: GhiChuLamSach } {
  const ghi: GhiChuLamSach = { shortcodeBo: [], lienKetNoiBo: 0 };
  return lamSachTrong(xuLyShortcodeWp(html ?? "", ghi), ghi);
}

function lamSachTrong(nguon: string, ghi: GhiChuLamSach): { html: string; ghi: GhiChuLamSach } {
  // Nội dung BÊN TRONG iframe (vd span bookmark của TinyMCE) không bao giờ hiển thị và bị escape thêm một lớp mỗi lần làm
  // sạch (&lt; → &amp;lt; → &amp;amp;lt;…) — bỏ hẳn để làm sạch là phép bất biến (Codex P5-05: lưu lại không đổi nội dung).
  const truoc = nguon
    .replace(/(<iframe\b[^>]*>)[\s\S]*?(<\/iframe>)/gi, "$1$2")
    // Khung chú thích ảnh WordPress cũ <dl id="attachment_…"><dt>ảnh</dt></dl> không phải danh sách định nghĩa (axe
    // definition-list, quét 08/12: có <br> lẫn giữa dt) → khối div. Bất biến: lần sau không còn dl.
    .replace(/<dl\b([^>]*\bid="attachment_[^"]*"[^>]*)>([\s\S]*?)<\/dl>/gi, (_m, tt: string, ben: string) => `<div${tt}>${ben.replace(/<(\/?)d[td]\b[^>]*>/gi, "<$1div>")}</div>`);
  const sach = sanitizeHtml(truoc, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img", "figure", "figcaption", "iframe", "h1", "h2", "video", "source"]),
    allowedAttributes: {
      a: ["href", "title", "target", "rel", "aria-label"],
      img: ["src", "alt", "title", "width", "height", "srcset", "sizes", "loading"],
      iframe: ["src", "width", "height", "allow", "allowfullscreen", "title"],
      video: ["src", "controls", "poster", "width", "height"],
      source: ["src", "type"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan", "scope"],
      "*": ["id"],
    },
    // Mẫu bài viết chung (26/11): khối lưu ý giữa bài — <aside class="luu-y|canh-bao|meo|khuyen-nghi">.
    allowedClasses: { aside: ["luu-y", "canh-bao", "meo", "khuyen-nghi"] },
    allowedIframeHostnames: ["www.youtube.com", "youtube.com", "www.youtube-nocookie.com", "player.vimeo.com", "www.google.com"],
    exclusiveFilter: (frame) => frame.tag === "iframe" && !NHUNG_CHO_PHEP.test(frame.attribs.src ?? ""),
    transformTags: {
      a: (tag, attribs) => {
        if (attribs.href && MIEN_NOI_BO.test(attribs.href)) {
          ghi.lienKetNoiBo++;
          attribs.href = attribs.href.replace(MIEN_NOI_BO, "") || "/";
        }
        if (attribs.target === "_blank") attribs.rel = "noopener";
        return { tagName: tag, attribs };
      },
      img: (tag, attribs) => {
        if (attribs.src && MIEN_NOI_BO.test(attribs.src)) attribs.src = attribs.src.replace(MIEN_NOI_BO, "");
        // srcset: mỗi ứng viên "url rộng" — đổi luôn tên miền cũ sang tương đối (không tải ảnh từ web cũ).
        if (attribs.srcset) attribs.srcset = attribs.srcset.replace(/https?:\/\/(www\.)?skv\.lighting(?=\/)/gi, "");
        attribs.loading = "lazy";
        // Ảnh WordPress cũ thiếu hẳn alt (quét a11y 21/11: 150 ảnh, 16 bài) → alt rỗng (ảnh minh hoạ). Ảnh bọc trong liên kết
        // được gắn nhãn ở bước sau.
        if (attribs.alt === undefined) attribs.alt = "";
        return { tagName: tag, attribs };
      },
      // iframe nhúng thiếu tiêu đề (axe frame-title) → tiêu đề chung; bất biến khi làm sạch lại.
      iframe: (tag, attribs) => {
        if (!attribs.title) attribs.title = /youtu/i.test(attribs.src ?? "") ? "Video YouTube" : "Nội dung nhúng";
        // Khung YouTube cũ không có allow → trình phát báo lỗi console "Permissions policy violation: compute-pressure"
        // (quét 08/12). Cùng quyền như VideoYoutube.tsx, thêm compute-pressure; bất biến khi làm sạch lại.
        if (/youtu/i.test(attribs.src ?? "") && !attribs.allow)
          attribs.allow = "accelerometer; autoplay; clipboard-write; compute-pressure; encrypted-media; gyroscope; picture-in-picture";
        return { tagName: tag, attribs };
      },
    },
  });
  // Liên kết chỉ bọc một ảnh không có chữ thay thế (ảnh WordPress mở to) không có tên cho trình đọc màn hình (axe link-name,
  // quét a11y 21/11) → gắn nhãn. Bất biến: lần làm sạch sau thấy aria-label rồi thì bỏ qua.
  const coNhan = sach.replace(/<a((?:(?!aria-label)[^>])*)>(\s*<img\b[^>]*\balt=""[^>]*\/?>\s*)<\/a>/gi, (_, thuocTinh: string, anh: string) => {
    const laAnh = /href="[^"]+\.(?:jpe?g|png|webp|gif|avif)(?:[?#][^"]*)?"/i.test(thuocTinh);
    return `<a${thuocTinh} aria-label="${laAnh ? "Xem ảnh lớn" : "Xem chi tiết"}">${anh}</a>`;
  });
  const boTieuDeRong = coNhan.replace(/<h([1-6])\b[^>]*>(?:\s|&nbsp;|<br\s*\/?>)*<\/h\1>/gi, "");
  return { html: boTieuDeRong, ghi };
}
