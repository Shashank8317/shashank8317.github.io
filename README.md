# Shashank M · DevOps portfolio

## Run locally

On this Mac, start in the repository root and activate the project-local Node 24 runtime in each new shell.

```sh
export PATH="$PWD/.tools/runtime/bin:$PATH"
export ASTRO_TELEMETRY_DISABLED=1
```

The runtime is ignored by Git. On a fresh checkout, use a standalone Node 24 installation with npm. Run `npm ci --ignore-scripts --no-audit --no-fund` once to install dependencies from the lockfile.

- Open the running site at http://127.0.0.1:4321/. Use Ctrl-C in its terminal before switching servers.
- Run `npm run dev -- --host 127.0.0.1` for live editing.
- Run `npm run check` and `npm run build` to verify changes. Run `npm run preview -- --host 127.0.0.1` to serve the latest build.
- Run `npm test` with the server running. The test uses installed Chrome, Playwright and axe-core. To test another local preview, pass its URL after `npm test --`. Also manually check keyboard focus, reduced motion and print preview.

## Public résumé

The standard preview and Pages build serve the reviewed Word and PDF files under [public/downloads](public/downloads). The résumé page keeps responsive HTML for reading. Its print button uses two 220 dpi images rendered from the same phone-free PDF. Download the PDF for selectable text.

To update, make a separate copy of the original outside the public directory. Remove the phone number and any private content, including document metadata, comments, revisions and links. Export a fresh PDF from that copy. Inspect the unzipped Word parts, PDF text and metadata, and both rendered pages before moving reviewed files into public/downloads. Never place the original there.

Regenerate the images from the reviewed PDF and inspect both pages before updating the four SHA-256 values in [the release checks](scripts/review.mjs). Changes to the page count or dimensions also require updating the print template and browser tests.

```sh
pdftoppm -r 220 -png public/downloads/ShashankM-Resume.pdf public/downloads/resume-page
shasum -a 256 public/downloads/*
npm run verify
```

## Private original preview

For the private preview, keep the Word résumé in the project root and its matching PDF export in the ignored private directory. The local preview requires Poppler's pdfinfo and pdftoppm commands. After a Word edit, export a fresh PDF from the same file. With LibreOffice installed, the export command is shown below.

```sh
mkdir -p private
soffice --headless --convert-to pdf --outdir private ShashankM-Resume.docx
npm run build
npm run preview:resume
```

