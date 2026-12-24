// Automated visual acceptance screenshot tool using local Windows Microsoft Edge (`channel: "msedge"`).
// Usage examples:
//   1. Against static export (`apps/site/out`) with default acceptance scenes:
//      node scripts/screenshot.mjs
//   2. Against a running dev/preview server with specific viewport & theme:
//      node scripts/screenshot.mjs --url http://127.0.0.1:3000 --path /screener/ --viewport both --theme both
//   3. Specific named scenes:
//      node scripts/screenshot.mjs home-desktop screener-mobile tco-dark
// Outputs PNG screenshots to `artifacts/screens/` (override with `--out <dir>`).

import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";

const DEFAULT_OUT_DIR = join("apps", "site", "out");
const DEFAULT_SHOT_DIR = join("artifacts", "screens");
const CATALOG_CORE_FILE = join("apps", "site", "src", "data", "catalog-core.json");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".csv": "text/csv; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
};

const VIEWPORT_PRESETS = {
  desktop: { viewport: { width: 1440, height: 900 } },
  mobile: {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  },
};

function parseCliArgs(argv) {
  let targetOrigin = null;
  let customPath = null;
  let viewportMode = "both";
  let themeMode = "both";
  let shotDir = DEFAULT_SHOT_DIR;
  let staticOutDir = DEFAULT_OUT_DIR;
  let fullPage = true;
  const requestedScenes = [];

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--url" && argv[i + 1]) {
      targetOrigin = argv[i + 1].replace(/\/+$/, "");
      i += 1;
    } else if (arg.startsWith("--url=")) {
      targetOrigin = arg.slice("--url=".length).replace(/\/+$/, "");
    } else if (arg === "--path" && argv[i + 1]) {
      customPath = argv[i + 1];
      i += 1;
    } else if (arg.startsWith("--path=")) {
      customPath = arg.slice("--path=".length);
    } else if (arg === "--viewport" && argv[i + 1]) {
      viewportMode = argv[i + 1];
      i += 1;
    } else if (arg.startsWith("--viewport=")) {
      viewportMode = arg.slice("--viewport=".length);
    } else if (arg === "--theme" && argv[i + 1]) {
      themeMode = argv[i + 1];
      i += 1;
    } else if (arg.startsWith("--theme=")) {
      themeMode = arg.slice("--theme=".length);
    } else if (arg === "--out" && argv[i + 1]) {
      shotDir = argv[i + 1];
      i += 1;
    } else if (arg === "--static-dir" && argv[i + 1]) {
      staticOutDir = argv[i + 1];
      i += 1;
    } else if (arg === "--viewport-only") {
      fullPage = false;
    } else if (!arg.startsWith("--")) {
      requestedScenes.push(arg);
    }
  }

  return { targetOrigin, customPath, viewportMode, themeMode, shotDir, staticOutDir, fullPage, requestedScenes };
}

