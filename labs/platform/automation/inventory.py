"""Inventory synthetic S3 objects and plan idempotent retention tags."""
import argparse
import json
import time

from botocore import UNSIGNED
from botocore.config import Config
from botocore.exceptions import ClientError
from botocore.session import Session
from botocore.stub import Stubber

BUCKET = "local-fixture"
PREFIX = "reports/"
LIST = dict(Bucket=BUCKET, Prefix=PREFIX, MaxKeys=50)
TAG = {"Key": "retention", "Value": "short"}


def client():
    # Never use a default credential chain, even if the caller has a profile.
    return Session().create_client(
        "s3", region_name="us-east-1", endpoint_url="http://127.0.0.1:1",
        config=Config(signature_version=UNSIGNED, retries={"max_attempts": 0},
                      proxies={}),
    )


def read(call, pause, **kwargs):
    for attempt in range(3):
        try:
            return call(**kwargs)
        except ClientError as error:
            if attempt == 2 or error.response["Error"]["Code"] not in {
                "SlowDown", "Throttling", "ServiceUnavailable"
            }:
                raise
            pause(0.1 * 2**attempt)


def inventory(s3, pause=time.sleep):
    params = LIST.copy()
    seen, items = set(), {}
    while True:
        page = read(s3.list_objects_v2, pause, **params)
        for item in page.get("Contents", []):
            key = item["Key"]
            if key in items or not key.startswith(PREFIX):
                raise ValueError("Unexpected object key")
            items[key] = item["Size"]
        if not page.get("IsTruncated"):
            break
        token = page.get("NextContinuationToken")
        if not token or token in seen:
            raise ValueError("Cannot advance inventory")
        seen.add(token)
        params["ContinuationToken"] = token

    changes = []
    for key in sorted(items):
        tags = read(s3.get_object_tagging, pause, Bucket=BUCKET, Key=key)["TagSet"]
        updated = [t for t in tags if t["Key"] != TAG["Key"]] + [TAG]
        if len(updated) > 10:
            raise ValueError("Tag limit exceeded")
        if TAG not in tags:
            changes.append(dict(Bucket=BUCKET, Key=key, Tagging={"TagSet": updated}))
    return {"pages": len(seen) + 1, "objects": len(items), "bytes": sum(items.values()),
            "changes": changes}


def demo(write=False, pause=time.sleep):
    s3 = client()
    first, last = "reports/a.csv", "reports/b.csv"
    keep = {"Key": "owner", "Value": "lab"}
    with Stubber(s3) as stub:
        stub.add_client_error("list_objects_v2", "SlowDown", expected_params=LIST)
        stub.add_response("list_objects_v2", {
            "Contents": [{"Key": first, "Size": 25}], "IsTruncated": True,
            "NextContinuationToken": "page2"}, LIST)
        stub.add_response("list_objects_v2", {
            "Contents": [{"Key": last, "Size": 75}], "IsTruncated": False},
            dict(LIST, ContinuationToken="page2"))
        for key, tags in [(first, [keep]), (last, [TAG])]:
            stub.add_response("get_object_tagging", {"TagSet": tags},
                              dict(Bucket=BUCKET, Key=key))
        if write:
            stub.add_response("put_object_tagging", {}, dict(
                Bucket=BUCKET, Key=first, Tagging={"TagSet": [keep, TAG]}))
        report = inventory(s3, pause)
        writes = 0
        if write:
            for change in report["changes"]:
                s3.put_object_tagging(**change)
                writes += 1
        stub.assert_no_pending_responses()
        return dict(report, stubbed_writes=writes, mode="mock-write" if write else "dry-run")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mock-write", action="store_true")
    print(json.dumps(demo(parser.parse_args().mock_write), indent=2))
