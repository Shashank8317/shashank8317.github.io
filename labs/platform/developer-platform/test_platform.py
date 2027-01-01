import subprocess
import pytest
import yaml
from main import spec
from runtime import run


@pytest.mark.parametrize("name", ["Camel", "-test", "abc-", "../bad", "a"*31, "", "3db"])
def test_reject_unsafe_name(name):
    with pytest.raises(ValueError):
        spec(name, 2)


@pytest.mark.parametrize("replicas", [0, -1, 9])
def test_quota(replicas):
    with pytest.raises(ValueError):
        spec("demo", replicas)


@pytest.mark.parametrize("override", ["replicas=9", "image=external/app", "release=bad", "extra=1"])
def test_schema(override):
    result = subprocess.run(["helm", "template", "demo", "gitops/chart", "--set", override],
                            text=True, capture_output=True)
    assert result.returncode and "schema" in result.stderr


@pytest.mark.parametrize("count", [1, 8])
def test_limits(count):
    rendered = run("helm", "template", "orders", "gitops/chart", "-f", "-",
                   data=yaml.safe_dump(spec("orders", count)))
    docs = {d["kind"]: d for d in yaml.safe_load_all(rendered)}
    deployment = docs["Deployment"]["spec"]
    assert deployment["replicas"] == count
    pod = deployment["template"]["spec"]
    assert pod["automountServiceAccountToken"] is False
    container, = pod["containers"]
    assert container["image"] == "lab-service:orders"
    assert container["imagePullPolicy"] == "Never"
    assert container["resources"]["requests"]["cpu"] == "250m"
    assert docs["Service"]["spec"]["selector"] == deployment["selector"]["matchLabels"]


def test_status_during_recreate(monkeypatch):
    import main
    monkeypatch.setattr(main, "get", lambda *args: {"status": {}})
    monkeypatch.setattr(main, "proxy", lambda *args: pytest.fail("No ready endpoints"))
    monkeypatch.setattr(main.monitor, "query", lambda *args: None)
    monkeypatch.setattr(main.monitor, "state", lambda: "inactive")
    result = main.status("orders")
    assert result["release"] is None and result["ready"] == 0
