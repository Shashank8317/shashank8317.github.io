export const notes = [
  {
    project: "terraform-aws",
    slug: "testing-egress",
    category: "Terraform",
    title: "The extra port that passed a security scan",
    intro:
      "The rule looked reasonable. The application needed HTTPS, and the outbound rule started at port 443. The problem was where it ended.",
    sections: [
      {
        title: "One small change",
        text: "In a disposable copy of the Terraform lab, the upper bound on the S3 egress rule changed from 443 to 444. The destination still referenced the S3 prefix list. The rule now allowed two ports, while the design called for one.",
        code: 'ip_protocol = "tcp"\nfrom_port   = 443\nto_port     = 444  # deliberately widened',
      },
      {
        title: "Two different questions",
        text: "Trivy reported issues with the public database, public cluster endpoint and broad IAM permissions in the same copy. It raised no finding for the wider port range. The scanner had no project-specific requirement for that exact range.",
      },
      {
        title: "Test the full rule",
        text: "A mock Terraform plan exposes the protocol and both bounds. Comparing the entire tuple caught the extra port. The test also checks the gateway, route table and destination prefix list. A correct port alone says nothing about where traffic is headed.",
        code: 'module.vpc.artifact_route.ports == ["tcp", 443, 443]',
      },
      {
        title: "Keep the failing example",
        text: "The lab repeats this change in a fresh copy during each run. A passing result requires the named assertion to fail. That distinction matters because a syntax error would also stop Terraform, without testing the network rule.",
      },
    ],
  },
  {
    project: "terraform-aws",
    slug: "mock-plans",
    category: "Testing",
    title: "How to test subnet placement without an AWS account",
    intro:
      "A valid subnet ID can still point to the wrong tier. A mock plan can catch that mistake before a cloud account enters the picture.",
    sections: [
      {
        title: "Give each subnet a distinct identity",
        text: "The lab allocates two application subnets and two database subnets. If a mock returns the same ID for all four, a test can pass even when the application points to the database tier. The fixture assigns a different synthetic value to each subnet during planning.",
        code: 'override_resource {\n  target          = module.vpc.aws_subnet.app[0]\n  override_during = plan\n  values          = { id = "subnet-00000000000000001" }\n}',
      },
      {
        title: "Follow the ID to its consumer",
        text: "The test checks the subnet used by the EC2 instance, both IDs in the database subnet group and the two IDs in the cluster configuration. Checking only the VPC output would miss a wiring mistake in the root module.",
      },
      {
        title: "Change the input too",
        text: "A second valid network starts at 10.99.0.0/16 instead of 10.42.0.0/16. The expected subnets move with it. Separate cases reject a misaligned network, an oversized octet and the wrong prefix length.",
      },
      {
        title: "Know the boundary",
        text: "These assertions check the proposed configuration. They cannot demonstrate that a real process can open a database connection. That would need a separate runtime test.",
      },
    ],
  },
  {
    project: "devsecops",
    slug: "root-container",
    category: "DevSecOps",
    title: "A healthy container can still run as root",
    intro: "If a service returns an OK response, what does that tell you about the user running the process? In this lab I tested those two properties separately.",
    sections: [
      {
        title: "Give the gate a known failure",
        text: "I changed the user in a temporary Dockerfile to root and ran the same configuration checks used for the corrected file. I wanted the check about the runtime user to fail. A missing file or a scanner crash would also stop the pipeline, so the reason for the rejection matters.",
      },
      {
        title: "Check the running process",
        text: "Once the corrected file passed, I built the image and checked its runtime user. I also ran the service with a read-only filesystem and external networking disabled. The health check then answered a different question. Could the application still do its job with those restrictions?",
      },
      {
        title: "Read the scan scope",
        text: "The image scan checked for secrets. A clean result tells me about that scan and that image. The lab did not assess known vulnerabilities in installed packages. I would track that separately when reviewing a release.",
      },
    ],
  },
  {
    project: "gitops",
    slug: "gitops-rollback",
    category: "GitOps",
    title: "When Argo CD should undo a change and when Git should",
    intro: "Imagine a deployment with the wrong replica count and a service returning the wrong version. Before changing either one, I check which state Git currently declares.",
    sections: [
      {
        title: "A change outside Git",
        text: "In my kind cluster, Git declared three replicas. I scaled the Deployment manually and left the commit unchanged. Argo CD reconciled the difference and restored the declared count. A second manual edit would have created the same drift.",
      },
      {
        title: "A change inside Git",
        text: "For the release test I changed a setting in a second commit while keeping the same image. The controller now had a reason to preserve the new behavior. To undo it, I reverted that commit and let Argo CD apply the resulting configuration.",
      },
      {
        title: "Check the response too",
        text: "I compared the reverted tree with the original, checked the workload and read the HTTP version again. These checks cover three places a rollback can go wrong. Git may contain the wrong setting, a rollout may stall, or a healthy service may still return the wrong release.",
      },
    ],
  },
  {
    project: "observability",
    slug: "alert-boundary",
    category: "Monitoring",
    title: "Why the eleventh failure triggered an alert",
    intro: "With a window of 1,000 requests, ten failures give an error rate of exactly 1%. Whether that fires an alert depends on a single comparison operator.",
    sections: [
      {
        title: "Start at equality",
        text: "My rule uses a strict greater-than comparison. Ten failures should leave it inactive. Eleven failures raise the ratio to 1.1%. Testing only a large spike would miss an accidental change from greater than to greater than or equal.",
      },
      {
        title: "Give the rule time",
        text: "Prometheus evaluated the rule every two seconds and required four seconds above the threshold. The first observation above 1% starts the wait. Checking only at that instant could make a healthy rule look broken.",
        code: "10 / 1,000 = 1.0%   inactive\n11 / 1,000 = 1.1%   pending, then firing if sustained",
      },
      {
        title: "Test the way back",
        text: "I checked the sample through Prometheus and Grafana, cleared the simulated fault on every replica and verified recovery. These synthetic counts let me repeat the boundary test exactly. They do not measure production throughput.",
      },
    ],
  },
  {
    project: "automation",
    slug: "s3-dry-run",
    category: "Python",
    title: "How I checked that an S3 dry run made zero writes",
    intro: "A retention preview should tell me which tags would change. To check that it leaves objects alone, I tested the calls the client attempted to make.",
    sections: [
      {
        title: "Make the first read fail",
        text: "I used botocore Stubber to return a throttling response before a successful read. The next response required a continuation token. This sequence tests a failure mode that a single successful page cannot reveal. A retry can work while the rest of the inventory is silently skipped.",
      },
      {
        title: "Allow only the expected calls",
        text: "For the preview, I queued the expected reads with the parameters the client should send. An attempted write has no matching response and fails the test. Blocking sockets and DNS also kept the test from reaching an external service.",
      },
      {
        title: "Compare the proposed tags",
        text: "I checked that the planner kept an existing owner tag and skipped an object that already met the retention rule. Running the preview again gave the same plan. Repeatability and zero writes are separate properties, so I checked both.",
      },
    ],
  },
  {
    project: "developer-platform",
    slug: "service-rehearsal",
    category: "Platform",
    title: "What a clean checkout reveals about a service template",
    intro: "A template can appear to work because yesterday’s image or deployment is still present. I started the rehearsal from a fresh Git clone and followed one service through cleanup.",
    sections: [
      {
        title: "Check capacity first",
        text: "Each replica requests 250 millicores of CPU. With 2,000 millicores available, the eighth replica fits exactly and the ninth would exceed the budget. Checking that arithmetic before deployment gives a developer a concrete reason to change the request.",
        code: "8 × 250m = 2,000m\n9 × 250m = 2,250m",
      },
      {
        title: "Follow the service",
        text: "The local CLI built the checkout service from the template and deployed it through Argo CD. I checked the ready replicas and queried both Grafana panels. This tests the path from generated files to an observable workload. The tools were cached locally.",
      },
      {
        title: "Verify deletion in order",
        text: "I checked that the Service and Deployment disappeared while the cluster was still available. Only then did I verify cluster removal. Deleting the cluster first would have hidden whether the workflow cleaned up its own objects.",
      },
    ],
  },
  {
    project: "prism",
    slug: "eks-release-review",
    category: "Delivery",
    title: "How I review an EKS release across two workflows",
    intro: "My work on Impetus Prism included AWS infrastructure and delivery pipelines. When reviewing a release, I separate changes to the cluster from changes to a service.",
    sections: [
      {
        title: "Identify what changed",
        text: "A Terraform change can affect the environment that multiple services share. An application change can replace a single workload. I start by identifying which of those boundaries the release crosses and whether one change must land before the other.",
      },
      {
        title: "Trace the release",
        text: "On Prism I worked with Terraform, Amazon EKS, GitLab CI/CD and GitHub Actions. A useful review question is whether another engineer can follow the application revision through build, test and deployment and identify the environment it reached.",
      },
      {
        title: "Choose a rollback boundary",
        text: "For a service change I would first identify the previous release and its infrastructure requirements. If those requirements changed too, restoring an older image alone may leave the service unable to start. This is a review approach, with internal configuration and customer data omitted.",
      },
    ],
  },
  {
    project: "llm-serving",
    slug: "scaling-inference",
    category: "Kubernetes",
    title: "When is a new model replica ready for traffic?",
    intro: "For a Kubernetes model-serving proof of concept, I tested KEDA under changing inference demand. The question I would ask first is how long a new replica takes to serve a request.",
    sections: [
      {
        title: "Separate scaling from readiness",
        text: "KEDA can trigger a change in desired replicas while a new pod is still starting. A container may need time to load a model. A higher desired count by itself says little about how many requests the service can handle at that moment.",
      },
      {
        title: "Follow one change in demand",
        text: "For a repeatable review, I would hold the model and image fixed, increase demand and record when the desired count changes, when pods become ready and when requests complete. Comparing those times helps distinguish a slow scaling decision from slow initialization.",
      },
      {
        title: "Define what the experiment covers",
        text: "My work covered containerizing endpoints, evaluating their fit in a delivery pipeline and testing scaling behavior. Choosing a production replica minimum would require workload measurements and a latency target. I make no production capacity claim from this proof of concept.",
      },
    ],
  },
];
