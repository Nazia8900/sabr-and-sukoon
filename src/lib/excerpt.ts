/**
 * Excerpt extraction — client-safe (no server-only deps).
 *
 * Migrated posts carry messy stored excerpts (bylines, share-button text,
 * "Content Integrity" boilerplate, emoji, truncated mid-sentence). Instead of
 * trusting them, we pull the first real paragraph out of the article body.
 */

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&[a-z0-9#]+;/gi, " ");

const stripEmoji = (s: string) => s.replace(/[\p{Extended_Pictographic}\uFE0F\u200D\u20E3]/gu, "");

const JUNK: RegExp[] = [
  /content integrity/i,
  /^by\s+[a-z .'-]+(·|•|\||—|-|,)/i,
  /^author:/i,
  /^published:/i,
  /min(ute)?s?\s+read/i,
  /^home\s*[\/›>»]/i,
  /^(wa|fb|pi|tw|x)(\s+(wa|fb|pi|tw|x))*$/i,
  /^(in short|key takeaways?):?$/i,
  /sabr and sukoon\s*[·•|]/i,
  /^introduction/i,
  /^(share|follow|subscribe)\b/i,
  /^(updated|posted|last updated)\b/i,
  /professional educator/i,
  /^table of contents/i,
  /^\s*(english|urdu)\s*$/i,
  /^disclaimer/i,
  /optimized global perspective/i,
];

function leafParagraphs(html: string): string[] {
  const clean = html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ");
  const out: string[] = [];
  const re = /<(p|li|blockquote|div)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(clean))) {
    // only leaf blocks (skip wrappers that contain other blocks)
    if (/<(p|div|ul|ol|table|h\d|blockquote)\b/i.test(m[2])) continue;
    const t = stripEmoji(decode(m[2].replace(/<[^>]+>/g, " ")))
      .replace(/\s+/g, " ")
      .trim();
    if (t) out.push(t);
  }
  return out;
}

function trim(text: string, len: number): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= len) return t;
  const cut = t.slice(0, len);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "));
  if (end > 70) return cut.slice(0, end + 1);
  return cut.replace(/\s+\S*$/, "") + "…";
}

/** Plain-text cleanup for an excerpt that was stored by hand (admin editor). */
export function cleanStoredExcerpt(raw: string, len = 160): string {
  const t = stripEmoji(decode(raw.replace(/<[^>]+>/g, " ")))
    .replace(/\s+/g, " ")
    .trim();
  if (!t || JUNK.some((r) => r.test(t))) return "";
  return trim(t, len);
}

/** Best-effort excerpt from article HTML: "In Short" box, else first real paragraph. */
export function excerptFromHtml(html: string, len = 160): string {
  const ps = leafParagraphs(html);
  const inShort = ps.find((t) => /^in short\b[:\s]/i.test(t) && t.length > 40);
  let pick: string | undefined = inShort ? inShort.replace(/^in short\W*/i, "") : undefined;
  if (!pick) {
    pick = ps.find(
      (t) =>
        t.length >= 70 &&
        !JUNK.some((r) => r.test(t)) &&
        /[a-z]{3}/i.test(t) &&
        !/[\u0600-\u06FF]{8}/.test(t.slice(0, 30))
    );
  }
  if (!pick) pick = ps.find((t) => t.length >= 40 && !JUNK.some((r) => r.test(t))) || "";
  return trim(pick, len);
}

/**
 * Final excerpt for a post: a hand-written one if it is clean, otherwise one
 * derived from the body.
 */
export function buildExcerpt(provided: string | undefined | null, html: string): string {
  const own = provided ? cleanStoredExcerpt(provided) : "";
  // Migrated excerpts end in "…" because they were cut mid-text — prefer the body.
  if (own && !own.endsWith("…")) return own;
  return excerptFromHtml(html) || own;
}
