export type ClassValue = string | number | boolean | null | undefined | readonly ClassValue[];

function flattenClasses(values: readonly ClassValue[], out: string[]): void {
  for (const value of values) {
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed.length > 0) {
        out.push(trimmed);
      }
    } else if (typeof value === "number" && Number.isFinite(value)) {
      out.push(String(value));
    } else if (Array.isArray(value)) {
      flattenClasses(value, out);
    }
  }
}

export function cn(...inputs: ClassValue[]): string {
  const tokens: string[] = [];
  flattenClasses(inputs, tokens);
  return tokens.join(" ");
}
