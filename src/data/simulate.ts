export function simulate(lab: string, value: number): string {
  switch (lab) {
    case "devsecops":
      return value
        ? "Release blocked. Resolve the findings and scan again."
        : "Scan passed. The build can proceed to staging.";
    case "gitops": {
      const delta = Math.abs(value - 3);
      return delta === 0
        ? "In sync. All 3 replicas are running."
        : `${value < 3 ? "Add" : "Remove"} ${delta} replica${delta === 1 ? "" : "s"} to reach the target of 3.`;
    }
    case "observability":
      return `${(value / 10).toFixed(1)}% errors · ${value > 10 ? "Alert firing" : "Within threshold"}`;
    case "automation": {
      const pages = Math.max(1, Math.ceil(value / 50));
      const last = value - (pages - 1) * 50;
      return `${pages} request${pages === 1 ? "" : "s"} · ${last} record${last === 1 ? "" : "s"} on the last page`;
    }
    case "developer-platform": {
      const cpu = value * 250;
      return `${cpu} millicores · ${cpu > 2000 ? "Over quota by " + (cpu - 2000) : 2000 - cpu + " remaining"}`;
    }
    default:
      throw new Error("Unknown lab");
  }
}
