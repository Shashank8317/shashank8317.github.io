import {
  siTerraform,
  siTrivy,
  siKubernetes,
  siGrafana,
  siPython,
  siDocker,
} from "simple-icons";
import terraform from "../../labs/terraform-aws/evidence/verified.json";
import results from "../../labs/platform/evidence/verified.json";
import { profile } from "./profile";

const repositories: Partial<Record<string, string>> = {
  "terraform-aws": "https://github.com/Shashank8317/terraform-aws-infrastructure-platform",
  "devsecops": "https://github.com/Shashank8317/devsecops-pipeline",
  "gitops": "https://github.com/Shashank8317/kubernetes-gitops-platform",
  "observability": "https://github.com/Shashank8317/kubernetes-observability-stack",
  "automation": "https://github.com/Shashank8317/python-cloud-automation-toolkit",
  "developer-platform": "https://github.com/Shashank8317/internal-developer-platform",
};

export function projectRepository(slug: string) {
  return repositories[slug];
}

// Reviewed fresh-clone runs. Revisions refer to the exact code tested.
export const runDate = "2027-01-01";
export const verifiedRuns: Record<string, {
  revision: string;
  pythonTests: number;
  detail: string;
}> = {
  "terraform-aws": {
    revision: "1825acd64a44c3db2a479c5dcbee5994a217ef9f",
    pythonTests: 0,
    detail: "Seven CI failure cases stopped the build as expected. The restored baseline passed without leaving Terraform state."
  },
  "devsecops": {
    revision: "35d9051f068471432193a9485e18f0afd774fb94",
    pythonTests: 12,
    detail: "The pipeline stopped a root-user build before it reached Docker. The corrected container passed its health check, served v1 and was removed."
  },
  "gitops": {
    revision: "cb77ab1002ec2fd976298ed8c642f170f31c8e0c",
    pythonTests: 28,
    detail: "Argo CD restored three replicas without a Git change. The rollback restored both the original Git tree and the v1 response. Deleting the application pruned its resources."
  },
  "observability": {
    revision: "74597db14515b1adcfcc47d7f731deb5f58d643f",
    pythonTests: 33,
    detail: "Both Grafana panels returned the expected data. The alert fired at 11 errors per 1,000 requests and cleared when the error count returned to zero."
  },
  "automation": {
    revision: "19b23bdb187e35c499416bff21d049ed27209d75",
    pythonTests: 10,
    detail: "With networking blocked, the CLI produced identical dry runs before and after a simulated write. The owner tag remained intact."
  },
  "developer-platform": {
    revision: "6f417b265244c1cf1145f240740446225a24b3de",
    pythonTests: 39,
    detail: "A separate two-replica deployment rejected a duplicate request, exposed both dashboards on localhost, recovered from a simulated incident and was removed."
  }
};

export const pythonPasses = Object.values(verifiedRuns).reduce(
  (total, run) => total + run.pythonTests, 0,
);

const inventory = Object.values(terraform.modules);
if (
  inventory.length !== 6 ||
  inventory.some((n) => n < 1) ||
  inventory.reduce((a, b) => a + b, 0) !== terraform.resources ||
  terraform.passed !== terraform.valid + terraform.rejected ||
  Math.min(
    terraform.valid,
    terraform.rejected,
    terraform.trivyChecks,
    terraform.mutations,
  ) < 1 ||
  terraform.findings !== 0
) {
  throw new Error(
    "Review Terraform verification evidence before building the site.",
  );
}
const [prism, serving] = profile.employment[0].work;
export const featured = [
  {
    title: "Terraform AWS Infrastructure Platform",
    icon: siTerraform,
    color: "#b396ff",
    slug: "terraform-aws",
    problem: "A plan can be valid while placing an instance in the database tier or allowing an extra outbound port. How can I catch those changes without creating AWS resources?",
    solution: "I gave the mock subnets distinct IDs and checked where each module used them. I then changed one rule at a time and required the matching assertion to fail.",
    art: "infra",
    status: "Verified locally",
    summary: `Six Terraform modules for a private AWS network. I checked ${terraform.resources} modeled resources with offline mock plans and Trivy.`,
    tags: ["Terraform", "AWS", "Trivy"],
    plan: `I introduced ${terraform.mutations} deliberate changes across the six modules. Terraform caught each one.`,
  },
  {
    title: prism.name,
    icon: null,
    color: "#58e1cb",
    slug: "prism",
    problem: "Prism needed a repeatable way to deploy microservices on Amazon EKS while infrastructure and application changes moved through separate teams.",
    solution: "I managed AWS resources with Terraform and built GitLab CI/CD and GitHub Actions workflows for building, testing and deploying the services.",
    art: "prism",
    status: "Professional work",
    summary:
      "Infrastructure and delivery pipelines for an observability and cloud cost management platform.",
    tags: ["Amazon EKS", "Terraform", "GitLab CI/CD", "GitHub Actions"],
    plan: prism.detail,
  },
  {
    title: "LLM Deployment and Serving on Kubernetes",
    icon: null,
    color: "#79b7ff",
    slug: "llm-serving",
    problem: "Inference demand varies. We wanted to find out whether model endpoints could scale with requests and fit an existing release workflow.",
    solution: "I packaged the endpoints with Docker and tested KEDA scaling on Kubernetes under different inference loads. This work was a proof of concept.",
    art: "model",
    status: "Proof of concept",
    summary:
      "Containerized model endpoints that scale with inference traffic using Kubernetes and KEDA.",
    tags: ["Docker", "Kubernetes", "Terraform", "KEDA"],
    plan: serving.detail,
  },
];

