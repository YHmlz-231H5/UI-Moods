// UI Moods · the browser, driven.
//
// Several instruments need the same three things: a browser to ask questions
// of, a DevTools session to ask them with, and a server to hand the browser
// the pages to ask about. That code is here rather than in each instrument, so
// that a fourth instrument does not become a fourth copy.
//
// The browser is found rather than emulated: every claim these instruments
// make is a claim about what a browser painted, and a JavaScript
// re-implementation of the cascade would measure what this repository believes
// the cascade does.

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import net from "node:net";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/**
 * Where a headless browser might be.
 *
 * @param {string | undefined} named  a path the caller insists on
 * @returns {string | null}
 */
export function findChrome(named) {
  if (named) return existsSync(named) ? named : null;
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    join(process.env.LOCALAPPDATA ?? "", "Google", "Chrome", "Application", "chrome.exe"),
    join(process.env.PROGRAMFILES ?? "", "Microsoft", "Edge", "Application", "msedge.exe"),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  for (const c of candidates) if (c && existsSync(c)) return c;
  return null;
}

/** A port nothing is listening on. */
export function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

/** Wait until the preview server answers. */
export async function waitForServer(url, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 120));
  }
  throw new Error(`the preview server did not answer at ${url}`);
}

/** Start the preview server that hands the browser its pages. */
export function startServer(port) {
  return spawn(process.execPath, [join(root, "tools", "serve.mjs"), String(port)], {
    stdio: ["ignore", "ignore", "ignore"],
  });
}

/**
 * Start the browser and wait for it to announce its DevTools endpoint.
 *
 * The browser picks its own debugging port and writes it down, which is the
 * only way to run several of these at once without them fighting over one.
 *
 * @param {string} chrome  the browser to run
 * @param {string} url     the page to open
 * @param {string} profileDir  a scratch profile, so the run leaves nothing behind
 */
export function launchBrowser(chrome, url, profileDir) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      chrome,
      [
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--no-first-run",
        "--no-default-browser-check",
        "--hide-scrollbars",
        "--disable-extensions",
        "--disable-dev-shm-usage",
        // Without this the headless browser produces no frames of its own,
        // and `requestAnimationFrame` never fires — an instrument that waits
        // for a frame to settle would sit there for ever.
        "--run-all-compositor-stages-before-draw",
        "--remote-debugging-port=0",
        `--user-data-dir=${profileDir}`,
        url,
      ],
      { stdio: ["ignore", "pipe", "pipe"] },
    );
    let stderr = "";
    let settled = false;
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
      const m = stderr.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m && !settled) {
        settled = true;
        resolve({ child, browserWs: m[1] });
      }
    });
    child.on("exit", () => {
      if (!settled) reject(new Error("the browser exited before it was listening"));
    });
    setTimeout(() => {
      if (!settled) reject(new Error("the browser never announced its endpoint"));
    }, 20000);
  });
}

/**
 * A DevTools session.
 *
 * The session speaks the protocol over a WebSocket: every command has an id,
 * and the answer comes back with that id on it.
 */
export function connect(wsUrl) {
  if (typeof WebSocket === "undefined") {
    throw new Error(
      "这台 Node 没有全局 WebSocket，跑不了任何浏览器仪器。" +
        "Node 22 起默认就有；Node 20 需要加 --experimental-websocket。",
    );
  }
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();
    ws.addEventListener("message", (e) => {
      const msg = JSON.parse(e.data);
      const w = pending.get(msg.id);
      if (!w) return;
      pending.delete(msg.id);
      msg.error ? w.reject(new Error(msg.error.message)) : w.resolve(msg.result);
    });
    ws.addEventListener("open", () =>
      resolve({
        send: (method, params = {}, sessionId) =>
          new Promise((res, rej) => {
            const id = nextId++;
            pending.set(id, { resolve: res, reject: rej });
            const payload = { id, method, params };
            if (sessionId) payload.sessionId = sessionId;
            ws.send(JSON.stringify(payload));
          }),
        close: () => ws.close(),
      }),
    );
    ws.addEventListener("error", reject);
  });
}

/**
 * Send a command, retrying while the page is still settling.
 *
 * The browser replaces the page's execution context when it navigates, and a
 * command that arrives in the middle of that swap is answered with "context
 * was destroyed" — which is a timing accident, not a failure, so it is
 * retried rather than reported.
 *
 * @param {object} client
 * @param {string} method
 * @param {object} [params]
 * @param {string} [sessionId]  the page to send it to
 * @param {number} [attempts]
 */
export async function sendWithRetry(client, method, params = {}, sessionId, attempts = 60) {
  let last;
  for (let i = 0; i < attempts; i++) {
    try {
      return await client.send(method, params, sessionId);
    } catch (e) {
      last = e;
      if (!/context was destroyed|Cannot find context|target (closed|navigated)/i.test(e.message)) throw e;
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  throw last ?? new Error(`${method} failed`);
}

/**
 * The pixel at a point in a decoded picture.
 *
 * A picture with one channel per pixel is grey, and its three answers are
 * the same byte; a picture with three or four channels holds them in order.
 *
 * @param {{width:number,channels:number,data:Buffer}} png
 * @param {number} x
 * @param {number} y
 * @returns {{r:number,g:number,b:number}}
 */
export function pixelAt(png, x, y) {
  const i = (y * png.width + x) * png.channels;
  const step = png.channels >= 3 ? 1 : 0;
  return {
    r: png.data[i],
    g: png.data[i + step],
    b: png.data[i + step * 2],
  };
}
