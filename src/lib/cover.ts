/** Client-safe cover-image helpers. */

const isVideoThumb = (url: string) => /(^https?:\/\/)(img\.youtube\.com|i\.ytimg\.com)\//i.test(url);

/** Blogger CDN images carry a size segment (/s320/, /s1600/); ask for a sharper one. */
function upscaleBlogger(url: string, size = 1200): string {
  if (!/googleusercontent\.com/i.test(url)) return url;
  return url.replace(/\/s\d+(-c)?\//, `/s${size}/`).replace(/=s\d+(-c)?$/, `=s${size}`);
}

function firstBodyImage(html: string): string | null {
  const re = /<img\b[^>]*\bsrc=["'](https?:\/\/[^"']+)["'][^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const tag = m[0];
    const w = Number(tag.match(/\bwidth=["']?(\d+)/i)?.[1] || 0);
    if (w && w < 200) continue; // icons / emoji
    if (/\.gif(\?|$)/i.test(m[1])) continue;
    return m[1];
  }
  return null;
}

/**
 * Choose a card/hero cover. A real article image beats an auto-generated
 * YouTube thumbnail (low-res, off-brand); a post with no cover borrows its
 * first body image. Returns null only when nothing usable exists, so the card
 * falls back to the Arabic-motif placeholder.
 */
export function pickCover(cover: string | null | undefined, html: string): string | null {
  const own = cover && cover.trim() ? cover.trim() : null;
  if (own && !isVideoThumb(own)) return upscaleBlogger(own);
  const fromBody = firstBodyImage(html);
  if (fromBody) return upscaleBlogger(fromBody);
  return own ? upscaleBlogger(own) : null;
}
