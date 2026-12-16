#!/usr/bin/env node
// Zero-dependency batch SVG/HTML -> PNG rasterizer via Chrome DevTools Protocol.
// Usage:
//   node render-chrome.mjs svg <svg-dir> <png-dir>
//   node render-chrome.mjs html <input.html> <output.png> <width> <height> [scale]
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter(Boolean);

function findChrome() {
  for (const path of CHROME_CANDIDATES) {
    if (existsSync(path)) return path;
  }
  throw new Error("No Chrome/Chromium binary found (set CHROME_PATH if installed elsewhere)");
}

async function withChromePage(fn) {
  const chromeBin = findChrome();
  const chrome = spawn(
    chromeBin,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--hide-scrollbars",
      "--remote-debugging-port=0",
      "--window-size=1280,1024",
      "about:blank",
    ],
    { stdio: ["ignore", "pipe", "pipe"] },
  );

  try {
    const wsUrl = await new Promise((resolveUrl, reject) => {
      let buf = "";
      const timer = setTimeout(
        () => reject(new Error("Chrome CDP startup timeout: " + buf)),
        15000,
      );
      chrome.stderr.on("data", (chunk) => {
        buf += chunk.toString();
        const m = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
        if (m) {
          clearTimeout(timer);
          resolveUrl(m[1]);
        }
      });
      chrome.on("exit", (code) => {
        clearTimeout(timer);
        reject(new Error(`Chrome exited early (${code}): ${buf}`));
      });
    });

    const base = wsUrl.replace(/^ws:\/\//, "http://").replace(/\/devtools\/browser\/.*$/, "");
    const targets = await (await fetch(base + "/json/list")).json();
    const pageTarget = targets.find((t) => t.type === "page");
    if (!pageTarget) throw new Error("No Chrome page target found");

    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((r, rej) => {
      ws.addEventListener("open", r, { once: true });
      ws.addEventListener("error", rej, { once: true });
    });

    let seq = 1;
    const send = (method, params = {}) =>
      new Promise((res, rej) => {
        const id = seq++;
        const onMsg = (ev) => {
          const msg = JSON.parse(ev.data);
          if (msg.id === id) {
            ws.removeEventListener("message", onMsg);
            if (msg.error) rej(new Error(msg.error.message));
            else res(msg.result);
          }
        };
        ws.addEventListener("message", onMsg);
        ws.send(JSON.stringify({ id, method, params }));
      });

    try {
      await fn({ send, frameId: pageTarget.id });
    } finally {
      ws.close();
    }
  } finally {
    chrome.kill("SIGTERM");
  }
}

const [mode, ...rest] = process.argv.slice(2);

if (mode === "svg") {
  const [svgDirArg, pngDirArg] = rest;
  if (!svgDirArg || !pngDirArg) {
    console.error("Usage: node render-chrome.mjs svg <svg-dir> <png-dir>");
    process.exit(2);
  }
  const svgDir = resolve(svgDirArg);
  const pngDir = resolve(pngDirArg);
  mkdirSync(pngDir, { recursive: true });
  const files = readdirSync(svgDir)
    .filter((f) => f.endsWith(".svg"))
    .sort();

  await withChromePage(async ({ send, frameId }) => {
    await send("Emulation.setDefaultBackgroundColorOverride", {
      color: { r: 0, g: 0, b: 0, a: 0 },
    });
    await send("Emulation.setDeviceMetricsOverride", {
      width: 64,
      height: 64,
      deviceScaleFactor: 2,
      mobile: false,
    });

    for (const file of files) {
      const svg = readFileSync(join(svgDir, file), "utf8");
      const html = `<!doctype html><html><head><style>*{margin:0;padding:0;box-sizing:border-box;}html,body{width:64px;height:64px;background:transparent;overflow:hidden;}svg{display:block;width:64px;height:64px;}</style></head><body>${svg}</body></html>`;
      await send("Page.setDocumentContent", { frameId, html });
      const { data } = await send("Page.captureScreenshot", {
        format: "png",
        fromSurface: true,
        clip: { x: 0, y: 0, width: 64, height: 64, scale: 1 },
      });
      const outName = basename(file, ".svg") + ".png";
      writeFileSync(join(pngDir, outName), Buffer.from(data, "base64"));
    }
  });
  console.log(`Rendered ${files.length} PNG icons (128x128 RGBA) into ${pngDir}`);
} else if (mode === "html") {
  const [htmlPath, pngPath, widthStr, heightStr, scaleStr] = rest;
  const width = Number(widthStr || 1040);
  const height = Number(heightStr || 860);
  const scale = Number(scaleStr || 2);
  const html = readFileSync(resolve(htmlPath), "utf8");

  await withChromePage(async ({ send, frameId }) => {
    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: scale,
      mobile: false,
    });
    await send("Page.setDocumentContent", { frameId, html });
    await send("Runtime.evaluate", {
      expression: "document.fonts ? document.fonts.ready : Promise.resolve()",
      awaitPromise: true,
    });
    const { data } = await send("Page.captureScreenshot", {
      format: "png",
      fromSurface: true,
      clip: { x: 0, y: 0, width, height, scale: 1 },
    });
    writeFileSync(resolve(pngPath), Buffer.from(data, "base64"));
  });
  console.log(`Rendered preview (${width * scale}x${height * scale}) to ${pngPath}`);
} else {
  console.error("Usage: node render-chrome.mjs <svg|html> ...");
  process.exit(2);
}