function resolveStaticFile(outDir, pathname) {
  let decodedPath = "/";
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    decodedPath = pathname;
  }

  const safeRelative = normalize(decodedPath).replace(/^(\.\.(\/|\\|$))+/, "");
  const candidates = [
    join(outDir, safeRelative),
    join(outDir, `${safeRelative}.html`),
    join(outDir, safeRelative, "index.html"),
  ];

  for (const candidate of candidates) {
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

async function startStaticOutServer(outDir) {
  if (!existsSync(join(outDir, "index.html"))) {
    throw new Error(
      `Static build output not found at ${join(outDir, "index.html")}. Run "pnpm build" first or pass "--url http://127.0.0.1:3000".`,
    );
  }

  const server = createServer((req, res) => {
    const reqUrl = new URL(req.url ?? "/", "http://127.0.0.1");
    const file = resolveStaticFile(outDir, reqUrl.pathname);

    if (!file) {
      const notFoundPage = join(outDir, "404.html");
      if (existsSync(notFoundPage)) {
        res.writeHead(404, { "content-type": MIME_TYPES[".html"] });
        res.end(readFileSync(notFoundPage));
        return;
      }
      res.writeHead(404, { "content-type": MIME_TYPES[".txt"] });
      res.end("404 Not Found");
      return;
    }

    const mime = MIME_TYPES[extname(file).toLowerCase()] ?? "application/octet-stream";
    res.writeHead(200, { "content-type": mime });
    res.end(readFileSync(file));
  });

  await new Promise((resolveListen, rejectListen) => {
    server.once("error", rejectListen);
    server.listen(0, "127.0.0.1", resolveListen);
  });

  const address = server.address();
  if (!address || typeof address === "string") {
    server.close();
    throw new Error("Failed to bind local port for static screenshot server.");
  }

  return {
    origin: `http://127.0.0.1:${String(address.port)}`,
    close: () =>
      new Promise((resolveClose) => {
        server.close(() => resolveClose());
      }),
  };
}

function loadPrimaryNasSlug() {
  if (!existsSync(CATALOG_CORE_FILE)) {
    return "synology-ds925-plus";
  }
  try {
    const core = JSON.parse(readFileSync(CATALOG_CORE_FILE, "utf8"));
    const models = Array.isArray(core.nas_models) ? core.nas_models : [];
    const ds925 = models.find((m) => m.id === "synology-ds925-plus");
    return ds925?.id ?? models[0]?.id ?? "synology-ds925-plus";
  } catch {
    return "synology-ds925-plus";
  }
}

function buildDefaultScenes(primaryNasSlug, fullPage) {
  const routes = [
    { key: "home", path: "/" },
    { key: "screener", path: "/screener/" },
    { key: "tco", path: "/tco-calculator/" },
    { key: "migration", path: "/migration/" },
    { key: "nas-detail", path: `/nas/${primaryNasSlug}/` },
    { key: "drives", path: "/drives/" },
    { key: "data", path: "/data/" },
    { key: "de-home", path: "/de/" },
    { key: "ja-tco", path: "/ja/tco-calculator/" },
  ];

  const scenes = {};
  for (const route of routes) {
    scenes[`${route.key}-desktop-light`] = {
      path: route.path,
      viewport: "desktop",
      theme: "light",
      fullPage,
    };
    scenes[`${route.key}-desktop-dark`] = {
      path: route.path,
      viewport: "desktop",
      theme: "dark",
      fullPage: false,
    };
    scenes[`${route.key}-mobile-light`] = {
      path: route.path,
      viewport: "mobile",
      theme: "light",
      fullPage,
    };
  }
  return scenes;
}

function buildAdHocScenes(customPath, viewportMode, themeMode, fullPage) {
  const normalizedPath = customPath.startsWith("/") ? customPath : `/${customPath}`;
  const slug =
    normalizedPath
      .replace(/^\/+|\/+$/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .toLowerCase() || "home";

  const viewports = viewportMode === "both" ? ["desktop", "mobile"] : [viewportMode];
  const themes = themeMode === "both" ? ["light", "dark"] : [themeMode];

  const scenes = {};
  for (const vp of viewports) {
    if (!VIEWPORT_PRESETS[vp]) {
      throw new Error(`Unsupported --viewport '${vp}'. Use desktop, mobile, or both.`);
    }
    for (const theme of themes) {
      if (theme !== "light" && theme !== "dark") {
        throw new Error(`Unsupported --theme '${theme}'. Use light, dark, or both.`);
      }
      scenes[`${slug}-${vp}-${theme}`] = {
        path: normalizedPath,
        viewport: vp,
        theme,
        fullPage,
      };
    }
  }
  return scenes;
}

async function launchEdgeBrowser() {
  let playwrightModule;
  try {
    playwrightModule = await import("playwright");
  } catch {
    throw new Error(
      "Playwright is not installed. Install it (e.g. `pnpm add -D -w playwright`) before running scripts/screenshot.mjs.",
    );
  }
  const { chromium } = playwrightModule;
  try {
    return await chromium.launch({ channel: "msedge" });
  } catch {
    console.warn("Windows Edge (msedge) channel unavailable; falling back to bundled Chromium.");
    return await chromium.launch();
  }
}

async function main() {
  const args = parseCliArgs(process.argv.slice(2));
  const scenes =
    args.customPath !== null
      ? buildAdHocScenes(args.customPath, args.viewportMode, args.themeMode, args.fullPage)
      : buildDefaultScenes(loadPrimaryNasSlug(), args.fullPage);

  const selectedNames = args.requestedScenes.length > 0 ? args.requestedScenes : Object.keys(scenes);
  for (const name of selectedNames) {
    if (!scenes[name]) {
      throw new Error(`Unknown screenshot scene '${name}'. Available: ${Object.keys(scenes).join(", ")}`);
    }
  }

  mkdirSync(args.shotDir, { recursive: true });

  const staticServer = args.targetOrigin === null ? await startStaticOutServer(args.staticOutDir) : null;
  const baseOrigin = args.targetOrigin ?? staticServer.origin;
  const browser = await launchEdgeBrowser();

  try {
    for (const name of selectedNames) {
      const scene = scenes[name];
      const vpConfig = VIEWPORT_PRESETS[scene.viewport];
      const context = await browser.newContext({
        ...vpConfig,
        colorScheme: scene.theme,
        reducedMotion: "reduce",
      });

      if (scene.theme === "dark") {
        await context.addInitScript(() => {
          const applyDark = () => {
            if (document.documentElement) {
              document.documentElement.classList.add("dark");
              document.documentElement.setAttribute("data-theme", "dark");
            }
          };
          if (document.documentElement) {
            applyDark();
          } else {
            window.addEventListener("DOMContentLoaded", applyDark, { once: true });
          }
        });
      }

      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (err) => errors.push(err.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") {
          errors.push(msg.text());
        }
      });

      await page.goto(`${baseOrigin}${scene.path}`, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);

      if (scene.fullPage === true) {
        await page.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += Math.max(200, window.innerHeight / 2)) {
            window.scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 50));
          }
          window.scrollTo(0, 0);
        });
        await page.waitForLoadState("networkidle");
      }

      await page.evaluate(
        () =>
          new Promise((r) => {
            requestAnimationFrame(() => requestAnimationFrame(r));
          }),
      );

      const outFile = join(args.shotDir, `${name}.png`);
      await page.screenshot({ path: outFile, fullPage: scene.fullPage === true });
      console.log(
        `${name} (${scene.viewport}/${scene.theme}): saved -> ${outFile}${errors.length > 0 ? ` [errors: ${errors.join(" | ")}]` : ""}`,
      );
      await context.close();
    }
  } finally {
    await browser.close();
    if (staticServer !== null) {
      await staticServer.close();
    }
  }
}

main().catch((error) => {
  console.error("[screenshot] Fatal error:", error instanceof Error ? error.message : String(error));
  process.exit(1);
});
