import pytest
from service import response


@pytest.mark.parametrize("errors", [0, 10, 11, 1000])
def test_window(errors):
    assert response("/healthz", errors, "v1") == (200, "ready")
    assert response("/sample", errors, "v1")[0] == (503 if errors else 200)
    assert response("/metrics", errors, "v1")[1].endswith(f"lab_window_errors {errors}")


def test_release():
    assert response("/version", 0, "v2") == (200, "v2")
    assert response("/missing", 0, "v1")[0] == 404


@pytest.mark.parametrize("route", ["/sample", "/version", "/metrics", "/healthz"])
def test_proxy_timeout_param(route):
    assert response(route + "?timeout=1m30s", 0, "v2") == response(route, 0, "v2")
