# Kubernetes GitOps Platform

Run `./lab verify` from labs/platform after bootstrap and up. For a persistent inspection session use the [developer workflow](../developer-platform/README.md).

The CLI loads the local service, Redis and Argo CD Core into a one-node kind cluster. A separate pod uses the Git binary in the Argo image to serve a read-only Git protocol endpoint inside the cluster. The CLI writes commits inside that pod. There is no remote push. The lab AppProject restricts the source to this repository and the destination to Deployments and Services in the workloads namespace.

Argo CD renders the Helm chart at main. The verifier matches Git HEAD, Synced, Healthy, observed generation, updated and ready replicas, and the HTTP /version response. It patches three replicas to one and waits for native self-healing without writing to Git. It commits a v2 release **configuration** on the same image, checks the running response, then uses Git revert. The third commit must restore the exact initial tree and serve v1 again.

The application finalizer triggers cascading deletion. The verifier checks for an absent Service and Deployment before deleting kind. The repository and history are deliberately ephemeral. The Recreate strategy avoids temporary quota overruns at the cost of downtime during version changes. This unauthenticated Git server is only suitable for the isolated test cluster.
