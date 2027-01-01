export const notes = [
  {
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
];
