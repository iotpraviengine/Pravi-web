/**
 * Mở rộng shortcode theme Flatsome / WordPress TRƯỚC khi làm sạch HTML (T027, T065) — các shortcode này mang nội dung trong
 * thuộc tính (id ảnh, link, tiêu đề) nên không được chỉ bỏ thẻ:
 * - [block id] → nội dung khối dùng lại (post_type `blocks`, tối đa 3 tầng).
 * - [gallery ids] / [ux_gallery ids] / [ux_image id] / [ux_banner bg] / [ux_image_box img link] / [featured_box img] → ảnh
 *   thật (/wp-content/uploads/…, alt của tệp), image box có liên kết.
 * - [ux_video url] / [embedyt]url[/embedyt] → nhúng YouTube (youtube-nocookie).
 * - [button text link] → liên kết; [title text] → tiêu đề; [accordion-item title] / [tab title] → tiêu đề mục.
 * Phần còn lại (bố cục, khoảng cách…) để lamSachHtml bỏ thẻ, giữ nội dung — phân loại ở baoCaoHtml.ts.
 */
import { layMeta, truyVan, type Wp } from "./wp";

/** Shortcode đã chuyển thành HTML ở đây (thẻ đóng còn lại khi làm sạch coi là đã xử lý). */
export const DA_CHUYEN = new Set(["block", "gallery", "ux_gallery", "ux_image", "ux_banner", "ux_image_box", "featured_box", "ux_video", "embedyt", "button", "title", "accordion-item", "tab"]);

const thuocTinh = (s: string): Record<string, string> => {
  const o: Record<string, string> = {};
  for (const m of s.matchAll(/([a-z_][a-z0-9_-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s\]]+))/gi)) o[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? "";
  return o;
};
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function maYoutube(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : null;
}
const nhungYoutube = (url: string) => {
  const id = maYoutube(url.trim());
  return id ? `<p><iframe src="https://www.youtube-nocookie.com/embed/${id}" width="560" height="315" title="Video YouTube" allowfullscreen></iframe></p>` : "";
};

type Anh = { src: string; alt: string };

export class MoRongShortcode {
  private anh = new Map<number, Anh | null>();
  private khoi = new Map<string, string>();
  constructor(private wp: Wp) {}

