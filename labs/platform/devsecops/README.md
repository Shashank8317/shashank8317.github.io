# End-to-End DevSecOps Pipeline

Run `./lab pipeline` from labs/platform after bootstrap and up. The same Python gate runs before the platform deploys a service.

1. Run the service, inventory, quota and chart tests. Strictly lint the Helm chart.
2. Replace the Dockerfile user with root in a temporary copy. Trivy must reject it with DS-0002. An unrelated error fails this control. The unsafe file is never built.
3. Scan the checked-in Dockerfile with embedded Trivy checks. The numeric non-root user fixes DS-0002. Any configuration failure blocks the build. The pipeline rejects an empty result.
4. Build from the cached Python Alpine image with build networking disabled. The context allows only the standard-library service. Scan the resulting local image and configuration for secrets. No image is pushed.
5. Start a read-only, capability-free container with no external networking. Inspect health and UID, call /version through container loopback, and remove the container in a cleanup block.

Use the report to check configuration successes, expected control ID, runtime UID and detected secrets. A clean scan is limited to the enabled secret and configuration rules. CVE scanning, signing, external registries and hosted workflows are outside this run. If the scan fails, fix the Dockerfile or source and rerun the entire pipeline.