Open [the local résumé](http://127.0.0.1:4321/resume/) from this Mac. Download Word returns the exact source, Download PDF returns the local export, and Print résumé uses high-resolution renderings of the exported pages. For selectable text use the PDF download. Stop with Ctrl-C before switching previews. The server reads its files at startup, so restart after changes. Keep the server on loopback and do not forward it. This local preview is for a trusted Mac.

The original and its private export contain the phone number. Keep both outside Git and dist. Run automated public website checks with `npm run verify` or the standard preview.

## End-to-end checks

Run `npm run verify` for the full local website suite in a Git checkout. The source review covers tracked files and non-ignored new files, then exercises release safeguards with synthetic fixtures. This checks Astro types, builds both /My-Portfolio/ and /, then serves each build on a temporary loopback port and runs [browser tests](tests/browser.mjs). No GitHub account, cloud API or deployment is involved. The default browser is installed Chrome.

The checks cover 14 responsive widths on the home page, keyboard input, terminal history and unexpected commands, links, contact copy fallback, project filters, five simulations, article navigation, broken URLs, print styles and axe accessibility. Browser checks compare Word and PDF downloads byte for byte. Chromium checks two-page A4 and Letter output in memory. Clipboard operations are simulated. External links are checked for their targets without sending messages.

Optional additional engines were installed under the ignored .tools folder on this Mac. With the preview running, use the following commands.

```sh
export PLAYWRIGHT_BROWSERS_PATH="$PWD/.tools/browsers"
TEST_BROWSER=webkit npm test
TEST_BROWSER=firefox npm test
```

On macOS, the [test launcher](tests/launch.mjs) uses a temporary copy of the Playwright Firefox bundle and separate app identity to avoid opening personal browser data. See [Playwright issue 42768](https://github.com/microsoft/playwright/issues/42768). On a different machine, install the optional browser binaries with `node node_modules/playwright-core/cli.js install webkit firefox` after setting the same environment variable. For the infrastructure checks, follow the [offline lab guide](labs/terraform-aws/SECURITY.md).

## Edit content

- [Profile](src/data/profile.ts) controls all personal facts, employment history, workplace projects, education, contact links, skills and certifications. The public email is visible to crawlers. Review it before release.
- [Projects](src/data/projects.ts) feeds a shared [card component](src/components/ProjectCard.astro) with two workplace examples and six locally verified projects. The [Terraform results](labs/terraform-aws/evidence/verified.json) cover mock plans and configuration checks. The [browser simulations](src/data/simulate.ts) illustrate the concepts separately from the [recorded results](labs/platform/evidence/verified.json).
- [Engineering notes](src/data/notes.ts) contains the two technical articles. Add new entries with unique URL slugs. Update the reviewed route list in scripts/review.mjs and the browser route checks when adding a page.
- [Career](src/components/Career.astro) is shared by the landing page and the [printable resume](src/pages/resume.astro). The standalone resume is omitted from the sitemap and marked noindex. It remains publicly readable wherever the site is served.
- [Roadmap](ROADMAP.md) defines local lab milestones. [Contributor instructions](AGENTS.md) cover budget and privacy.

## Design decisions

Astro renders static HTML for free hosting without a database or application server. Strict TypeScript checks component inputs. Tailwind handles responsive layout while shared CSS defines typography, focus, animation and print styles. Self-hosted fonts and the original SVG illustration avoid third-party page requests.

The terminal is a native dialog with a small command list. It displays text only. The project selector preserves the selected view in the URL. Disable browser headers and footers when saving to PDF.

The landing page highlights the Terraform case study and selected work from the supplied résumé. Semantic headings, keyboard navigation and reduced-motion support improve access. Canonical links, social metadata, structured profile data and a sitemap use the configured site address.

## Deployment stays manual

Follow the [release checklist](DEPLOYMENT.md). The [Pages workflow](.github/workflows/pages.yml) requires an approved manual run on main in a public repository. It verifies the actual output directory before uploading it. The [local checks](scripts/review.mjs) guard source paths, common credential patterns, the public file set and sitemap URLs. Use `npm run verify:pages` for a local rehearsal with a simulated repository address.

## Initial Mac inventory

macOS 27.0 on arm64 had Git 2.54.0, Homebrew 7.0.7, Python 3.14.7, Bash, AWS CLI 2.35.1, Chrome and Safari. The bundled Node 24 runtime could not load third-party native modules. A checksum-verified standalone Node 24.24.0 with npm was installed inside .tools. Astro, TypeScript and Tailwind are project dependencies.

npm, pnpm, Yarn, GitHub CLI, Docker, Colima, kubectl, Helm, kind, minikube and Terraform were absent from the initial PATH. Only npm was needed for this phase.

## Phase 2 · Terraform lab

The [local lab guide](labs/terraform-aws/README.md) explains the six modules, offline workflow and synthetic tests. The [case study](src/pages/terraform-aws.astro) displays only reviewed test output. Run `./scripts/check.sh` and `python3 scripts/verify-ci.py` from labs/terraform-aws after bootstrap to reproduce the results. Visit /terraform-aws/ on the running site.

## Local DevOps portfolio

Follow the [five-project guide](labs/platform/README.md) for Docker, Argo CD, Kubernetes, Prometheus, Grafana and stubbed S3. The Astro build reads only the reviewed JSON outcomes. It never starts a cluster or calls AWS. Each case study explains the check, the observed result and how to reproduce it. The public site contains no dashboards, operational credentials or deployment controls.
