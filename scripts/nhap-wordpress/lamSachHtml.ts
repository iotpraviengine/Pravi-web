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

function xuLyShortcode(html: string, ghi: GhiChuLamSach): string {
  // [caption ...]<img ...> Chú thích[/caption] → <figure><img><figcaption>
  let s = html.replace(/\[caption[^\]]*\]([\s\S]*?)\[\/caption\]/gi, (_m, ben: string) => {
    const anh = ben.match(/<img[^>]*>/i)?.[0] ?? "";
    const chuThich = ben.replace(/<a[^>]*>\s*<img[^>]*>\s*<\/a>|<img[^>]*>/i, "").trim();
    return `<figure>${anh}${chuThich ? `<figcaption>${chuThich}</figcaption>` : ""}</figure>`;
  });
  // [embed]url[/embed] → liên kết
  s = s.replace(/\[embed[^\]]*\]([\s\S]*?)\[\/embed\]/gi, (_m, url: string) => `<p><a href="${url.trim()}">${url.trim()}</a></p>`);
  // Shortcode còn lại (vc_row, et_pb, contact-form-7, gallery…): bỏ thẻ mở/đóng, giữ nội dung bên trong
  s = s.replace(/\[\/?([a-z][a-z0-9_-]*)(\s[^\]]*)?\]/gi, (m, ten: string) => {
    ghi.shortcodeBo.push(ten.toLowerCase());
    return "";
  });
  return s;
}

export function lamSachHtml(html: string): { html: string; ghi: GhiChuLamSach } {
  const ghi: GhiChuLamSach = { shortcodeBo: [], lienKetNoiBo: 0 };
  const truoc = xuLyShortcode(html ?? "", ghi);
  const sach = sanitizeHtml(truoc, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img", "figure", "figcaption", "iframe", "h1", "h2", "video", "source"]),
    allowedAttributes: {
      a: ["href", "title", "target", "rel"],
      img: ["src", "alt", "title", "width", "height", "srcset", "sizes", "loading"],
      iframe: ["src", "width", "height", "allow", "allowfullscreen", "title"],
      video: ["src", "controls", "poster", "width", "height"],
      source: ["src", "type"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan", "scope"],
      "*": ["id"],
    },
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
        attribs.loading = "lazy";
        return { tagName: tag, attribs };
      },
    },
  });
  return { html: sach, ghi };
}
