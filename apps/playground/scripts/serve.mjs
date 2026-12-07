import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".json": "application/json",
};

async function resolveFile(root, url) {
  const path = normalize(decodeURIComponent(new URL(url, "http://localhost").pathname));
  const file = join(root, path);
  if (!file.startsWith(root)) return null;
  try {
    const info = await stat(file);
    return info.isDirectory() ? join(file, "index.html") : file;
  } catch {
    return join(root, "index.html");
  }
}

/** Serves a built app with an SPA fallback to `index.html`, without caching. */
export function serve(root, port) {
  return createServer(async (request, response) => {
    const file = await resolveFile(root, request.url ?? "/");
    if (file === null) {
      response.writeHead(403).end();
      return;
    }
    response.writeHead(200, {
      "content-type": types[extname(file)] ?? "application/octet-stream",
      "cache-control": "no-store",
    });
    createReadStream(file)
      .on("error", () => response.destroy())
      .pipe(response);
  }).listen(port, "0.0.0.0", () => {
    console.log(`Serving ${root} on http://localhost:${port}`);
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  serve(resolve(process.argv[2] ?? "dist"), Number(process.argv[3] ?? 4174));
}
