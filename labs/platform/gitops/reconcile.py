"""Run Argo CD Core against an ephemeral in-cluster Git repository."""
import json
from pathlib import Path
import subprocess
import yaml

from runtime import TOOLS, apply, check, get, kubectl, preload, proxy, wait_for

APP = "application.argoproj.io"
REPO = "/tmp/repos/service"


def git(*args):
    return kubectl("-n", "argocd", "exec", "repository", "--", "git", "-C", REPO,
                   "-c", "user.name=Fixture", "-c", "user.email=lab@example.invalid", *args)


def commit(values, message):
    kubectl("-n", "argocd", "exec", "-i", "repository", "--", "sh", "-ec",
            f"cat > {REPO}/chart/values.yaml", data=yaml.safe_dump(values))
    git("add", "chart")
    git("commit", "-m", message)


def install():
    print("Loading Argo CD Core and local Git")
    images = Path("images.txt").read_text().splitlines()
    preload(*images[2:4])
    kubectl("create", "namespace", "argocd")
    manifest = (TOOLS / "argo.yaml").read_text()
    manifest = manifest.replace("imagePullPolicy: Always", "imagePullPolicy: Never")
    manifest = manifest.replace("public.ecr.aws/docker/library/redis:", "redis:")
    manifest = manifest.replace("  name: argocd-cm\n---", """  name: argocd-cm
data:
  timeout.reconciliation: 10s
  timeout.reconciliation.jitter: 0s
---""")
    apply("argocd", manifest)
    # New CRDs can briefly return status.conditions=null, which breaks kubectl wait.
    for crd in ["appprojects.argoproj.io", "applications.argoproj.io"]:
        def established():
            obj = json.loads(kubectl("get", "crd", crd, "-o", "json"))
            conditions = (obj.get("status") or {}).get("conditions") or []
            return any(c["type"] == "Established" and c["status"] == "True" for c in conditions)
        wait_for(crd, established, 60)
    apply("argocd", Path("gitops/repository.yaml").read_text())
    kubectl("-n", "argocd", "wait", "--for=condition=Ready", "pod/repository", "--timeout=75s")
    kubectl("-n", "argocd", "rollout", "status", "statefulset/argocd-application-controller",
            "--timeout=85s")
    kubectl("-n", "argocd", "rollout", "status", "deployment/argocd-repo-server", "--timeout=85s")
    kubectl("api-resources", "--cached=false", "--api-group=argoproj.io")
    apply("argocd", Path("gitops/project.yaml").read_text())
    # Allow-list just the chart files from the template.
    for path in Path("gitops/chart").rglob("*"):
        if path.is_file() and path.suffix in {".yaml", ".json"}:
            target = str(path.relative_to("gitops"))
            kubectl("-n", "argocd", "exec", "-i", "repository", "--", "sh", "-ec",
                    'cd "$1"; mkdir -p "$(dirname "$2")"; cat > "$2"',
                    "copy", REPO, target, data=path.read_text())


def synced(name, release, replicas):
    revision = git("rev-parse", "HEAD")
    resource = APP + "/" + name
    kubectl("-n", "argocd", "annotate", resource,
            "argocd.argoproj.io/refresh=hard", "--overwrite")
    last_error = None

    def ready():
        nonlocal last_error
        status = get("argocd", resource).get("status", {})
        error = status.get("conditions", [])
        if error and error != last_error:
            print(str(error)[:500])
            last_error = error
        sync = status.get("sync", {})
        if (sync.get("revision") != revision or sync.get("status") != "Synced"
                or status.get("health", {}).get("status") != "Healthy"):
            return False
        deployment = get("workloads", "deployment/" + name)
        live = deployment.get("status", {})
        if (deployment["spec"]["replicas"] != replicas or live.get("readyReplicas") != replicas
                or live.get("updatedReplicas") != replicas or live.get("replicas") != replicas
                or live.get("observedGeneration") != deployment["metadata"]["generation"]):
            return False
        try:
            return proxy(name, 8080, "version") == release
        except subprocess.CalledProcessError:
            return False
    wait_for(f"{name} reconciliation to {release}", ready)
    print(f"{name} synced and healthy at {release} with {replicas} replicas")
    return revision


def deploy(name, values):
    commit(values, "Declare first release")
    spec = yaml.safe_load(Path("gitops/application.yaml").read_text())
    spec["metadata"]["name"] = name
    apply("argocd", json.dumps(spec))
    return synced(name, "v1", values["replicas"])


def exercise(name, values, first):
    count = values["replicas"]
    target = "deployment/" + name
    drift = 2 if count == 1 else 1
    changed = json.loads(kubectl("-n", "workloads", "patch", target, "--type=merge",
                         "-p", json.dumps({"spec": {"replicas": drift}}), "-o", "json"))
    check(changed["spec"]["replicas"] == drift, "Did not produce drift")
    print(f"Drift injected. Waiting for automatic correction from {drift} to {count}")
    wait_for("self-heal", lambda: get("workloads", target)["spec"]["replicas"] == count)
    check(synced(name, "v1", count) == first, "Git changed during self-heal")
    commit(dict(values, release="v2"), "Switch release configuration to v2")
    second = synced(name, "v2", count)
    git("revert", "--no-edit", "HEAD")
    third = synced(name, "v1", count)
    check(len({first, second, third}) == 3, "Expected three commits")
    check(git("diff", "--name-only", first, third) == "", "Rollback differs from baseline")
    return {"desired": count, "drift": drift, "restored": count, "commits": 3,
            "versions": ["v1", "v2", "v1"]}


def remove(name):
    kubectl("-n", "argocd", "delete", APP, name, "--timeout=80s")
    for resource in ["service", "deployment"]:
        check(not kubectl("-n", "workloads", "get", resource, name, "--ignore-not-found",
                          "-o", "name"), "Argo CD did not prune " + resource)
