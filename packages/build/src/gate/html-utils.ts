/**
 * Lightweight HTML inspection helpers for build-time static output verification gates.
 * Avoids heavy DOM parser dependencies while handling double- and single-quoted attributes reliably.
 */

export type HtmlAttributes = ReadonlyMap<string, string>;

const HTML_ENTITIES: Readonly<Record<string, string>> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  "#39": "'",
  apos: "'",
};

export function decodeHtmlEntities(text: string): string {
  return text.replace(/&(amp|lt|gt|quot|#39|apos);/g, (_match, name: string) => HTML_ENTITIES[name] ?? "");
}

export function parseTagAttributes(tagHtml: string): HtmlAttributes {
  const attributes = new Map<string, string>();
  const attrRe = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  for (const match of tagHtml.matchAll(attrRe)) {
    const name = match[1];
    const value = match[2] ?? match[3];
    if (name !== undefined && value !== undefined) {
      attributes.set(name.toLowerCase(), decodeHtmlEntities(value));
    }
  }
  return attributes;
}

export function extractTags(html: string, tagName: string): HtmlAttributes[] {
  const tagRe = new RegExp(`<${tagName}\\b[^>]*>`, "gi");
  return [...html.matchAll(tagRe)].map((match) => parseTagAttributes(match[0]));
}

export function extractHtmlLang(html: string): string | undefined {
  return extractTags(html, "html")[0]?.get("lang");
}

export function extractPageTitle(html: string): string | undefined {
  const match = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return match?.[1] === undefined ? undefined : decodeHtmlEntities(match[1]).trim();
}

export function extractMetaContent(html: string, key: string): string | undefined {
  const normalizedKey = key.toLowerCase();
  const tag = extractTags(html, "meta").find(
    (meta) =>
      meta.get("name")?.toLowerCase() === normalizedKey || meta.get("property")?.toLowerCase() === normalizedKey,
  );
  return tag?.get("content");
}

export function isNoindexHtml(html: string): boolean {
  const robots = extractMetaContent(html, "robots");
  return robots?.toLowerCase().includes("noindex") ?? false;
}

export interface HtmlHreflangEntry {
  readonly hreflang: string;
  readonly href: string;
}

export function extractHreflangLinks(html: string): HtmlHreflangEntry[] {
  const entries: HtmlHreflangEntry[] = [];
  for (const link of extractTags(html, "link")) {
    const rel = link.get("rel")?.toLowerCase() ?? "";
    const relTokens = rel.split(/\s+/).filter((t) => t.length > 0);
    if (!relTokens.includes("alternate")) {
      continue;
    }
    const hreflang = link.get("hreflang");
    const href = link.get("href");
    if (hreflang !== undefined && hreflang.length > 0 && href !== undefined && href.length > 0) {
      entries.push({ hreflang, href });
    }
  }
  return entries;
}

export interface ReferencedHtmlUrl {
  readonly attr: "href" | "src";
  readonly url: string;
}

export function extractReferencedUrls(html: string): ReferencedHtmlUrl[] {
  const results: ReferencedHtmlUrl[] = [];
  const urlRe = /\s(href|src)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  for (const match of html.matchAll(urlRe)) {
    const attrRaw = match[1]?.toLowerCase();
    const rawValue = match[2] ?? match[3];
    if ((attrRaw === "href" || attrRaw === "src") && rawValue !== undefined) {
      results.push({
        attr: attrRaw,
        url: decodeHtmlEntities(rawValue.trim()),
      });
    }
  }
  return results;
}

export interface ScriptTagInfo {
  readonly src: string | undefined;
  readonly type: string | undefined;
  readonly inlineContent: string;
}

export function extractScriptTags(html: string): ScriptTagInfo[] {
  const scripts: ScriptTagInfo[] = [];
  const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  for (const match of html.matchAll(scriptRe)) {
    const attrs = parseTagAttributes(`<script ${match[1] ?? ""}>`);
    scripts.push({
      src: attrs.get("src"),
      type: attrs.get("type"),
      inlineContent: match[2] ?? "",
    });
  }
  return scripts;
}
