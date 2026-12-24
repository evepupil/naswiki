"use client";

import { useEffect } from "react";

export function LocaleLangSync({ lang }: { readonly lang: string }) {
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return null;
}
