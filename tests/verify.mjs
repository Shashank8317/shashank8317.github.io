// Serve only the built site on an ephemeral loopback port. Test both URL layouts.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { pagesUrl, reviewSite, reviewSource } from "../scripts/review.mjs";
const cli = resolve("node_modules/astro/bin/astro.mjs");
async function run(...args) {
  const child = spawn(process.execPath, args, { stdio: "inherit" });
  const [code] = await once(child, "exit");
  if (code !== 0) throw new Error(`${args.join(" ")} failed (${code})`);
}
const types = {
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
};
await reviewSource();
await run("--test", "tests/release.test.mjs");
await run(cli, "check");
const layouts = [
  [new URL("https://example.github.io/My-Portfolio/"), ".tools/pages-preview"],
  [new URL("http://localhost:4321/"), "dist"],
];
if (process.argv.includes("--pages")) {
  // Build into the upload directory last and never rebuild after verification.
  const repo =
    process.env.GITHUB_REPOSITORY ||
    (process.env.GITHUB_ACTIONS ? "" : "example/My-Portfolio");
  layouts.push([pagesUrl(repo), "dist"]);
}
for (const [site, dest] of layouts) {
  const base = site.pathname;
  process.env.PAGES_URL = site.href;
  await run(cli, "build", "--outDir", dest);
  const root = resolve(dest);
  await reviewSite(root, site);
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, "http://127.0.0.1").pathname;
    const file = resolve(
      root,
      path.slice(base.length) + (path.endsWith("/") ? "index.html" : ""),
    );
    try {
      if (
        !path.startsWith(base) ||
        !file.startsWith(root + sep) ||
        !types[extname(file)]
      )
        throw new Error();
      const data = await readFile(file);
      res.writeHead(200, { "Content-Type": types[extname(file)] }).end(data);
    } catch {
      res
        .writeHead(404, { "Content-Type": "text/html; charset=utf-8" })
        .end(await readFile(resolve(root, "404.html")));
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    await run(
      "tests/browser.mjs",
      `http://127.0.0.1:${server.address().port}${base}`,
    );
  } finally {
    server.close();
  }
}
