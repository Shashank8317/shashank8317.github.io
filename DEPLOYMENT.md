# Release checklist for GitHub Pages

The portfolio is a static site. Publication requires Shashank's explicit approval. The checkout, local tests and rehearsal commands below do not create a repository, transfer files or start a remote workflow.

## Review what becomes public

- The repository exposes its **source and history**. The website exposes only the files under dist. Review the two separately. Keep the original résumé, private documents, tool caches, credentials, state files, SSH keys, kubeconfigs and raw logs outside Git.
- The public profile includes a name, location, employment details, LinkedIn URL and email. The résumé page, phone-free Word and PDF downloads, and two print images become publicly readable. The HTML noindex tag and sitemap exclusion do not protect the files. Check all four assets before approval. The release review rejects changed bytes, including an original copied under the public filename. See [public résumé updates](README.md#public-résumé).
- Check the author name and email before any commit. A GitHub-provided private commit email can keep a personal address out of Git history.
- Keep the six labs local. The website renders selected evidence and never runs a VM, Terraform, Kubernetes or AWS operations. Reproduce the [Terraform checks](labs/terraform-aws/SECURITY.md) and [five-project rehearsal](labs/platform/README.md) after changing lab code.

## Rehearse locally

From a Git checkout, use Node 24, npm and Chrome. The commands below use a fictitious repository name. All browser tests run on loopback.

```sh
export ASTRO_TELEMETRY_DISABLED=1
npm run review
npm ci --ignore-scripts --no-audit --no-fund
GITHUB_REPOSITORY=example/My-Portfolio npm run verify:pages
git status --short
git diff --cached --check
git diff --cached --stat
```

The test builds a repository subpath, the site root and finally the intended Pages address. The final dist uses the supplied repository name. Never publish a rehearsal with a simulated hostname. Use `npm run verify` to restore a root-based local preview. Use `GITHUB_REPOSITORY=example/example.github.io` for a simulated user site.

Review any unexpected files or scanner findings before continuing. The built-in review checks common patterns and rejects unexpected files, links and stale sitemap URLs. It cannot prove the absence of secrets. With the cached Trivy binary, run a second check on a clean snapshot of the staged files and the built directory. Do not put scan logs in the repository.

```sh
snapshot=$(mktemp -d)
git checkout-index --all --prefix="$snapshot/"
for folder in "$snapshot" dist; do
  .tools/terraform/bin/trivy fs --scanners secret --offline-scan --disable-telemetry --skip-version-check --skip-db-update --exit-code 1 "$folder" || exit 1
done
```

Check the staged file list first. An empty index means there is no snapshot to review. Discard the temporary snapshot after checking it. Inspect any new Git history before uploading it. If a real credential is found, stop, revoke it and remove it from the release and history before proceeding.

## Only after approval

1. Confirm the target GitHub owner, public repository name and reviewed revision. Use [GitHub Free for public Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) and [standard hosted runners](https://docs.github.com/en/billing/concepts/product-billing/github-actions). Stop if any payment method, subscription, paid runner or custom domain is requested.
2. Publish only the reviewed Git content to main. In the repository's **Settings → Pages**, choose **GitHub Actions** as the [publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). Keep the default HTTPS address. Do not set up a branch-based deployment.
3. Open **Actions → Publish portfolio → Run workflow**. Select main and check the approval box only for the reviewed revision. A push alone does not run this workflow. Keep Terraform mock checks separate.
4. The build job checks the final Pages directory on a standard Ubuntu runner. Only the deployment job has Pages and identity-token write permissions. The workflow uses the owner's lowercase hostname and preserves the repository's case in project paths. A repository named after the owner's github.io hostname uses the site root.
5. Verify the URL returned by the deployment, the sitemap, a direct project refresh, the 404 return link, mobile navigation, contact links and the printable résumé. If necessary, unpublish the Pages site from Settings. Unpublishing a site leaves its public Git history accessible. Reverting and publishing a new revision requires fresh approval.

The hosted workflow and live URL can only be verified after an authorized release. Local tools never dispatch it.
