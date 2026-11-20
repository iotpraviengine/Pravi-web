/**
 * Mở rộng shortcode theme Flatsome / WordPress TRƯỚC khi làm sạch HTML (T027, T065) — các shortcode này mang nội dung trong
 * thuộc tính (id ảnh, link, tiêu đề) nên không được chỉ bỏ thẻ:
 * - [block id] → nội dung khối dùng lại (post_type `blocks`, tối đa 3 tầng) — CHỈ khối đã xuất bản, không mật khẩu
 *   (Codex P5-02); khối khác coi là không mở rộng được và ghi vào báo cáo.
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

/**
 * Playlist YouTube → nhúng videoseries (Codex P5-14): phân tích URL, chỉ nhận host YouTube và đường dẫn playlist/watch/embed,
 * lấy `list` từ tham số ở bất kỳ vị trí nào (playlist?list=…, watch?v=…&list=…, embed?listType=playlist&list=…).
 */
function dsPhatYoutube(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url.replace(/&amp;/g, "&").trim());
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^(www\.|m\.)/, "");
  if (host !== "youtube.com" && host !== "youtube-nocookie.com") return null;
  if (!/^\/(playlist|watch|embed)(\/|$)/.test(u.pathname)) return null;
  const list = u.searchParams.get("list");
  return list && /^[A-Za-z0-9_-]{6,}$/.test(list) ? list : null;
}

function maYoutube(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : null;
}
const nhungYoutube = (url: string) => {
  const ds = dsPhatYoutube(url.trim());
  if (ds) return `<p><iframe src="https://www.youtube-nocookie.com/embed/videoseries?list=${ds}" width="560" height="315" title="Danh sách video YouTube" allowfullscreen></iframe></p>`;
  const id = maYoutube(url.trim());
  return id ? `<p><iframe src="https://www.youtube-nocookie.com/embed/${id}" width="560" height="315" title="Video YouTube" allowfullscreen></iframe></p>` : "";
};

type Anh = { src: string; alt: string };

