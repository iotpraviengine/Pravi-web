import { validateContact, type ContactPayload } from "@/lib/contact";
import { getContent } from "@/lib/content";
import { isLocale, localize, type Locale } from "@/i18n/config";

// Sends contact requests by email through Resend (https://resend.com).
// Required env: RESEND_API_KEY. Optional: CONTACT_TO_EMAIL, CONTACT_FROM_EMAIL.

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
// for the subject line: no line breaks or control characters (header injection)
const oneLine = (s: string) => s.replace(/[\u0000-\u001f\u007f]+/g, " ").trim();
// a form field that is a file (or missing) becomes ""
const text = (v: unknown) => (typeof v === "string" ? v : "");

const MAX_BODY = 20_000;

/**
 * At most LIMIT requests per IP per WINDOW. Kept in memory, so it is per server instance: it stops a
 * script hammering the form, not a distributed attack (put Vercel Firewall rate limiting in front for that).
 */
const LIMIT = 5;
const WINDOW_MS = 10 * 60_000;
const hits = new Map<string, number[]>();
function tooMany(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] >= WINDOW_MS) hits.delete(k);
  return recent.length > LIMIT;
}

/** Only this site's own pages may post here; another site's hidden form gets refused. */
function crossSite(request: Request): boolean {
  if (request.headers.get("sec-fetch-site") === "cross-site") return true;
  const origin = request.headers.get("origin");
  return !!origin && origin !== new URL(request.url).origin;
}

export async function POST(request: Request) {
  // A plain HTML form post (JS not loaded yet) gets a redirect back to the contact page instead of JSON.
  const isForm = !(request.headers.get("content-type") ?? "").includes("application/json");
  let locale: Locale = "vi"; // the page the request came from, so a no-JS visitor returns to it
  const reply = (message: string, status = 200, extra?: object) =>
    isForm
      ? Response.redirect(new URL(localize(locale, `/lien-he?gui=${status < 300 ? "ok" : "loi"}`), request.url), 303)
      : Response.json({ message, ...extra }, { status });

  if (crossSite(request)) return reply("Yêu cầu không hợp lệ.", 403);
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (tooMany(ip)) return reply("Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.", 429);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) return reply("Dữ liệu gửi lên quá lớn.", 413);

  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY) return reply("Dữ liệu gửi lên quá lớn.", 413);
    const parsed: unknown = isForm ? Object.fromEntries(new URLSearchParams(raw)) : JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") throw new Error("not an object");
    body = parsed as Record<string, unknown>;
  } catch {
    return reply("Dữ liệu gửi lên không hợp lệ.", 400);
  }
  const lang = text(body.lang);
  if (isLocale(lang)) locale = lang;

  const data: ContactPayload = {
    name: text(body.name).slice(0, 120),
    phone: text(body.phone).slice(0, 30),
    email: text(body.email).slice(0, 160),
    company: text(body.company).slice(0, 160),
    topic: text(body.topic).slice(0, 80),
    message: text(body.message).slice(0, 4000),
    website: text(body.website),
  };

  // Bots fill the hidden field; pretend success so they don't retry.
  if (data.website) return reply("Cảm ơn bạn!");

  const errors = validateContact(data);
  if (Object.keys(errors).length) {
    return reply("Vui lòng kiểm tra lại thông tin.", 422, { errors });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("[contact] RESEND_API_KEY is not set – request not delivered");
    return reply("Hệ thống gửi email chưa được cấu hình.", 503);
  }

  // the email goes to SKV staff, so it is always written in Vietnamese
  const vi = getContent("vi");
  const topicLabel =
    vi.getSolution(data.topic)?.name ?? vi.getService(data.topic)?.name ?? (data.topic === "san-pham" ? "Báo giá sản phẩm" : data.topic || "Không chọn");

  const rows: [string, string][] = [
    ["Họ và tên", data.name],
    ["Số điện thoại", data.phone],
    ["Email", data.email || "—"],
    ["Cơ quan / Doanh nghiệp", data.company || "—"],
    ["Quan tâm", topicLabel],
    ["Ngôn ngữ trang", { vi: "Tiếng Việt", en: "Tiếng Anh", zh: "Tiếng Trung" }[locale]],
  ];
  const html = `
    <h2 style="font-family:Arial,sans-serif">Yêu cầu tư vấn mới từ website</h2>
    <table style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">
      ${rows.map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#6e6e73">${k}</td><td style="padding:6px 0"><b>${escape(v)}</b></td></tr>`).join("")}
    </table>
    <p style="font-family:Arial,sans-serif;font-size:14px;white-space:pre-wrap;margin-top:16px">${escape(data.message)}</p>`;

  let res: Response;
  try {
    res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL || "SKV Website <onboarding@resend.dev>",
        to: (process.env.CONTACT_TO_EMAIL || "ceo@skv.lighting").split(",").map((s) => s.trim()),
        reply_to: data.email || undefined,
        subject: oneLine(`[Website] ${topicLabel} – ${data.name} – ${data.phone}`),
        html,
      }),
      signal: AbortSignal.timeout(8000),
    });
  } catch (err) {
    console.error("[contact] Resend unreachable", err instanceof Error ? err.name : "");
    return reply("Không gửi được yêu cầu.", 502);
  }

  if (!res.ok) {
    // status only: the response body can echo the visitor's details
    console.error("[contact] Resend error", res.status);
    return reply("Không gửi được yêu cầu.", 502);
  }

  return reply("Cảm ơn bạn! SKV đã nhận được yêu cầu và sẽ liên hệ lại sớm.");
}
