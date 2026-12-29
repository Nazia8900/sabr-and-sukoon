/** Client-safe slug helper (no server-only deps) — used by both server and client. */
export function slugifyLabel(label: string): string {
  return cleanLabel(label)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

/** Normalize a category label for display (collapse newlines/tabs/zero-width chars). */
export function cleanLabel(label: string): string {
  return label
    .replace(/[​-‍﻿]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const SMALL_WORDS = new Set(["a", "an", "and", "as", "at", "but", "by", "for", "in", "of", "on", "or", "the", "to", "vs", "with"]);

/**
 * Display form of a topic label: consistent Title Case ("depression" ->
 * "Depression", "Al-Jabbar meaning for healing" -> "Al-Jabbar Meaning for Healing").
 * ALL-CAPS words (AI, ADHD) and words with inner capitals are left as written.
 */
export function displayLabel(label: string): string {
  const words = cleanLabel(label).split(" ");
  return words
    .map((w, i) => {
      if (!w) return w;
      if (/^[A-Z0-9]{2,}$/.test(w) || /[a-z][A-Z]/.test(w)) return w;
      const lower = w.toLowerCase();
      if (i > 0 && SMALL_WORDS.has(lower)) return lower;
      return lower
        .split("-")
        .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
        .join("-");
    })
    .join(" ");
}
