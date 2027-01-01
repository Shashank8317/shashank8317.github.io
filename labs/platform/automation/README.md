# Python Cloud Automation Toolkit

From labs/platform, after bootstrap, run the commands below. Docker is optional here.

```sh
./lab inventory
./lab inventory --mock-write
./lab test
```

The default command lists two synthetic S3 objects across two pages. It honors opaque continuation tokens and uses at most three attempts per read. The first response requests a slowdown. A bounded backoff waits 100 ms and, on a second throttle, 200 ms. Access denial fails immediately. Invalid cursors, duplicate keys, out-of-prefix objects and too many tags abort planning.

The planner sorts keys, keeps the owner tag, skips an already compliant object and proposes one retention change. Dry runs queue no writes. The optional mode queues an exact expected tag request in botocore Stubber. Every run starts from the same fixtures. No change persists.

The client uses unsigned requests, a loopback-only endpoint and no SDK retries. Tests block socket connections and DNS and assert all expected responses were consumed. There is no live account mode. The fixtures test request shape and error handling, without covering real S3 consistency, IAM or latency.
