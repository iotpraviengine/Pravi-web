// Where the site lives and when its pages last changed. No request APIs, so the sitemap, robots and llms.txt can use it too.
import updated from "../../content/updated.json";

/** Public address of the site, without a trailing slash: the one source for canonicals, sitemap, robots and structured data. */
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://skv.lighting").replace(/\/+$/, "");

/** Absolute URL of a site path ("/du-an" → "https://…/du-an"; the home page has no trailing slash). Full URLs pass through. */
export const absolute = (path: string) => (/^https?:\/\//.test(path) ? path : siteUrl + (path === "/" ? "" : path));

const dates = updated as Record<string, string>;

/** ISO date the page at this language-free path was last edited (content/updated.json), if recorded. */
export function pageUpdated(path: string): string | undefined {
  return path.startsWith("_") ? undefined : dates[path];
}