const {
  devsecops: security,
  gitops: git,
  observability: metrics,
  automation: cloud,
  "developer-platform": platform,
} = results;

export const labs = [
  {
    title: "End-to-End DevSecOps Pipeline",
    slug: "devsecops",
    problem: "A container can start and serve traffic while running as root. A passing health check alone would let that image through.",
    solution: "I put a Trivy configuration check before the build and challenged it with a root-user fixture. I then checked the corrected container’s user and health at runtime.",
    icon: siTrivy,
    color: "#53dbbd",
    summary:
      "A local build pipeline that rejects a root container, checks the corrected image and tests the running service.",
    tags: ["Trivy", "Docker", "pytest"],
    heading: "Can the pipeline stop an unsafe build?",
    plan: "I ran a temporary Dockerfile through the same configuration checks as the release. Changing only the user to root triggered the expected rule. The corrected image ran with a read-only filesystem and no external network.",
    findings: [
      ["Root fixture", security.blocked + " blocked"],
      ["Dockerfile", security.checks + " checks passed"],
      ["Runtime user", "UID " + security.uid],
    ],
    note:
      "Trivy reported " +
      security.secretFindings +
      " secret findings in the local image. The scan covered configuration and secrets. Package CVEs were outside its scope.",
    command: "./lab pipeline",
    question: "Would the release pass?",
    unit: "High-severity findings",
    max: 10,
    initial: 2,
    rule: "This example isolates high-severity findings. The local pipeline rejects every failed Dockerfile check. Set the count to zero to see the next stage.",
  },
  {
    title: "Kubernetes GitOps Platform",
    slug: "gitops",
    problem: "Someone can change a Deployment directly, or a release commit can introduce the wrong setting. Both alter the service, but they need different fixes.",
    solution: "I used Argo CD to reconcile manual changes against Git. To undo a committed release, I reverted the change in Git and checked what the service returned.",
    icon: siKubernetes,
    color: "#6ba7ff",
    summary:
      "Argo CD restored a manually scaled deployment and rolled back a release through a Git revert on kind.",
    tags: ["Kubernetes", "Helm", "Argo CD"],
    heading: "What happens when the cluster drifts?",
    plan: "I ran a Git server inside kind and let Argo CD render the Helm chart. I scaled the Deployment outside Git. Argo CD restored the declared replica count while the commit stayed unchanged.",
    findings: [
      ["Replica count", [git.desired, git.drift, git.restored].join(" → ")],
      ["HTTP version", git.versions.join(" → ")],
      ["Git history", git.commits + " commits"],
    ],
    note: "The second commit changed the release setting on the same image. I reverted it and checked the Git tree, workload health and HTTP response against the original release.",
    command: "./lab verify",
    question: "How much drift needs correcting?",
    unit: "Running replicas",
    max: 10,
    initial: 5,
    rule: "Git declares three replicas. Change the live count to see how a controller would reconcile it with that target.",
  },
  {
    title: "Kubernetes Observability Stack",
    slug: "observability",
    problem: "The alert should stay quiet at exactly 1% failures, fire only after a sustained breach and clear when the service recovers.",
    solution: "I controlled the number of failed requests in a fixed window, followed the Prometheus alert state and checked the same data in Grafana.",
    icon: siGrafana,
    color: "#ffad64",
    summary:
      "An instrumented service, two Grafana panels and a Prometheus alert tested on both sides of a 1% threshold.",
    tags: ["Prometheus", "Grafana", "Kubernetes"],
    heading: "When should an operator intervene?",
    plan: "I used a synthetic window of 1,000 requests so the boundary was repeatable. Prometheus evaluated the failure ratio every two seconds. The rule required four seconds above 1% before firing.",
    findings: metrics.observations.map(([errors, state]) => [
      String(errors) + " failures",
      String(state),
    ]),
    note: "I checked the firing sample through Prometheus and Grafana, cleared the fault on every replica and confirmed that the service recovered. The fixture models request counts without generating production traffic.",
    command: "./lab verify",
    question: "When would the alert fire?",
    unit: "Failed requests out of 1,000",
    max: 100,
    initial: 15,
    rule: "This example evaluates a single window of 1,000 requests. The alert fires above a 1% error rate. Try 10 failures, then 11.",
  },
  {
    title: "Python Cloud Automation Toolkit",
    slug: "automation",
    problem: "A throttled or incomplete S3 listing can hide objects from a retention report. A preview also needs to leave existing tags untouched.",
    solution: "I separated inventory, planning and writes. A stubbed S3 client exercised retries and pagination, and the dry-run test allowed only reads.",
    icon: siPython,
    color: "#ffdc73",
    summary:
      "A Python CLI that inventories synthetic S3 objects, handles throttling and previews retention tags before a mock write.",
    tags: ["Python", "botocore", "pytest"],
    heading: "Can a dry run guarantee zero writes?",
    plan: "I used botocore Stubber to specify every permitted API call. The first read returned a throttle response. The retry succeeded, and the inventory followed the continuation token to the next page.",
    findings: [
      ["Pages read", String(cloud.pages)],
      ["Dry-run writes", String(cloud.dryRunWrites)],
      ["Stubbed writes", String(cloud.mockWrites)],
    ],
    note: "The planner preserved an owner tag and skipped the already compliant object. The tests blocked sockets and DNS, then checked retry limits, access denial and invalid continuation tokens.",
    command: ".venv/bin/python inventory.py",
    question: "How many API pages are needed?",
    unit: "Inventory records",
    max: 250,
    initial: 101,
    rule: "The example inventory returns at most 50 records per response. A final partial page still takes a request, and an empty inventory needs an initial lookup.",
  },
  {
    title: "Internal Developer Platform",
    slug: "developer-platform",
    problem: "A service template can look complete on the machine where it was written. Could a clean checkout deploy a service within its CPU quota and remove it afterward?",
    solution: "I built a Python CLI that validates the replica budget, builds the image, deploys through Argo CD and checks Grafana. The rehearsal also verifies teardown.",
    icon: siDocker,
    color: "#7bcfff",
    summary:
      "One CLI takes a named service from a template through build, deployment, monitoring and teardown.",
    tags: ["Docker", "Kubernetes", "Python", "Argo CD", "Grafana"],
    heading: "Can a new checkout reproduce the workflow?",
    plan: "I used a clean local Git clone and cached tools to build the checkout service. The CLI checked the requested CPU budget, deployed the service through Argo CD and queried both dashboard panels through Grafana.",
    findings: [
      ["Ready replicas", String(platform.replicas)],
      ["Panel queries", String(platform.panels)],
      [
        "Teardown",
        platform.pruned && platform.clusterRemoved ? "Confirmed" : "Incomplete",
      ],
    ],
    note: "The test checked that the Service and Deployment disappeared before removing the disposable kind cluster. This template hosts one service at a time on an Apple Silicon Mac.",
    command: "./lab rehearse",
    question: "Does the service fit its quota?",
    unit: "Requested replicas",
    max: 12,
    initial: 3,
    rule: "The service template requests 250 millicores of CPU per replica. The example namespace has 2,000 millicores available. This calculator shows unused capacity at zero. The deployment CLI accepts one to eight replicas.",
  },
].map((item) => ({ ...item, status: "Verified locally" }));
export const projects = [...featured, ...labs];
