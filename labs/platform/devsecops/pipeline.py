import json
from pathlib import Path
import tempfile
from runtime import check, run, wait_for

FLAGS = ["--skip-version-check", "--disable-telemetry", "--skip-check-update",
         "--format", "json", "--quiet"]


def gate(context):
    result = json.loads(run("trivy", "config", *FLAGS, "--misconfig-scanners",
                            "dockerfile", context))
    report, = result["Results"]
    counts = report["MisconfSummary"]
    check(counts["Successes"] > 0, "No Dockerfile checks ran")
    if counts["Failures"]:
        raise PermissionError([item["ID"] for item in report["Misconfigurations"]])
    return counts["Successes"]


def build(context, tag):
    # The negative control must reach the same gate as the real build.
    with tempfile.TemporaryDirectory() as folder:
        source = (Path(context) / "Dockerfile").read_text()
        (Path(folder) / "Dockerfile").write_text(source.replace("USER 10001:10001", "USER root"))
        try:
            gate(folder)
        except PermissionError as failure:
            check(failure.args[0] == ["DS-0002"], "Unexpected negative control")
        else:
            raise RuntimeError("Root fixture passed the release gate")
    passed = gate(context)
    print(f"Root blocked by DS-0002. Corrected Dockerfile passed {passed} checks.")
    run("docker", "build", "--network=none", "--pull=false", "--quiet", "-t", tag, context)
    result = json.loads(run("trivy", "image", *FLAGS, "--scanners", "secret",
                            "--image-config-scanners", "secret", "--image-src", "docker",
                            "--skip-db-update", "--skip-java-db-update", "--offline-scan", tag))
    check(result["ArtifactType"] == "container_image" and result["Metadata"]["ImageID"],
          "Image scan produced no artifact")
    check(not any(r.get("Secrets") for r in result.get("Results", [])), "Image secret detected")
    container = run("docker", "run", "--pull=never", "--network=none", "--read-only",
                    "--cap-drop=ALL", "-d", tag)
    try:
        wait_for("container health", lambda: run("docker", "inspect", "--format",
                 "{{.State.Health.Status}}", container) == "healthy", timeout=35)
        uid = run("docker", "exec", container, "id", "-u")
        check(uid == "10001", "Unexpected UID")
        version = run("docker", "exec", container, "python", "-c",
                      "import urllib.request as u; print(u.urlopen('http://127.0.0.1:8080/version').read().decode())")
        check(version == "v1", "Smoke test failed")
    finally:
        run("docker", "rm", "-f", container)
    return {"blocked": "DS-0002", "checks": passed, "uid": int(uid),
            "secretFindings": 0, "release": version}
