"""Single-service lab CLI for Apple Silicon."""
import argparse
import json
import re
import subprocess
from pathlib import Path

import yaml

from automation import inventory
from devsecops import pipeline
from gitops import reconcile
from observability import monitor
from runtime import (CLUSTER, HOME, check, cleanup, create_cluster, get,
                     kubectl, local_only, preload, proxy, run)

STATE = HOME / "service.json"
TEMPLATE = Path("developer-platform/service.yaml")
RESULT = Path("evidence/verified.json")


def spec(name, replicas):
    if not re.fullmatch(r"[a-z](?:[a-z0-9-]{0,28}[a-z0-9])?", name):
        raise ValueError("Use a lowercase service name of up to 30 characters")
    if not 1 <= replicas <= 8:
        raise ValueError("Choose 1 to 8 replicas within the 2 CPU quota")
    values = yaml.safe_load(TEMPLATE.read_text())
    values.update(replicas=replicas, image=f"lab-service:{name}")
    return values


def tests():
    subprocess.run(["python", "-m", "pytest", "-q", "-p", "no:cacheprovider"], check=True)
    run("helm", "lint", "gitops/chart", "--strict")


def automation():
    plan, applied = inventory.demo(), inventory.demo(True)
    check(plan["stubbed_writes"] == 0 and applied["stubbed_writes"] == len(plan["changes"]),
          "Unexpected mock write count")
    return {"pages": plan["pages"], "objects": plan["objects"],
            "planned": len(plan["changes"]), "dryRunWrites": plan["stubbed_writes"],
            "mockWrites": applied["stubbed_writes"]}


def fresh():
    check(not STATE.exists() and CLUSTER not in run("kind", "get", "clusters").split(),
          "An environment already exists. Use ./lab remove or ./lab clean.")


def deploy(name, replicas):
    values = spec(name, replicas)
    fresh()
    tests()
    run("helm", "template", name, "gitops/chart", "-f", "-", data=yaml.safe_dump(values))
    report = {"automation": automation(), "devsecops": pipeline.build("devsecops", values["image"])}
    create_cluster()
    preload(values["image"])
    reconcile.install()
    first = reconcile.deploy(name, values)
    panels = monitor.install(name)
    STATE.write_text(json.dumps({"name": name, "replicas": replicas}))
    print(f"{name} deployed. Use ./lab status to inspect it.")
    return report, first, panels


def status(name):
    ready = get("workloads", "deployment/" + name)["status"].get("readyReplicas", 0)
    # Recreate intentionally has no Service endpoints while replacing pods.
    release = None
    if ready:
        try:
            release = proxy(name, 8080, "version")
        except subprocess.CalledProcessError:
            if get("workloads", "deployment/" + name)["status"].get("readyReplicas", 0):
                raise
            ready = 0
    result = {"service": name, "release": release, "ready": ready,
              "errorRatio": monitor.query("lab:error_ratio", "lab-prom"),
              "alert": monitor.state()}
    print(json.dumps(result, indent=2))
    return result


def clean():
    cleanup()
    STATE.unlink(missing_ok=True)


def remove(name):
    reconcile.remove(name)
    clean()


def verify(record):
    fresh()
    name, count = "checkout", 3
    try:
        report, revision, panels = deploy(name, count)
        report["gitops"] = reconcile.exercise(name, spec(name, count), revision)
        report["observability"] = monitor.incident(name)
        live = status(name)
        check(live["ready"] == count and live["release"] == "v1" and
              live["errorRatio"] == 0 and live["alert"] == "inactive", "Unhealthy recovery")
        remove(name)
        report["developer-platform"] = dict(service=name, replicas=live["ready"],
                                            panels=panels, pruned=True, clusterRemoved=True)
    finally:
        if STATE.exists() or CLUSTER in run("kind", "get", "clusters").split():
            clean()
    content = json.dumps(report, indent=2) + "\n"
    print(content)
    if record:
        RESULT.parent.mkdir(exist_ok=True)
        temp = RESULT.with_suffix(".tmp")
        temp.write_text(content)
        temp.replace(RESULT)
    elif RESULT.exists():
        check(RESULT.read_text() == content, "Evidence changed. Review before refreshing.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="cmd", required=True)
    provision = sub.add_parser("deploy", help="Build a named service and create a disposable cluster")
    provision.add_argument("name")
    provision.add_argument("--replicas", type=int, default=3)
    sub.add_parser("verify", help="Exercise all five projects and tear down").add_argument(
        "--record", action="store_true")
    for cmd in ["status", "incident", "remove", "clean", "pipeline", "dashboard"]:
        sub.add_parser(cmd)
    args = parser.parse_args()
    if args.cmd == "verify":
        verify(args.record)
    elif args.cmd == "pipeline":
        tests()
        print(pipeline.build("devsecops", "lab-service:local"))
    elif args.cmd == "clean":
        clean()
    elif args.cmd == "deploy":
        deploy(args.name, args.replicas)
    else:
        check(STATE.exists(), "No active service. Run ./lab deploy first.")
        local_only()
        name = json.loads(STATE.read_text())["name"]
        if args.cmd == "status":
            status(name)
        if args.cmd == "incident":
            print(monitor.incident(name))
        if args.cmd == "remove":
            remove(name)
        if args.cmd == "dashboard":
            subprocess.run(["kubectl", "--context", "kind-" + CLUSTER, "-n", "monitoring",
                            "port-forward", "--address", "127.0.0.1", "svc/metrics",
                            "3000:3000", "9090:9090"], check=True)


if __name__ == "__main__":
    main()
