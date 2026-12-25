import type { QuickSearchItem } from "./catalog-data";

const MAX_SUGGESTIONS = 8;

export function filterSearchSuggestions(items: readonly QuickSearchItem[], query: string): readonly QuickSearchItem[] {
  const trimmed = query.trim().toLowerCase();
  if (trimmed.length === 0) {
    return items.filter((item) => item.category === "nas").slice(0, 6);
  }

  const terms = trimmed.split(/\s+/).filter((t) => t.length > 0);
  const exactPrefix: QuickSearchItem[] = [];
  const otherMatches: QuickSearchItem[] = [];

  for (const item of items) {
    const haystack = `${item.title} ${item.subtitle} ${item.keywords}`.toLowerCase();
    if (!terms.every((term) => haystack.includes(term))) {
      continue;
    }
    if (item.title.toLowerCase().includes(trimmed)) {
      exactPrefix.push(item);
    } else {
      otherMatches.push(item);
    }
    if (exactPrefix.length + otherMatches.length >= MAX_SUGGESTIONS * 2) {
      break;
    }
  }

  return [...exactPrefix, ...otherMatches].slice(0, MAX_SUGGESTIONS);
}
