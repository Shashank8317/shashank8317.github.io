// Private, opt-in local preview. The Pages build never imports this module.
import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { readFile, readdir, lstat } from "node:fs/promises";
import { extname, resolve } from "node:path";
import { reviewSite } from "./review.mjs";

const root = resolve("dist");
const port = Number(process.env.RESUME_PORT || 4321);
const host = "127.0.0.1";
const origin = `http://${host}:${port}`;
await reviewSite(root, new URL("http://localhost:4321/"));
const word = "ShashankM-Resume.docx";
const pdf = "private/ShashankM-Resume.pdf";
const [original, converted] = await Promise.all([lstat(word), lstat(pdf)]);
if (
  !original.isFile() ||
  !converted.isFile() ||
  converted.mtimeMs < original.mtimeMs
)
  throw Error(
    "Export a fresh PDF of the Word résumé before starting this preview.",
  );

const types = {
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
  ".html": "text/html; charset=utf-8",
};
const pages = new Map();
for (const entry of await readdir(root, {
  recursive: true,
  withFileTypes: true,
})) {
  if (!entry.isFile()) continue;
  const file = resolve(entry.parentPath, entry.name);
  const url = file.slice(root.length).replace(/index\.html$/, "");
  pages.set(url, { body: await readFile(file), type: types[extname(file)] });
}
const documents = new Map([
  [
    "/resume/word",
    {
      body: await readFile(word),
      name: word,
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    },
  ],
  [
    "/resume/pdf",
    {
      body: await readFile(pdf),
      name: pdf.split("/").pop(),
      type: "application/pdf",
    },
  ],
]);

// Print the actual exported pages with native browser printing, including in
// browsers that disable embedded PDF viewers. No images are written to dist.
const info = execFileSync("pdfinfo", [pdf], {
  encoding: "utf8",
  env: { ...process.env, LC_ALL: "C" },
});
const count = Number(info.match(/^Pages:\s+(\d+)$/m)?.[1]);
const size = info.match(/^Page size:\s+([\d.]+) x ([\d.]+) pts/m);
if (!size || !count || count > 10)
  throw Error("Check the exported PDF's page size and count.");
const images = [];
for (let i = 1; i <= count; i++) {
  const path = "/resume/page-" + i;
  const body = execFileSync(
    "pdftoppm",
    ["-png", "-singlefile", "-f", String(i), "-r", "220", pdf],
    { maxBuffer: 16 * 1024 * 1024 },
  );
  documents.set(path, { body, type: "image/png" });
  images.push(
    `<img src="${path}" alt="Original résumé, page ${i} of ${count}">`,
  );
}
const resume = pages.get("/resume/");
const controls = `<div class="paper">
<div class="print-controls">
  <span class="eyebrow">Original résumé · Local only</span>
  <div class="doc-actions">
    <a class="btn" hidden data-file="/resume/word" download="${word}">Download Word</a>
    <a class="btn" hidden data-file="/resume/pdf" download="${pdf.split("/").pop()}">Download PDF</a>
    <button class="btn primary" id="print" disabled>Print résumé</button>
  </div>
</div>
<div class="sheets">${images.join("")}</div></div>
<style>
.doc-actions{display:flex;gap:10px;flex-wrap:wrap}
.sheets img{display:block;width:100%;background:white}
@media screen{.sheets img{border-radius:6px;margin:24px 0}.doc-actions .btn{min-height:44px;padding:0 15px;font-size:14px}}
@page{size:${size[1]}pt ${size[2]}pt;margin:0}
@media print{body,main.wrap,.paper,.sheets{margin:0!important;padding:0!important;width:100%!important;max-width:none!important}
.sheets img{height:100vh;object-fit:contain;break-inside:avoid}
.sheets img+img{break-before:page}}
</style>
<script>
// WebKit can omit fetch metadata on a direct download. Prepare same-origin
// blobs before the click so the save stays within the user's gesture.
for (const link of document.querySelectorAll('[data-file]')) {
  fetch(link.dataset.file, {cache:'no-store'})
    .then(response=>{
      if (!response.ok) throw Error('Download unavailable');
      return response.blob();
    })
    .then(blob=>{link.href=URL.createObjectURL(blob);link.hidden=false})
    .catch(()=>{link.textContent='Download unavailable';link.hidden=false});
}
window.addEventListener('load',()=>{
 const button=document.querySelector('#print');
 if([...document.querySelectorAll('.sheets img')].every(img=>img.naturalWidth)){
   button.disabled=false;
   button.onclick=()=>window.print();
 } else {button.textContent="Use PDF to print"}
});
</script>`;
const html = resume.body
  .toString()
  .replace(/(<main\b[^>]*>)[\s\S]*?(<\/main>)/, `$1${controls}$2`);
if (!html.includes('class="sheets"')) throw Error("Check the résumé template.");
resume.body = Buffer.from(html);
createServer((req, res) => {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  if (
    req.headers.host !== host + ":" + port ||
    !["GET", "HEAD"].includes(req.method) ||
    (req.headers.origin && req.headers.origin !== origin)
  ) {
    res.writeHead(403).end();
    return;
  }
  const path = req.url.split("?")[0];
  const file = documents.get(path);
  if (
    file &&
    (req.headers["sec-fetch-site"] !== "same-origin" ||
      !req.headers.referer?.startsWith(origin + "/resume/"))
  ) {
    res.writeHead(403).end();
    return;
  }
  const page = file || pages.get(path) || pages.get("/404.html");
  if (page.name)
    res.setHeader("Content-Disposition", `attachment; filename="${page.name}"`);
  res.writeHead(file || pages.has(path) ? 200 : 404, {
    "Content-Type": page.type,
    "Content-Length": page.body.length,
  });
  res.end(req.method === "HEAD" ? undefined : page.body);
}).listen(port, host, () =>
  console.log("Original résumé preview at " + origin + "/resume/"),
);
