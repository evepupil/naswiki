import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const SITE_RESTRICTED_IMPORTS = [
  {
    name: "@homenas/storage",
    message: "apps/site must stay browser-safe and never import @homenas/storage.",
  },
  {
    name: "@homenas/build",
    message: "apps/site must stay browser-safe and never import @homenas/build.",
  },
  {
    name: "better-sqlite3",
    message: "apps/site must stay browser-safe and never import better-sqlite3.",
  },
  {
    name: "sharp",
    message: "apps/site must stay browser-safe and never import sharp.",
  },
  {
    name: "node:fs",
    message: "apps/site runtime code must consume exported JSON bundles without node:fs.",
  },
  {
    name: "node:fs/promises",
    message: "apps/site runtime code must consume exported JSON bundles without node:fs/promises.",
  },
  {
    name: "node:path",
    message: "apps/site runtime code must remain browser-safe without node:path.",
  },
  {
    name: "node:child_process",
    message: "apps/site runtime code must remain browser-safe without node:child_process.",
  },
  {
    name: "node:os",
    message: "apps/site runtime code must remain browser-safe without node:os.",
  },
  {
    name: "node:sqlite",
    message: "apps/site runtime code must remain browser-safe without node:sqlite.",
  },
  {
    name: "fs",
    message: "apps/site runtime code must consume exported JSON bundles without fs.",
  },
  {
    name: "fs/promises",
    message: "apps/site runtime code must consume exported JSON bundles without fs/promises.",
  },
  {
    name: "path",
    message: "apps/site runtime code must remain browser-safe without path.",
  },
  {
    name: "child_process",
    message: "apps/site runtime code must remain browser-safe without child_process.",
  },
  {
    name: "os",
    message: "apps/site runtime code must remain browser-safe without os.",
  },
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: SITE_RESTRICTED_IMPORTS,
          patterns: [
            {
              group: ["**/storage/*", "**/build/*", "@homenas/storage/*", "@homenas/build/*"],
              message: "apps/site must remain isolated from local storage and build modules.",
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
