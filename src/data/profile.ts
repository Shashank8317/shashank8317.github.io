export const profile = {
  name: "Shashank M",
  role: "DevOps Engineer",
  location: "Bengaluru, India",
  experience: "4+ years",
  availability: "Open to remote roles",
  summary:
    "I automate CI/CD and manage production Kubernetes workloads on AWS and GCP with Terraform and Helm.",
  resumeRole: "DevOps / Site Reliability Engineer",
  resumeSummary:
    "I manage AWS and GCP infrastructure, automate CI/CD and troubleshoot production Kubernetes workloads. I also built a proof of concept for serving and scaling language models on Kubernetes.",
  goal: "I’m looking for international remote opportunities in DevOps and site reliability engineering with product teams.",
  email: "kshashank450@gmail.com",
  linkedin: "https://www.linkedin.com/in/shashankm83/",
  employment: [
    {
      company: "Impetus Technologies Pvt. Ltd.",
      title: "DevOps Engineer",
      dates: "Feb 2025 – Sep 2026",
      points: [
        "Cut deployment time by about 40% by automating releases with GitLab CI/CD and GitHub Actions.",
        "Built reusable AWS Terraform modules that reduced provisioning time by about 50%.",
        "Managed Amazon EKS with Terraform and used Helm and kubectl to roll out and troubleshoot workloads.",
        "Deployed containers on Google Kubernetes Engine (GKE) and provisioned Compute Engine instances.",
        "Automated deployments, monitoring and reporting with Python and Bash.",
        "Monitored Databricks Jobs and Workflows and resolved cluster issues.",
        "Added vulnerability scanning, secrets management and audit logging to CI/CD pipelines.",
      ],
      work: [
        {
          name: "Impetus Prism™",
          detail:
            "Deployed microservices on Linux EKS nodes for an AI-powered observability and cloud cost management platform.",
        },
        {
          name: "LLM deployment and serving (POC)",
          detail:
            "Containerized LLM endpoints with Docker and tested KEDA autoscaling under varying inference loads on Kubernetes.",
        },
      ],
    },
    {
      company: "Riversilica Technologies Pvt. Ltd.",
      title: "Software/DevOps Engineer",
      dates: "Aug 2022 – Jan 2025",
      points: [
        "Automated Linux deployments to Amazon EC2 with Jenkins for at least two production projects.",
        "Containerized frontend and backend applications with Docker and provisioned EKS clusters with Terraform.",
        "Managed Kubernetes releases, Services, ConfigMaps and Secrets with kubectl and Helm.",
        "Configured Nginx for reverse proxying and load balancing.",
        "Automated daily MySQL backups to S3 with Bash and integrated backend services with Amazon RDS.",
        "Managed GitLab access and helped the team follow version control practices.",
      ],
      work: [],
    },
  ],
  education: [
    {
      degree: "Master of Computer Applications",
      school: "KSOU, Mysore",
      status: "In progress",
    },
    {
      degree: "Bachelor of Computer Applications",
      school: "Kuvempu University, Shivamogga",
      status: "2021",
    },
  ],
  skills: {
    "AWS services": ["EKS", "EC2", "S3", "Lambda", "RDS", "VPC", "IAM"],
    "Cloud & infrastructure": [
      "AWS",
      "Terraform",
      "GCP",
      "GKE",
      "Compute Engine",
      "Azure basics",
    ],
    "Containers & orchestration": [
      "Docker",
      "Kubernetes",
      "Helm",
      "kubectl",
      "KEDA",
    ],
    "CI/CD": ["Jenkins", "GitLab CI/CD", "GitHub Actions", "Argo CD"],
    "Automation & systems": [
      "Python",
      "Bash",
      "Linux",
      "RHEL",
      "Ubuntu",
      "Windows",
    ],
    Observability: ["Prometheus", "Grafana", "CloudWatch"],
    "Data platforms": [
      "MySQL",
      "PostgreSQL",
      "Databricks Jobs, Workflows and workspace management",
    ],
    "Web & application servers": ["Nginx", "Apache Tomcat"],
    "Development tools": ["Git", "GitLab", "Jira", "SonarQube", "Artifactory"],
  },
  certifications: [] as string[],
};
