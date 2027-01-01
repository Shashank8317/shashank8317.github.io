import test from "node:test";
import assert from "node:assert/strict";
import {
  pagesUrl,
  checkSourcePath,
  checkText,
  reviewSite,
} from "../scripts/review.mjs";
import { mkdir, mkdtemp, rm, symlink, writeFile, link } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

test("Pages uses the repository's original case and the owner's lowercase hostname", () => {
  assert.equal(
    pagesUrl("Example/My-Portfolio").href,
    "https://example.github.io/My-Portfolio/",
  );
  assert.equal(
    pagesUrl("Example/EXAMPLE.github.io").href,
    "https://example.github.io/",
  );
  for (const bad of [
    "",
    "owner/..",
    "owner//site",
    "owner/one/two",
    "owner/repo?override",
  ])
    assert.throws(() => pagesUrl(bad));
});
test("private files stay outside the source list", () => {
  for (const file of [
    "resume.docx",
    "ShashankM-Resume.docx",
    "public/downloads/other.docx",
    "public/downloads/private.pdf",
    "public/downloads/resume-page-3.png",
    "private/resume.pdf",
    ".aws/credentials",
    "src/.env.ts",
    "labs/platform/credentials.json",
    "public/private.html",
    "labs/terraform-aws/test.tfvars.json",
    "labs/terraform-aws/terraform.tfstate",
    "labs/platform/kubeconfig.yaml",
    "src/private/data.ts",
    ".tools/cache.js",
  ])
    assert.throws(() => checkSourcePath(file), file);
  checkSourcePath("labs/terraform-aws/.terraform.lock.hcl");
});
test("reject credential patterns without showing their contents", () => {
  for (const value of [
    "AKIA" + "Z".repeat(16),
    "ghp_" + "a".repeat(36),
    "-----BEGIN " + "OPENSSH PRIVATE KEY-----",
    "https://name:" + "sample.invalid@example.invalid/",
    "/Users" + "/example/file",
    "x\0y",
  ])
    assert.throws(
      () => checkText("fixture", value),
      (error) => !error.message.includes(value),
    );
});
test("reject missing assets, arbitrary output, symlinks and hard links", async () => {
  const dir = await mkdtemp(join(tmpdir(), "pages-check-"));
  const url = pagesUrl("example/site");
  try {
    await assert.rejects(reviewSite(dir, url), /Missing Pages files/);
    const target = join(dir, "logo.svg");
    const extra = join(dir, "private.html");
    await writeFile(extra, "sample");
    await writeFile(target, "sample");
    await assert.rejects(reviewSite(dir, url), /Unreviewed Pages file/);
    await rm(extra);
    await symlink(target, join(dir, "404.html"));
    await assert.rejects(reviewSite(dir, url), /unlinked files/);
    await rm(join(dir, "404.html"));
    await link(target, join(dir, "index.html"));
    await assert.rejects(reviewSite(dir, url), /unlinked files/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("a stale sitemap or text credential in a non-HTML file stops upload", async () => {
  const dir = await mkdtemp(join(tmpdir(), "pages-check-"));
  const url = pagesUrl("example/site");
  try {
    await writeFile(
      join(dir, "sitemap-index.xml"),
      "<loc>http://localhost:4321/sitemap-0.xml</loc>",
    );
    await assert.rejects(reviewSite(dir, url), /Unexpected sitemap/);
    await writeFile(join(dir, "sitemap-index.xml"), "ghp_" + "z".repeat(36));
    await assert.rejects(reviewSite(dir, url), /sensitive content/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("reject a substituted file even under a reviewed résumé filename", async () => {
  const dir = await mkdtemp(join(tmpdir(), "resume-check-"));
  try {
    await mkdir(join(dir, "downloads"));
    for (const file of ["ShashankM-Resume.docx", "ShashankM-Resume.pdf", "resume-page-1.png", "resume-page-2.png"]) {
      checkSourcePath("public/downloads/" + file);
      const target = join(dir, "downloads", file);
      await writeFile(target, "unreviewed export");
      await assert.rejects(reviewSite(dir, pagesUrl("example/site")), /Unreviewed résumé content/);
      await rm(target);
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
