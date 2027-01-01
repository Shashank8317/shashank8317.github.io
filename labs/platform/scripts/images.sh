#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
pids=()
node=$(head -1 images.txt)
docker image inspect "$node" >/dev/null 2>&1 || docker pull --quiet "$node"
while read -r image digest; do
  (
    if ! docker image inspect --format '{{range .RepoDigests}}{{println .}}{{end}}' "$image" 2>/dev/null | grep -Fq "@$digest"; then
      ref="${image%:*}@$digest"
      docker pull --quiet "$ref"
      docker tag "$ref" "$image"
    fi
  ) &
  pids+=("$!")
done < images.lock
failed=0
for pid in "${pids[@]}"; do wait "$pid" || failed=1; done
exit "$failed"
