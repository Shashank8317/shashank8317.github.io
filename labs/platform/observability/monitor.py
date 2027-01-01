import json
import time
from pathlib import Path
from urllib.parse import quote

from runtime import apply, check, kubectl, preload, proxy, wait_for

ROOT = Path("observability")
ALERT = "WindowErrorRateHigh"


def install(service):
    print("Loading Prometheus, alert rules and Grafana")
    kubectl("create", "namespace", "monitoring")
    preload(*Path("images.txt").read_text().splitlines()[4:])
    files = ["dashboard.json", "rules.yml", "prometheus.yml", "datasource.yaml", "provider.yaml"]
    config = {file: (ROOT / file).read_text().replace("SERVICE", service) for file in files}
    apply("monitoring", json.dumps({"apiVersion": "v1", "kind": "ConfigMap",
          "metadata": {"name": "monitoring"}, "data": config}))
    apply("monitoring", (ROOT / "stack.yaml").read_text())
    kubectl("-n", "monitoring", "wait", "--for=condition=Ready", "pod/metrics", "--timeout=80s")
    wait_for("first scrape", lambda: query('up{job="synthetic"}') == 1 and
             query("lab:error_ratio") == 0)
    dashboard = grafana("dashboards/uid/lab-window")["dashboard"]
    panels = dashboard["panels"]
    check(len(panels) == 2, "Missing Grafana panels")
    for panel, expected in zip(panels, [1, 0]):
        uid = panel["datasource"]["uid"]
        expr = panel["targets"][0]["expr"]
        check(query(expr, uid) == expected, "Grafana returned unexpected data")
    print("Dashboard and both panel queries verified via Grafana")
    return len(panels)


def grafana(path):
    return json.loads(proxy("metrics", 3000, "api/" + path, "monitoring"))


def prometheus(path):
    return json.loads(proxy("metrics", 9090, "api/v1/" + path, "monitoring"))["data"]


def query(expression, uid=None):
    path = "query?query=" + quote(expression, safe="")
    if uid:
        data = grafana(f"datasources/proxy/uid/{uid}/api/v1/" + path)["data"]
    else:
        data = prometheus(path)
    samples = data["result"]
    if not samples:
        return None
    sample, = samples
    return float(sample["value"][1])


def state():
    rules = [rule for group in prometheus("rules")["groups"]
             for rule in group["rules"] if rule["name"] == ALERT]
    rule, = rules
    check(rule["health"] == "ok", "Prometheus rule evaluation failed")
    return rule["state"]


def inject(name, count):
    check(0 <= count <= 1000, "Outside synthetic window")
    pods = kubectl("-n", "workloads", "get", "pods", "-l", "service=" + name,
                   "--field-selector=status.phase=Running", "-o", "name").split()
    check(pods, "No target pods")
    for pod in pods:
        kubectl("-n", "workloads", "exec", pod, "--", "python", "-c",
                "import os,sys; open('/tmp/next','w').write(sys.argv[1]); "
                "os.replace('/tmp/next','/tmp/lab-failures')", str(count))


def incident(name):
    observations = []
    try:
        for errors, expected in [(10, "inactive"), (11, "firing")]:
            inject(name, errors)
            wait_for("sample update", lambda: query("lab:error_ratio") == errors / 1000, 35)
            if errors == 10:
                time.sleep(6)  # longer than the hold interval
            wait_for("alert " + expected, lambda: state() == expected, 30)
            observed = state()
            check(observed == expected, "Unstable alert state")
            observations.append([errors, observed])
            print(errors, "of 1000", observed)
        firing, = [a for a in prometheus("alerts")["alerts"] if a["labels"]["alertname"] == ALERT]
        check(firing["state"] == "firing" and float(firing["value"]) == 0.011,
              "Expected firing alert sample")
        check(query("lab:error_ratio", "lab-prom") == 0.011, "Dashboard did not see incident")
    finally:
        inject(name, 0)
    wait_for("recovery", lambda: query("lab:error_ratio") == 0 and state() == "inactive", 35)
    check(proxy(name, 8080, "sample") == "ok", "Service failed recovery")
    observations.append([0, state()])
    print("Synthetic window cleared. Rule inactive.")
    return {"alert": ALERT, "window": 1000, "observations": observations}
