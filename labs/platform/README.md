# Five local DevOps labs

A synthetic Python service moves through a Docker build, security checks, an in-cluster Git repository, Helm rendering by Argo CD, and an observed incident. A separate stubbed inventory runs as a preflight. All deployments stay in one disposable kind cluster on this Mac.

| Project | Implementation and walkthrough |
| --- | --- |
| End-to-End DevSecOps Pipeline | [Release policy and remediation](devsecops/README.md) |
| Kubernetes GitOps Platform | [Reconciliation and rollback](gitops/README.md) |
| Kubernetes Observability Stack | [Alert runbook](observability/README.md) |
| Python Cloud Automation Toolkit | [Stubbed inventory and retention tags](automation/README.md) |
| Internal Developer Platform | [Self-service deployment](developer-platform/README.md) |

## Reproduce the recorded run

Use an Apple Silicon Mac with hardware virtualization, Git, curl and Python 3.14 with venv. The VM uses four virtual CPUs, 5 GiB RAM and a 25 GiB sparse disk. Allow additional space for downloaded archives and build caches. No accounts, cards, AWS CLI, Docker Desktop or cloud setup are required.

From the repository root, run these commands in order.

```sh
cd labs/platform
./lab bootstrap
./lab up
./lab test
./lab rehearse
./lab down
```

- **bootstrap** downloads versioned public tools into the ignored project cache, checks CLI and Argo CD manifest SHA-256 values and installs the pinned Python dependencies into a virtual environment.
- **up** starts a dedicated Colima Docker VM with no host directory mounts. The first run needs internet for the VM and public images. The kind node digest is in images.txt and the other cached images are pinned in images.lock. This step can take several minutes.
- **test** runs pytest and local Helm rendering without the VM. Use this for quick feedback on a change.
- **rehearse** copies the lab sources to a temporary Git repository, makes a fresh local clone, and runs the complete verification there using the same installed tool and image cache. The source repository, personal documents and Git index remain untouched. The run creates a fresh cluster, checks both release versions, verifies recovery, deletes the application and cluster and compares results with [reviewed evidence](evidence/verified.json). Run one lab environment at a time.
- **down** deletes the dedicated VM and its image store. The tools remain cached. Run this even if a test fails.

The wrapper clears inherited cloud, Docker and Kubernetes settings. Its temporary HOME contains runtime keys and kubeconfig. Keep it private. Only the dedicated Unix socket and kind loopback context are used. The Kubernetes services have no ingress or external IP. Do not reuse these fixtures on a shared cluster. The VM can access package registries during setup. This is a local lab without an enforced network air gap.

## Development and failure recovery

Run `./lab verify` for a direct run in this tree. Use `./lab rehearse --record` only to refresh the sanitized evidence after changing a test. Review the diff and rerun without the flag. The report contains selected test outcomes only. Never copy raw logs, cluster files, Git configuration or environment dumps into the site.

If a manual deployment stops partway, use `./lab clean` to discard just the dedicated kind cluster and service state, then retry. If the VM was removed, run `./lab up` again. The working directory pointer lives in .tools/infra/workdir. After a reboot, if macOS has already purged that temporary folder, remove only the obsolete pointer before starting a new lab. Repeated image import failures can indicate low VM disk space. A fresh `./lab down` and `./lab up` rebuilds that cache.

The shared runtime streams only linux/arm64 image manifests into kind to avoid missing layers for other architectures. The service ignores query parameters added by the Kubernetes API proxy. Regression tests cover that behavior on every endpoint.
