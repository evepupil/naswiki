import type { Locale } from "@homenas/catalog";

export type SimpleTranslator = (key: string, params?: Readonly<Record<string, string | number>>) => string;

export type LocalizedFallbackMap = Readonly<Record<Locale, string>>;

/**
 * Interpolates `{key}` placeholders in a fallback template string.
 */
export function interpolateParams(template: string, params?: Readonly<Record<string, string | number>>): string {
  if (params === undefined) {
    return template;
  }
  let result = template;
  for (const [key, value] of Object.entries(params)) {
    result = result.replaceAll(`{${key}}`, String(value));
  }
  return result;
}

/**
 * Looks up an i18n key via `t(key, params)` and falls back to a localized string
 * when the generated site dictionary does not yet contain the key.
 */
export function tWithFallback(
  t: SimpleTranslator,
  locale: Locale,
  key: string,
  fallbacks: LocalizedFallbackMap | string,
  params?: Readonly<Record<string, string | number>>,
): string {
  const translated = t(key, params);
  if (translated !== key && translated.trim().length > 0) {
    return translated;
  }
  const template = typeof fallbacks === "string" ? fallbacks : (fallbacks[locale] ?? fallbacks.en);
  return interpolateParams(template, params);
}
