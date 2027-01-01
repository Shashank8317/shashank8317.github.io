import socket
import pytest
from botocore.exceptions import ClientError
from inventory import LIST, BUCKET, Stubber, client, demo, inventory


@pytest.fixture(autouse=True)
def disconnected(monkeypatch):
    def blocked(*args):
        pytest.fail("unexpected network access")
    monkeypatch.setattr(socket.socket, "connect", blocked)
    monkeypatch.setattr(socket, "getaddrinfo", blocked)


@pytest.mark.parametrize("write", [False, True])
def test_two_pages_and_preserved_tags(write):
    waits = []
    result = demo(write, waits.append)
    assert waits == [0.1]
    assert result["pages"] == result["objects"] == 2
    assert result["bytes"] == 100
    assert result["stubbed_writes"] == int(write)
    assert [c["Key"] for c in result["changes"]] == ["reports/a.csv"]
    assert result["changes"][0]["Tagging"]["TagSet"][0]["Key"] == "owner"


@pytest.mark.parametrize("code,count", [("AccessDenied", 1), ("SlowDown", 3)])
def test_fail_closed(code, count):
    s3, delays = client(), []
    with Stubber(s3) as stub:
        for _ in range(count):
            stub.add_client_error("list_objects_v2", code, expected_params=LIST)
        with pytest.raises(ClientError, match=code):
            inventory(s3, delays.append)
        stub.assert_no_pending_responses()
        assert delays == [0.1, 0.2][:count-1]


def test_empty():
    s3 = client()
    with Stubber(s3) as stub:
        stub.add_response("list_objects_v2", {}, LIST)
        assert inventory(s3)["changes"] == []


@pytest.mark.parametrize("token", ["", "repeat"])
def test_broken_cursor(token):
    s3 = client()
    with Stubber(s3) as stub:
        page = {"IsTruncated": True, "NextContinuationToken": token}
        stub.add_response("list_objects_v2", page, LIST)
        if token:
            stub.add_response("list_objects_v2", page, dict(LIST, ContinuationToken=token))
        with pytest.raises(ValueError, match="advance"):
            inventory(s3)


def test_tag_limit():
    s3 = client()
    with Stubber(s3) as stub:
        key = "reports/a"
        stub.add_response("list_objects_v2", {"Contents": [{"Key": key, "Size": 1}]}, LIST)
        stub.add_response("get_object_tagging", {
            "TagSet": [dict(Key=str(i), Value="x") for i in range(10)]},
            dict(Bucket=BUCKET, Key=key))
        with pytest.raises(ValueError, match="Tag limit"):
            inventory(s3)


@pytest.mark.parametrize("keys", [["elsewhere/a"], ["reports/b", "reports/b"]])
def test_unexpected_keys(keys):
    s3 = client()
    with Stubber(s3) as stub:
        stub.add_response("list_objects_v2", {
            "Contents": [{"Key": key, "Size": 1} for key in keys]}, LIST)
        with pytest.raises(ValueError, match="Unexpected object"):
            inventory(s3)
