# Kubernetes Observability Stack

Prometheus and Grafana share a pod in the monitoring namespace. Grafana uses a provisioned loopback data source. Prometheus scrapes the service every two seconds and evaluates a recording rule for errors divided by the synthetic window size. The dashboard shows scrape availability and the error ratio. Data lives on temporary volumes. Grafana grants anonymous Viewer access within the isolated lab. Keep forwarding on localhost.

## Runbook for WindowErrorRateHigh

1. After bootstrap and up, run `./lab deploy orders` from labs/platform. Confirm `./lab status` reports healthy replicas, zero errors and an inactive rule.
2. Run `./lab dashboard` and leave that terminal open. View [Synthetic service health](http://127.0.0.1:3000/d/lab-window/synthetic-service-health) and [Prometheus alerts](http://127.0.0.1:9090/alerts) in a browser.
3. From a second terminal in labs/platform, run `./lab incident`. It atomically writes a synthetic count to each replica. A 1,000-request gauge is a controlled fixture. It does not generate 1,000 real requests.
4. Compare the failure ratio with scrape availability. At 10 errors the ratio equals 1% and stays inactive beyond the four-second hold. At 11 errors the rule must enter firing. The test reads the alert value from Prometheus and independently queries the same ratio through Grafana. If availability falls, check the LabTargetMissing rule before interpreting the ratio. A missing target is not a healthy zero.
5. The command resets the fixture even on a failed assertion. Verify the ratio returns to zero and the rule becomes inactive. Check `./lab status`. If interrupted, rerun the incident and let it finish, or discard the lab with `./lab clean`.
6. Stop the forward with Ctrl-C and run `./lab remove`, followed by `./lab down`. No alert messages or notifications leave the cluster.

The [sanitized record](../evidence/verified.json) keeps the count and observed rule state for each step. The first alert covers only the mock workload window. No production traffic, latency or availability figures are implied.
