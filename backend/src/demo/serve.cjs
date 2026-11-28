const { access, readFile } = require("node:fs/promises");
const { createServer } = require("node:http");
const { extname, join } = require("node:path");
const { createApi } = require("./api.cjs");

const dist = join(__dirname, "..", "..", "..", "frontend", "dist");
const indexFile = join(dist, "index.html");
const assetTypes = {
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
};

const host = "127.0.0.1";
const port = Number(process.env.PORT || 8000);

async function serveStatic(request, response, pathname) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }

  const isIndex = pathname === "/" || pathname === "/index.html";
  const asset = /^\/assets\/([a-z0-9_-][a-z0-9._-]*)$/i.exec(pathname)?.[1];
  const type = isIndex ? "text/html; charset=utf-8" : asset && assetTypes[extname(asset)];
  if (!type) {
    response.writeHead(404).end("Page unavailable");
    return;
  }

  try {
    const bytes = await readFile(isIndex ? indexFile : join(dist, "assets", asset));
    response.writeHead(200, {
      "Content-Type": type,
      "Content-Length": bytes.length,
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
    });
    response.end(request.method === "HEAD" ? undefined : bytes);
  } catch (error) {
    const status = error.code === "ENOENT" ? 404 : 500;
    response.writeHead(status).end("File unavailable");
  }
}

async function start() {
  try {
    await access(indexFile);
  } catch (error) {
    if (error.code === "ENOENT") throw new Error("Run npm run build before npm run start:demo.");
    throw error;
  }
  const serveApi = await createApi();
  const server = createServer((request, response) => {
    const pathname = request.url.split("?")[0];
    if (pathname === "/api" || pathname.startsWith("/api/")) return serveApi(request, response);
    return serveStatic(request, response, pathname);
  });

  server.on("error", error => {
    console.error(error.code === "EADDRINUSE" ? `Port ${port} is already in use.` : error.message);
    process.exitCode = 1;
  });
  server.listen(port, host, () => {
    console.log(`PlaceMate is running at http://${host}:${server.address().port}`);
  });
}

start().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
