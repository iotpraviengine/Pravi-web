import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

// Search engines and AI assistants (ChatGPT, Claude, Perplexity, Gemini, Copilot…) may read every public page; the API, the admin
// (T082) and search results (noindex, endless query combinations) are off limits.
// The AI crawlers are named so nobody blocks them by accident later: being readable by them is how the site gets cited in AI answers.
const aiCrawlers = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "Bingbot", "Applebot-Extended"];

const CHAN = ["/api/", "/admin/", "/admin", "/tim-kiem/", "/xem-truoc/"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: CHAN },
      { userAgent: aiCrawlers, allow: "/", disallow: CHAN },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
