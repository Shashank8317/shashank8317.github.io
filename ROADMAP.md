# Portfolio roadmap

## 1 · Portfolio foundation

- Inspect macOS and isolate build dependencies.
- Build the responsive Astro site, terminal, editable content and printable résumé.
- Check types, production output, keyboard and mobile behavior and Pages subpaths.
- Before release, confirm contact links, review the public files and get Shashank’s explicit permission. Publishing is a separate manual step.

## 2 · Local infrastructure

All six projects have passed local verification. The [Terraform lab](labs/terraform-aws/README.md) covers six modules and 33 resource addresses. Its [results](labs/terraform-aws/evidence/verified.json) summarize 27 mock tests, 11 deliberate regressions and 94 passing Trivy checks. The [security walkthrough](labs/terraform-aws/SECURITY.md) explains the controls, CI failure tests and limits of mock plans. No live deployment is planned.

The [five platform projects](labs/platform/README.md) passed local verification on Apple Silicon. The [clean checkout report](labs/platform/evidence/verified.json) records the results. The template uses mock data, a disposable cluster and cached dependencies. These local results apply only to the specified scenarios.

| Project | Local scope | Verification scope |
| --- | --- | --- |
| Terraform AWS Infrastructure Platform | Model VPC, IAM, EC2, RDS, S3 and EKS modules using mock providers only | Format, validate and run mocked tests offline with synthetic inputs. Include architecture and test output. |
| End-to-End DevSecOps Pipeline | Run unit tests, image builds and Trivy scans locally | Demonstrate a blocked synthetic failing fixture and a passing build. Document remediation. |
| Kubernetes GitOps Platform | Reconcile Helm releases on kind using Argo CD and local Git | Record drift correction, rollback and clean teardown. |
| Kubernetes Observability Stack | Deploy Prometheus and Grafana on kind | Trigger a controlled local incident, capture the alert and publish a sanitized runbook. |
| Python Cloud Automation Toolkit | Stub AWS API responses with botocore Stubber | Test pagination, retries and dry runs with no credentials or external calls. |
| Internal Developer Platform | Assemble the local labs into a service template and CLI | Reproduce setup, deployment, monitoring and removal from a clean checkout. |

## 3 · Hiring materials

Keep all six case studies aligned with their respective test reports. Recheck reproducible commands and link only reviewed public repositories. Add verified work history, certifications and authored articles when supplied. Review the printable résumé for each application.

## 4 · Approved release and maintenance

Use only free GitHub Pages on a public repository and the included GitHub-hosted standard Linux runner. Stop if billing or card entry is requested. Review the preview and repository history before any upload. After approval, check links, metadata, keyboard navigation and narrow screens on the live URL. Recheck dependencies and factual claims with each update.
