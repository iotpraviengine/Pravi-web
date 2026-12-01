// Where the site lives and when its pages last changed. No request APIs, so the sitemap, robots and llms.txt can use it too.
import updated from "../../content/updated.json";

/**
 * Tên thương hiệu hiển thị ở đầu trang, chân trang và hậu tố tiêu đề tab (bản thử nhận diện 01/12). Chỉ là tên hiển thị:
 * tên pháp nhân, nội dung bài, dữ liệu cấu trúc vẫn giữ "SKV Lighting".
 */
export const TEN_HIEN_THI = "SKV Group";

/** Tiêu đề tab: thay hậu tố "– SKV Lighting" (kể cả SEO cũ nhập từ WordPress) bằng tên hiển thị, không đụng dữ liệu gốc. */
export const tieuDeTab = (t: string) => t.replace(/\s+[–—|-]\s+SKV Lighting\s*$/, ` – ${TEN_HIEN_THI}`);

/** Public address of the site, without a trailing slash: the one source for canonicals, sitemap, robots and structured data. */
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://skv.lighting").replace(/\/+$/, "");

/** Absolute URL of a site path ("/du-an" → "https://…/du-an"; the home page has no trailing slash). Full URLs pass through. */
export const absolute = (path: string) => (/^https?:\/\//.test(path) ? path : siteUrl + (path === "/" ? "" : path));

const dates = updated as Record<string, string>;

/** ISO date the page at this language-free path was last edited (content/updated.json), if recorded. */
export function pageUpdated(path: string): string | undefined {
  return path.startsWith("_") ? undefined : dates[path];
}
