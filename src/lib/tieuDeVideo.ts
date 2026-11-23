/**
 * Tên video YouTube cho thẻ video trang sản phẩm (23/11): hỏi oEmbed công khai của YouTube (không cần khoá), lưu đệm theo
 * ngày. Lỗi mạng, video bị gỡ hoặc quá 3 giây → null (trang dùng tên mặc định "Video <tên sản phẩm>").
 */
import { cacheLife } from "next/cache";

export async function tieuDeVideo(id: string): Promise<string | null> {
  "use cache";
  cacheLife("days");
  try {
    const r = await fetch(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`,
      {
        signal: AbortSignal.timeout(3000),
      },
    );
    if (!r.ok) return null;
    const j = (await r.json()) as { title?: unknown };
    return typeof j.title === "string" && j.title.trim()
      ? j.title.trim().slice(0, 140)
      : null;
  } catch {
    return null;
  }
}
