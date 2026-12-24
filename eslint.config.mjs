import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

const BROWSER_ISOLATION_RESTRICTED_PATHS = [
  {
    name: "@homenas/storage",
    message: "Browser-safe packages and site code must not import @homenas/storage (local SQLite only).",
  },
  {
    name: "@homenas/build",
    message: "Browser-safe packages and site code must not import @homenas/build (local build pipeline only).",
  },
  {
    name: "better-sqlite3",
    message: "Browser-safe packages and site code must not import better-sqlite3.",
  },
  {
    name: "sharp",
    message: "Browser-safe packages and site code must not import sharp.",
  },
  {
    name: "node:fs",
    message: "Browser-safe packages and site code must not import node:fs.",
  },
  {
    name: "node:fs/promises",
    message: "Browser-safe packages and site code must not import node:fs/promises.",
  },
  {
    name: "node:path",
    message: "Browser-safe packages and site code must not import node:path.",
  },
  {
    name: "node:child_process",
    message: "Browser-safe packages and site code must not import node:child_process.",
  },
  {
    name: "node:os",
    message: "Browser-safe packages and site code must not import node:os.",
  },
  {
    name: "node:sqlite",
    message: "Browser-safe packages and site code must not import node:sqlite.",
  },
  {
    name: "fs",
    message: "Browser-safe packages and site code must not import fs.",
  },
  {
    name: "fs/promises",
    message: "Browser-safe packages and site code must not import fs/promises.",
  },
  {
    name: "path",
    message: "Browser-safe packages and site code must not import path.",
  },
  {
    name: "child_process",
    message: "Browser-safe packages and site code must not import child_process.",
  },
  {
    name: "os",
    message: "Browser-safe packages and site code must not import os.",
  },
];

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "apps/site/**",
      "artifacts/**",
      "workspace-data/**",
      "docs/**",
      ".fleet/**",
      ".codegraph/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/dot-notation": ["error", { allowIndexSignaturePropertyAccess: true }],
      "@typescript-eslint/no-import-type-side-effects": "error",
    },
  },
  {
    files: ["packages/catalog/src/**/*.ts", "packages/nas-core/src/**/*.ts", "apps/site/src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: BROWSER_ISOLATION_RESTRICTED_PATHS,
          patterns: [
            {
              group: ["**/storage/*", "**/build/*", "@homenas/storage/*", "@homenas/build/*"],
              message: "Browser-safe packages must stay isolated from local storage and build modules.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["packages/catalog/src/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            ...BROWSER_ISOLATION_RESTRICTED_PATHS,
            {
              name: "@homenas/nas-core",
              message: "L1 @homenas/catalog must remain independent from L2 @homenas/nas-core.",
            },
          ],
          patterns: [
            {
              group: ["**/storage/*", "**/build/*", "**/nas-core/*", "@homenas/storage/*", "@homenas/build/*"],
              message: "L1 @homenas/catalog must stay pure and dependency-free from storage, build, and nas-core.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["**/*.mjs", "**/*.cjs", "**/*.js"],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: {
      globals: globals.node,
    },
  },
);
