# Shashank M · DevOps portfolio

[Live portfolio](https://shashank8317.github.io/) · [All projects](https://shashank8317.github.io/?view=all#projects)

## End-to-end verification

**6 of 6 projects passed locally on 1 January 2027.** Each run started from a fresh clone of the linked revision. The five Python suites recorded 122 passing tests including shared cases. Terraform ran separately.

| Project | Tested commit | Suite | Outcome |
| --- | --- | --- | --- |
| [Terraform AWS Infrastructure Platform](https://github.com/Shashank8317/terraform-aws-infrastructure-platform) | [`1825acd`](https://github.com/Shashank8317/terraform-aws-infrastructure-platform/commit/1825acd64a44c3db2a479c5dcbee5994a217ef9f) | 27 mock scenarios | 94 Trivy checks passed and 11 regressions caught |
| [End-to-End DevSecOps Pipeline](https://github.com/Shashank8317/devsecops-pipeline) | [`35d9051`](https://github.com/Shashank8317/devsecops-pipeline/commit/35d9051f068471432193a9485e18f0afd774fb94) | 12 Python tests | Unsafe build blocked |
| [Kubernetes GitOps Platform](https://github.com/Shashank8317/kubernetes-gitops-platform) | [`cb77ab1`](https://github.com/Shashank8317/kubernetes-gitops-platform/commit/cb77ab1002ec2fd976298ed8c642f170f31c8e0c) | 28 Python tests | Drift corrected and rollback confirmed |
| [Kubernetes Observability Stack](https://github.com/Shashank8317/kubernetes-observability-stack) | [`74597db`](https://github.com/Shashank8317/kubernetes-observability-stack/commit/74597db14515b1adcfcc47d7f731deb5f58d643f) | 33 Python tests | Alert threshold and recovery verified |
| [Python Cloud Automation Toolkit](https://github.com/Shashank8317/python-cloud-automation-toolkit) | [`19b23bd`](https://github.com/Shashank8317/python-cloud-automation-toolkit/commit/19b23bdb187e35c499416bff21d049ed27209d75) | 10 Python tests | Repeatable dry runs |
| [Internal Developer Platform](https://github.com/Shashank8317/internal-developer-platform) | [`6f417b2`](https://github.com/Shashank8317/internal-developer-platform/commit/6f417b265244c1cf1145f240740446225a24b3de) | 39 Python tests | Clean checkout matched the recorded results |

Four projects used an isolated Colima VM with disposable kind clusters for the Kubernetes runs. Terraform used mock plans and the Python inventory used stubbed S3 responses. No AWS resources were created. The VM and its data disk were deleted after testing. All six source secret scans returned zero findings. Package CVEs and live AWS behavior were outside the test scope.

## Run locally

Use Node 24, npm and Git. Run `npm ci --ignore-scripts --no-audit --no-fund` to install dependencies from the lockfile.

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

Keep private originals and local exports outside Git and the public build. Only the reviewed phone-free files belong in `public/downloads`.

## End-to-end checks

Run `npm run verify` for the full local website suite in a Git checkout. The source review covers tracked files and non-ignored new files, then exercises release safeguards with synthetic fixtures. This checks Astro types, builds both /My-Portfolio/ and /, then serves each build on a temporary loopback port and runs [browser tests](tests/browser.mjs). No GitHub account, cloud API or deployment is involved. The default browser is installed Chrome.

The checks cover 14 responsive widths on the home page, keyboard input, terminal history and unexpected commands, links, contact copy fallback, project filters, five simulations, article navigation, broken URLs, print styles and axe accessibility. Browser checks compare Word and PDF downloads byte for byte. Chromium checks two-page A4 and Letter output in memory. Clipboard operations are simulated. External links are checked for their targets without sending messages.

For optional browser checks, use locally installed Playwright engines. With the preview running, use the following commands.

```sh
export PLAYWRIGHT_BROWSERS_PATH="$PWD/.tools/browsers"
TEST_BROWSER=webkit npm test
TEST_BROWSER=firefox npm test
```

On macOS, the [test launcher](tests/launch.mjs) uses a temporary copy of the Playwright Firefox bundle and separate app identity to avoid opening personal browser data. See [Playwright issue 42768](https://github.com/microsoft/playwright/issues/42768). On a different machine, install the optional browser binaries with `node node_modules/playwright-core/cli.js install webkit firefox` after setting the same environment variable. For the infrastructure checks, follow the [offline lab guide](labs/terraform-aws/SECURITY.md).

## Edit content

- [Profile](src/data/profile.ts) controls all personal facts, employment history, workplace projects, education, contact links, skills and certifications. The public email is visible to crawlers. Review it before release.
- [Projects](src/data/projects.ts) feeds a shared [card component](src/components/ProjectCard.astro) with two workplace examples and six locally verified projects. The [Terraform results](labs/terraform-aws/evidence/verified.json) cover mock plans and configuration checks. The [browser simulations](src/data/simulate.ts) illustrate the concepts separately from the [recorded results](labs/platform/evidence/verified.json).
- [Engineering notes](src/data/notes.ts) contains the technical articles. Give each entry a unique slug and set its project field to the matching project slug. Every project needs a related article. Update the reviewed route list in scripts/review.mjs and the browser route checks when adding a page.
- [Career](src/components/Career.astro) is shared by the landing page and the [printable resume](src/pages/resume.astro). The standalone resume is omitted from the sitemap and marked noindex. It remains publicly readable wherever the site is served.
- [Roadmap](ROADMAP.md) defines local lab milestones. [Contributor instructions](AGENTS.md) cover budget and privacy.

## Design decisions

Astro renders static HTML for free hosting without a database or application server. Strict TypeScript checks component inputs. Tailwind handles responsive layout while shared CSS defines typography, focus, animation and print styles. Self-hosted fonts and the original SVG illustration avoid third-party page requests.

The terminal is a native dialog with a small command list. It displays text only. The project selector preserves the selected view in the URL. Disable browser headers and footers when saving to PDF.

The landing page highlights the Terraform case study and selected work from the supplied résumé. Semantic headings, keyboard navigation and reduced-motion support improve access. Canonical links, social metadata, structured profile data and a sitemap use the configured site address.

## Deployment stays manual

Follow the [release checklist](DEPLOYMENT.md). The [Pages workflow](.github/workflows/pages.yml) requires an approved manual run on main in a public repository. It verifies the actual output directory before uploading it. The [local checks](scripts/review.mjs) guard source paths, common credential patterns, the public file set and sitemap URLs. Use `npm run verify:pages` for a local rehearsal with a simulated repository address.

## Phase 2 · Terraform lab

The [local lab guide](labs/terraform-aws/README.md) explains the six modules, offline workflow and synthetic tests. The [case study](src/pages/terraform-aws.astro) displays only reviewed test output. Run `./scripts/check.sh` and `python3 scripts/verify-ci.py` from labs/terraform-aws after bootstrap to reproduce the results. Visit /terraform-aws/ on the running site.

## Local DevOps portfolio

Follow the [five-project guide](labs/platform/README.md) for Docker, Argo CD, Kubernetes, Prometheus, Grafana and stubbed S3. The Astro build reads reviewed lab evidence and test summaries. It never starts a cluster or calls AWS. Each case study explains the check, the observed result and how to reproduce it. The public site contains no dashboards, operational credentials or deployment controls.
