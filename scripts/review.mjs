// Shared preflight for the repository and the exact directory uploaded to Pages.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstat, readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

export function pagesUrl(repo) {
  if (!/^[a-z\d][a-z\d-]*\/[a-z\d_.-]+$/i.test(repo) || /\/\.{1,2}$/.test(repo))
    throw Error("Expected a GitHub owner/repository");
  const [owner, name] = repo.split("/");
  const host = owner.toLowerCase() + ".github.io";
  return new URL(
    name.toLowerCase() === host ? "/" : "/" + name + "/",
    "https://" + host,
  );
}

// Do not log matching text. Full local scans also use Trivy's secret scanner.
const sensitive = [
  /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/,
  /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/,
  /\b(?:gh[pousr]_|github_pat_|npm_)[a-zA-Z0-9_]{30,}\b/,
  /\b(?:sk-(?:proj-)?|xox[baprs]-)[a-zA-Z0-9_-]{24,}/,
  /(?:aws_secret_access_key|password|api[_-]?key|access[_-]?token|client[_-]?secret)["']?\s*[:=]\s*["']?[a-zA-Z0-9/+._=-]{16,}/i,
  /https?:\/\/[^\s/"'<>:@]+:[^\s/"'<>@]+@/i,
  /(?:\/Users\/|\/home\/|[a-z]:\\Users\\)[^/\s"']+[\\/]/i,
];
export function checkText(name, data) {
  if (data.includes("\0") || sensitive.some((pattern) => pattern.test(data)))
    throw Error("Review potentially sensitive content in " + name);
}

// Only admit the exact phone-free exports reviewed together. A private
// original copied over a public filename must fail before upload.
const resumeAssets = new Map([
  ["downloads/ShashankM-Resume.docx", "96aee9737206caad8ac0faae752d1573c58b6598e8b79c646120456637a9dda0"],
  ["downloads/ShashankM-Resume.pdf", "1d90e13462cdf93d11efefdb428ff3cc8a131394070fb029834331a22ee7b679"],
  ["downloads/resume-page-1.png", "66094f64e3f830ee0f08c82724388e8a7fc282c794be50aa26dffdbe048db9d5"],
  ["downloads/resume-page-2.png", "cef1fc5fa128fac6edc037852d06c4ed16a3821449709e3cc958515600597bfd"],
]);
function checkResumeAsset(path, data) {
  if (createHash("sha256").update(data).digest("hex") !== resumeAssets.get(path))
    throw Error("Unreviewed résumé content in " + path);
}
const allowedSource =
  /^(?:\.github\/workflows\/(?:pages|terraform-mocks)\.yml|\.gitignore|[A-Z]+\.md|astro\.config\.mjs|package(?:-lock)?\.json|tsconfig\.json|public\/logo\.svg|(?:tests|scripts)\/[\w.-]+\.mjs|src\/.+\.(?:astro|ts|css)|labs\/(?:platform|terraform-aws)\/(?:.+\.(?:tf|hcl|md|txt|json|py|sh|yaml|yml)|images\.lock|lab|devsecops\/(?:Dockerfile|\.dockerignore)))$/;
export function checkSourcePath(path) {
  if (path.startsWith("public/") && resumeAssets.has(path.slice(7))) return;
  if (
    !allowedSource.test(path) ||
    /(^|\/)(?:private|\.aws|\.kube|\.terraform|\.tools|node_modules|\.env[^/]*|kubeconfig[^/]*|[^/]*(?:credentials|service[-_]account|secrets?)[^/]*)($|\/)/i.test(
      path,
    ) ||
    /\.(?:tfvars|tfstate|tfplan)(?:\.|$)/i.test(path)
  )
    throw Error("Unreviewed repository path: " + path);
}

async function regular(path) {
  const file = await lstat(path);
  if (!file.isFile() || file.nlink !== 1)
    throw Error("Only regular, unlinked files are allowed: " + path);
}
export async function reviewSource() {
  const files = execFileSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    { encoding: "utf8" },
  )
    .split("\0")
    .filter(Boolean);
  if (
    !files.includes("package-lock.json") ||
    !files.includes(".github/workflows/pages.yml")
  )
    throw Error("Run from the portfolio repository root");
  for (const path of resumeAssets.keys())
    if (!files.includes("public/" + path)) throw Error("Missing résumé asset " + path);
  for (const name of files) {
    checkSourcePath(name);
    await regular(name);
    if (name.startsWith("public/") && resumeAssets.has(name.slice(7)))
      checkResumeAsset(name.slice(7), await readFile(name));
    else checkText(name, await readFile(name, "utf8"));
  }
  console.log(files.length, "repository files reviewed");
}

const pages = [
  "",
  "automation/",
  "blog/mock-plans/",
  "blog/root-container/",
  "blog/gitops-rollback/",
  "blog/alert-boundary/",
  "blog/s3-dry-run/",
  "blog/service-rehearsal/",
  "blog/eks-release-review/",
  "blog/scaling-inference/",
  "blog/testing-egress/",
  "developer-platform/",
  "devsecops/",
  "gitops/",
  "llm-serving/",
  "observability/",
  "prism/",
  "terraform-aws/",
];
export async function reviewSite(root, url) {
  if (!(await lstat(root)).isDirectory())
    throw Error("Expected build directory");
  const required = new Set([
    ...pages.map((p) => p + "index.html"),
    ...resumeAssets.keys(),
    "resume/index.html",
    "404.html",
    "sitemap-0.xml",
    "sitemap-index.xml",
    "logo.svg",
  ]);
  const files = await readdir(root, { recursive: true, withFileTypes: true });
  for (const file of files) {
    const full = join(file.parentPath, file.name);
    const name = full.slice(root.length + 1);
    if (file.isDirectory()) continue;
    await regular(full);
    if (
      !required.delete(name) &&
      !/^_astro\/[a-zA-Z0-9_.-]+\.(?:css|js|woff2)$/.test(name)
    )
      throw Error("Unreviewed Pages file: " + name);
    if (resumeAssets.has(name)) {
      checkResumeAsset(name, await readFile(full));
      continue;
    }
    if (name.endsWith(".woff2")) {
      if ((await readFile(full)).subarray(0, 4).toString() !== "wOF2")
        throw Error("Invalid font");
      continue;
    }
    const content = await readFile(full, "utf8");
    checkText(name, content);
    const references = name === "resume/index.html"
      ? content.replaceAll(new URL("downloads/ShashankM-Resume.docx", url).pathname, "")
      : content;
    if (/\.docx\b/i.test(references))
      throw Error("Private document reference in " + name);
    if (name.endsWith(".xml")) {
      const entries = [...content.matchAll(/<loc>([^<]+)<\/loc>/g)]
        .map((m) => m[1])
        .sort();
      const paths = name === "sitemap-index.xml" ? ["sitemap-0.xml"] : pages;
      const expected = paths.map((p) => new URL(p, url).href).sort();
      if (JSON.stringify(entries) !== JSON.stringify(expected))
        throw Error("Unexpected sitemap in " + name);
    }
  }
  if (required.size)
    throw Error("Missing Pages files: " + [...required].join(", "));
  console.log("Verified Pages output for", url.href);
}