  /** Nạp trước ảnh và khối được nhắc tới trong một lô HTML (một truy vấn cho cả lô). */
  async napTruoc(dsHtml: string[]) {
    const idAnh = new Set<number>();
    const idKhoi = new Set<string>();
    const quet = (html: string) => {
      for (const m of html.matchAll(/\[(gallery|ux_gallery|ux_image|ux_banner|ux_image_box|featured_box|block)\b([^\]]*)\]/gi)) {
        const a = thuocTinh(m[2]);
        const ten = m[1].toLowerCase();
        if (ten === "block") {
          if (a.id && !this.khoi.has(a.id)) idKhoi.add(a.id);
          continue;
        }
        for (const v of [a.ids, a.id, a.bg, a.img].filter(Boolean)) for (const x of v.split(",")) if (/^\d+$/.test(x.trim())) idAnh.add(Number(x.trim()));
      }
    };
    dsHtml.forEach(quet);
    // Khối có thể chứa ảnh/khối khác: nạp khối trước (3 tầng), quét tiếp nội dung khối.
    for (let tang = 0; tang < 3 && idKhoi.size; tang++) {
      const so = [...idKhoi].filter((x) => /^\d+$/.test(x)).map(Number);
      const ten = [...idKhoi].filter((x) => !/^\d+$/.test(x));
      idKhoi.clear();
      const rows = [
        ...(so.length ? await truyVan<{ ID: number; post_name: string; post_content: string }>(this.wp, `SELECT ID, post_name, post_content FROM {p}posts WHERE post_type='blocks' AND ID IN (${so.map(() => "?").join(",")})`, so) : []),
        ...(ten.length ? await truyVan<{ ID: number; post_name: string; post_content: string }>(this.wp, `SELECT ID, post_name, post_content FROM {p}posts WHERE post_type='blocks' AND post_name IN (${ten.map(() => "?").join(",")})`, ten) : []),
      ];
      for (const r of rows) {
        this.khoi.set(String(r.ID), r.post_content);
        this.khoi.set(r.post_name, r.post_content);
        quet(r.post_content);
      }
      for (const x of [...so.map(String), ...ten]) if (!this.khoi.has(x)) this.khoi.set(x, "");
    }
    const can = [...idAnh].filter((i) => !this.anh.has(i));
    if (can.length) {
      const meta = await layMeta(this.wp, can, ["_wp_attached_file", "_wp_attachment_image_alt"]);
      for (const i of can) {
        const f = meta.get(i)?.get("_wp_attached_file");
        this.anh.set(i, f ? { src: `/wp-content/uploads/${f.replace(/^\/+/, "")}`, alt: meta.get(i)?.get("_wp_attachment_image_alt") ?? "" } : null);
      }
    }
  }

  private img(id: string | undefined, altMacDinh = ""): string {
    const a = id && /^\d+$/.test(id.trim()) ? this.anh.get(Number(id.trim())) : null;
    return a ? `<img src="${esc(a.src)}" alt="${esc(a.alt || altMacDinh)}">` : "";
  }

  /** Mở rộng (đồng bộ, sau napTruoc). `tang` chặn khối lồng vô hạn. */
  moRong(html: string, tang = 0): string {
    let s = html ?? "";
    s = s.replace(/\[block\b([^\]]*)\]/gi, (_m, at: string) => {
      const id = thuocTinh(at).id;
      return tang < 3 && id ? this.moRong(this.khoi.get(id) ?? "", tang + 1) : "";
    });
    s = s.replace(/\[(gallery|ux_gallery)\b([^\]]*)\]/gi, (_m, _t, at: string) => {
      const ids = (thuocTinh(at).ids ?? "").split(",").map((x) => x.trim()).filter(Boolean);
      const anh = ids.map((i) => this.img(i)).filter(Boolean);
      return anh.length ? `<figure>${anh.join("")}</figure>` : "";
    });
    s = s.replace(/\[ux_image\b([^\]]*)\]/gi, (_m, at: string) => this.img(thuocTinh(at).id));
    s = s.replace(/\[ux_banner\b([^\]]*)\]/gi, (_m, at: string) => this.img(thuocTinh(at).bg));
    s = s.replace(/\[(ux_image_box|featured_box)\b([^\]]*)\]/gi, (_m, _t, at: string) => {
      const a = thuocTinh(at);
      const anh = this.img(a.img);
      return a.link && anh ? `<a href="${esc(a.link)}">${anh}</a>` : anh;
    });
    s = s.replace(/\[ux_video\b([^\]]*)\]/gi, (_m, at: string) => nhungYoutube(thuocTinh(at).url ?? ""));
    s = s.replace(/\[embedyt\]([\s\S]*?)\[\/embedyt\]/gi, (_m, url: string) => nhungYoutube(url));
    s = s.replace(/\[button\b([^\]]*)\]/gi, (_m, at: string) => {
      const a = thuocTinh(at);
      return a.text ? (a.link ? `<p><a href="${esc(a.link.trim())}">${esc(a.text)}</a></p>` : `<p>${esc(a.text)}</p>`) : "";
    });
    s = s.replace(/\[title\b([^\]]*)\]/gi, (_m, at: string) => (thuocTinh(at).text ? `<h2>${esc(thuocTinh(at).text)}</h2>` : ""));
    s = s.replace(/\[(accordion-item|tab)\b([^\]]*)\]/gi, (_m, _t, at: string) => (thuocTinh(at).title ? `<h3>${esc(thuocTinh(at).title)}</h3>` : ""));
    return s;
  }
}
