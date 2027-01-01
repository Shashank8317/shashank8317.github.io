# Contributor guide

- Keep the site static. Use Astro components, strict TypeScript, Tailwind utilities and shared CSS. Use native HTML controls and minimal client scripts.
- Maintain personal facts in src/data/profile.ts and lab descriptions in src/data/projects.ts. Keep all unfinished projects in progress. Never infer employers, dates, certifications, results or metrics.
- Use local fonts and assets. Preserve keyboard access, visible focus, reduced motion and mobile layouts. Use base-aware assets and relative section links.
- Run npm ci, npm run check and npm run build. Test the production preview at phone and desktop sizes, including navigation, terminal, project details and print. Verify a repository subpath before deployment.
- Never commit credentials, private documents, state, kubeconfigs or local tooling. Review the staged diff and generated files. Treat all content under public and all rendered data as public.
- Only the four reviewed phone-free résumé assets in public/downloads may be published with the approved site. Preserve the original locally. Recheck document parts, metadata, text and rendered pages before changing the content hashes in scripts/review.mjs.
- No paid resources, cards, live cloud operations or AWS credentials. Use local mocks. Never push, publish or dispatch deployment without explicit approval.
- For labs/terraform-aws, use scripts/bootstrap.sh for tool downloads and scripts/check.sh for execution. Use mock_provider with explicit plan commands in every test. Never run standalone cloud plans, applies or destroys. Run scripts/check.sh --refresh only after intentional changes, review the generated reference and evidence, then rerun scripts/check.sh. Treat all evidence as public site content.
- For labs/platform, use the isolated ./lab wrapper, synthetic data, the dedicated kind cluster and stubbed AWS client. Run ./lab test and ./lab rehearse after setup. Refresh evidence only after reviewing changes, compare a second run and use ./lab down when finished. Never publish runtime logs, kubeconfig, the VM cache or user documents.
