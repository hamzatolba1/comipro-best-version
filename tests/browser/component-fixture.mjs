import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdir, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { webpack } = require("next/dist/compiled/webpack/webpack");
export async function startComponentFixture(name, entry, aliases = {}) {
  const artifacts = path.resolve("tests/browser/artifacts");
  const bundle = path.join(artifacts, name);
  await mkdir(bundle, { recursive: true });
  const compiler = webpack({
    mode: "production", target: "web", devtool: false, entry: path.resolve(entry),
    output: { path: bundle, filename: "fixture.js" },
    resolve: { extensions: [".tsx", ".ts", ".mjs", ".js"], alias: { ...aliases, "@": path.resolve("src") } },
    module: { rules: [{ test: /\.tsx?$/, exclude: /node_modules/, use: path.resolve("tests/browser/component-loader.cjs") }] },
    optimization: { minimize: false },
  });
  try {
    await new Promise((resolve, reject) => compiler.run((error, stats) => error || stats.hasErrors() ? reject(error ?? Error(stats.toString({ all: false, errors: true }))) : resolve()));
  } finally { await new Promise((resolve) => compiler.close(resolve)); }
  const cssDirectory = path.resolve(".next/static/css");
  const cssFiles = (await readdir(cssDirectory)).filter((file) => file.endsWith(".css"));
  assert.ok(cssFiles.length, "Run npm run build before isolated component tests");
  const css = (await Promise.all(cssFiles.map((file) => readFile(path.join(cssDirectory, file), "utf8")))).join("\n");
  const javascript = await readFile(path.join(bundle, "fixture.js"));
  const server = createServer(async (request, response) => {
    const url = new URL(request.url, "http://127.0.0.1");
    if (url.pathname === "/fixture.js") { response.setHeader("Content-Type", "application/javascript; charset=utf-8"); return response.end(javascript); }
    if (url.pathname === "/styles.css") { response.setHeader("Content-Type", "text/css; charset=utf-8"); return response.end(css); }
    if (url.pathname === "/brand/comipro-official.png") { response.setHeader("Content-Type", "image/png"); return response.end(await readFile(path.resolve("public/brand/comipro-official.png"))); }
    if (url.pathname !== "/") { response.statusCode = 404; return response.end(); }
    response.setHeader("Content-Type", "text/html; charset=utf-8");
    response.end('<!doctype html><html class="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/styles.css"></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>');
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { base: `http://127.0.0.1:${server.address().port}`, artifacts, close: () => new Promise((resolve) => server.close(resolve)) };
}
