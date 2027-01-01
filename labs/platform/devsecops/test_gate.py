import json
import pytest
from devsecops import pipeline


def test_empty_report_is_not_a_pass(monkeypatch):
    report = {"Results": [{"MisconfSummary": {"Successes": 0, "Failures": 0}}]}
    monkeypatch.setattr(pipeline, "run", lambda *args: json.dumps(report))
    with pytest.raises(RuntimeError, match="No Dockerfile checks"):
        pipeline.gate("fixture")


def test_detect_negative_control_bypass(monkeypatch):
    monkeypatch.setattr(pipeline, "gate", lambda context: 27)
    with pytest.raises(RuntimeError, match="Root fixture passed"):
        pipeline.build("devsecops", "unused")


def test_configuration_failure_blocks_before_build(monkeypatch):
    calls = []

    def deny(*args):
        calls.append(args[0])
        return json.dumps({"Results": [{"MisconfSummary": {"Successes": 26, "Failures": 1},
                                        "Misconfigurations": [{"ID": "DS-0002"}]}]})

    monkeypatch.setattr(pipeline, "run", deny)
    with pytest.raises(PermissionError):
        pipeline.build("devsecops", "unused")
    assert calls == ["trivy", "trivy"]
