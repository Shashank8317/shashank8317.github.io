"""Shared subprocess helpers. All lab state lives in the disposable HOME."""
import json
import os
from pathlib import Path
import subprocess
import time

HOME = Path.home()
TOOLS = Path(os.environ["INFRA"])
CLUSTER = "portfolio"
NODE = CLUSTER + "-control-plane"


def check(condition, message):
    if not condition:
        raise RuntimeError(message)


def run(*args, data=None, timeout=180):
    result = subprocess.run(args, input=data, text=True, stdout=subprocess.PIPE,
                            timeout=timeout, check=True)
    return result.stdout.strip()


def wait_for(description, probe, timeout=150):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if probe():
            return
        time.sleep(2)
    raise TimeoutError(description)


def kubectl(*args, **kwargs):
    return run("kubectl", "--context", "kind-" + CLUSTER, "--request-timeout=90s",
               *args, **kwargs)


def get(namespace, resource):
    return json.loads(kubectl("-n", namespace, "get", resource, "-o", "json"))


def apply(namespace, manifest):
    return kubectl("-n", namespace, "apply", "--server-side", "-f", "-", data=manifest)


def preload(*images):
    # Docker stores manifest indexes for platforms absent from the local cache.
    # Stream just the arm64 manifests into kind's own containerd namespace.
    with subprocess.Popen(["docker", "image", "save", "--platform=linux/arm64", *images],
                          stdout=subprocess.PIPE) as export:
        subprocess.run(["docker", "exec", "-i", NODE, "ctr", "-n", "k8s.io", "images",
                        "import", "--platform=linux/arm64", "-"], stdin=export.stdout,
                       check=True, timeout=240, stdout=subprocess.DEVNULL)
        check(export.wait(timeout=30) == 0, "Could not export images")


def create_cluster():
    check(CLUSTER not in run("kind", "get", "clusters").split(), "Run ./lab clean first")
    image = Path("images.txt").read_text().splitlines()[0]
    run("docker", "image", "inspect", "--format", "{{.Id}}", image)
    run("kind", "create", "cluster", "--name", CLUSTER, "--image", image,
        "--kubeconfig", os.environ["KUBECONFIG"], "--wait", "120s", timeout=300)
    local_only()
    kubectl("create", "namespace", "workloads")
    apply("workloads", """apiVersion: v1
kind: ResourceQuota
metadata:
  name: lab-budget
spec:
  hard:
    requests.cpu: "2"
""")


def local_only():
    # Always discard stale context data and obtain the CA from this VM's node.
    check(CLUSTER in run("kind", "get", "clusters").split(), "Run ./lab create first")
    config = run("kind", "get", "kubeconfig", "--name", CLUSTER)
    import yaml
    parsed = yaml.safe_load(config)
    cluster, = parsed["clusters"]
    check(cluster["name"] == "kind-" + CLUSTER and
          cluster["cluster"]["server"].startswith("https://127.0.0.1:"),
          "Refusing non-local cluster")
    Path(os.environ["KUBECONFIG"]).write_text(config)


def cleanup():
    run("kind", "delete", "cluster", "--name", CLUSTER)
    check(CLUSTER not in run("kind", "get", "clusters").split(), "Cluster still exists")


def proxy(service, port, path, namespace="workloads"):
    return kubectl("get", "--raw",
        f"/api/v1/namespaces/{namespace}/services/http:{service}:{port}/proxy/{path}")