export class MoRongShortcode {
  private anh = new Map<number, Anh | null>();
  /** Attachment không còn trong WordPress (đã xóa trên web cũ — ảnh cũng không hiện ở đó): bỏ, ghi lý do. */
  private daXoaKhoiWp = new Set<number>();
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
        ...(so.length ? await truyVan<{ ID: number; post_name: string; post_content: string }>(this.wp, `SELECT ID, post_name, post_content FROM {p}posts WHERE post_type='blocks' AND post_status='publish' AND OCTET_LENGTH(post_password)=0 AND ID IN (${so.map(() => "?").join(",")})`, so) : []),
        ...(ten.length ? await truyVan<{ ID: number; post_name: string; post_content: string }>(this.wp, `SELECT ID, post_name, post_content FROM {p}posts WHERE post_type='blocks' AND post_status='publish' AND OCTET_LENGTH(post_password)=0 AND post_name IN (${ten.map(() => "?").join(",")})`, ten) : []),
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
      // Thiếu _wp_attached_file (Codex P5-04): dùng guid của attachment nếu là tệp trong /wp-content/uploads/ của web cũ.
      const thieuTep = can.filter((i) => !meta.get(i)?.get("_wp_attached_file"));
      const conTrongWp = new Set(
        (thieuTep.length ? await truyVan<{ ID: number }>(this.wp, `SELECT ID FROM {p}posts WHERE ID IN (${thieuTep.map(() => "?").join(",")})`, thieuTep) : []).map((r) => r.ID),
      );
      for (const i of thieuTep) if (!conTrongWp.has(i)) this.daXoaKhoiWp.add(i);
      const guid = new Map(
        (thieuTep.length
          ? await truyVan<{ ID: number; guid: string }>(this.wp, `SELECT ID, guid FROM {p}posts WHERE post_type='attachment' AND ID IN (${thieuTep.map(() => "?").join(",")})`, thieuTep)
          : []
        ).map((r) => [r.ID, r.guid]),
      );
      for (const i of can) {
        const f = meta.get(i)?.get("_wp_attached_file");
        const g = guid.get(i)?.match(/^https?:\/\/(?:www\.)?skv\.lighting(\/wp-content\/uploads\/[^?#]+)$/i)?.[1];
        const src = f ? `/wp-content/uploads/${f.replace(/^\/+/, "")}` : g;
        this.anh.set(i, src ? { src, alt: meta.get(i)?.get("_wp_attachment_image_alt") ?? "" } : null);
      }
    }
  }

  /** Các lần mở rộng thất bại của lần gọi moRongCoGhi gần nhất: "ux_image#866", "block#2010", "ux_video:<url>"… (P5-04). */
  private thatBai: string[] = [];
  private daBo: string[] = [];

  private img(id: string | undefined, altMacDinh = "", ten = "anh"): string {
    if (!id || !id.trim()) return "";
    const so = /^\d+$/.test(id.trim()) ? Number(id.trim()) : null;
    const a = so !== null ? this.anh.get(so) : null;
    if (!a) {
      if (so !== null && this.daXoaKhoiWp.has(so)) this.daBo.push(`${ten}#${so}`);
      else this.thatBai.push(`${ten}#${id.trim()}`);
      return "";
    }
    return `<img src="${esc(a.src)}" alt="${esc(a.alt || altMacDinh)}">`;
  }

  private video(url: string, ten: string): string {
    if (!url.trim()) return "";
    const h = nhungYoutube(url);
    if (!h) this.thatBai.push(`${ten}:${url.trim().slice(0, 80)}`);
    return h;
  }

  /** Mở rộng và trả kèm danh sách thất bại — bộ nhập ghi vào html.csv thành "chưa xử lý" (T070 không đạt khi còn). */
  moRongCoGhi(html: string): { html: string; thatBai: string[]; daBo: string[] } {
    this.thatBai = [];
    this.daBo = [];
    const kq = this.moRong(html);
    return { html: kq, thatBai: [...new Set(this.thatBai)], daBo: [...new Set(this.daBo)] };
  }

  /** Mở rộng (đồng bộ, sau napTruoc). `tang` chặn khối lồng vô hạn. */
  moRong(html: string, tang = 0): string {
    let s = html ?? "";
    s = s.replace(/\[block\b([^\]]*)\]/gi, (_m, at: string) => {
      const id = thuocTinh(at).id;
      if (!id) return "";
      const nd = this.khoi.get(id);
      if (!nd || tang >= 3) {
        this.thatBai.push(`block#${id}`);
        return "";
      }
      return this.moRong(nd, tang + 1);
    });
    s = s.replace(/\[(gallery|ux_gallery)\b([^\]]*)\]/gi, (_m, _t, at: string) => {
      const ids = (thuocTinh(at).ids ?? "").split(",").map((x) => x.trim()).filter(Boolean);
      const anh = ids.map((i) => this.img(i, "", "gallery")).filter(Boolean);
      return anh.length ? `<figure>${anh.join("")}</figure>` : "";
    });
    s = s.replace(/\[ux_image\b([^\]]*)\]/gi, (_m, at: string) => this.img(thuocTinh(at).id, "", "ux_image"));
    s = s.replace(/\[ux_banner\b([^\]]*)\]/gi, (_m, at: string) => this.img(thuocTinh(at).bg, "", "ux_banner"));
    s = s.replace(/\[(ux_image_box|featured_box)\b([^\]]*)\]/gi, (_m, _t, at: string) => {
      const a = thuocTinh(at);
      const anh = this.img(a.img, "", "ux_image_box");
      return a.link && anh ? `<a href="${esc(a.link)}">${anh}</a>` : anh;
    });
    s = s.replace(/\[ux_video\b([^\]]*)\]/gi, (_m, at: string) => this.video(thuocTinh(at).url ?? "", "ux_video"));
    s = s.replace(/\[embedyt\]([\s\S]*?)\[\/embedyt\]/gi, (_m, url: string) => this.video(url, "embedyt"));
    s = s.replace(/\[button\b([^\]]*)\]/gi, (_m, at: string) => {
      const a = thuocTinh(at);
      return a.text ? (a.link ? `<p><a href="${esc(a.link.trim())}">${esc(a.text)}</a></p>` : `<p>${esc(a.text)}</p>`) : "";
    });
    s = s.replace(/\[title\b([^\]]*)\]/gi, (_m, at: string) => (thuocTinh(at).text ? `<h2>${esc(thuocTinh(at).text)}</h2>` : ""));
    s = s.replace(/\[(accordion-item|tab)\b([^\]]*)\]/gi, (_m, _t, at: string) => (thuocTinh(at).title ? `<h3>${esc(thuocTinh(at).title)}</h3>` : ""));
    return s;
  }
}
