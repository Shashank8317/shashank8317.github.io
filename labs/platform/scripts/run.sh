#!/usr/bin/env bash
set -euo pipefail
mkdir -p "$DOCKER_CONFIG/cli-plugins"
ln -sf "$INFRA/bin/docker-buildx" "$DOCKER_CONFIG/cli-plugins/docker-buildx"
case "${1:-}" in
  up)
    if ! docker info >/dev/null 2>&1; then
      colima start --cpu 4 --memory 5 --disk 25 --vm-type vz --runtime docker \
        --activate=false --ssh-config=false --mount none
    fi
    scripts/images.sh
    ;;
  down)
    colima delete --force --data
    python -c 'from pathlib import Path; [(Path.home()/f).unlink(missing_ok=True) for f in ("config", "service.json")]'
    ;;
  rehearse)
    shift
    exec python scripts/rehearse.py "$@"
    ;;
  inventory)
    shift
    exec python automation/inventory.py "$@"
    ;;
  test)
    exec python -m pytest -q -p no:cacheprovider
    ;;
  *)
    exec python main.py "$@"
    ;;
esac
