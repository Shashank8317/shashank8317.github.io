# Internal Developer Platform

This single-service CLI packages a Python template, an image build, the GitOps release and monitoring into one workflow. From labs/platform, after bootstrap and up, try a service with two replicas.

```sh
./lab deploy orders --replicas 2
./lab status
./lab incident
./lab status
./lab remove
./lab down
```

Use `./lab dashboard` in another terminal while the cluster is active. See the [incident walkthrough](../observability/README.md). Use `./lab clean` to recover from an interrupted deployment. A second deployment refuses to replace an existing environment.

The CLI renders [service.yaml](service.yaml) with the requested replica count and a local image tag derived from the name. Use 1–30 lowercase letters, digits or hyphens. Start with a letter and end with a letter or digit. Each replica requests 250 millicores. The workloads namespace allows two CPU cores, so the CLI and Helm schema accept one to eight replicas. This checks the quota arithmetic and rendered settings. Scheduling also depends on node capacity.

The pipeline runs the mock inventory and build checks before cluster creation. The code then loads only cached images, reconciles the service, provisions two dashboard panels, and checks their actual query responses through Grafana. The service command deploys a named instance of a fixed template. It does not accept arbitrary images or repositories.

For a repeatable end-to-end check, run `./lab rehearse` after starting the VM. It creates a temporary clean Git clone with a shared dependency cache and checks the three-replica checkout service. In addition to normal deployment it introduces drift, commits and reverts a release, verifies the incident boundary, confirms pruning, removes the cluster and compares the resulting evidence. It leaves the VM available for more runs until `./lab down`.
