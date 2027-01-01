#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../../.."
[[ $(uname -sm) == "Darwin arm64" ]] || { echo 'Use these tools only on Apple Silicon.' >&2; exit 1; }
mkdir -p .tools/infra/bin
cd .tools/infra
fetch() {
  local file=$1 url=$2 digest=$3
  if [[ ! -f "$file" ]]; then
    curl -fsSL --retry 3 --connect-timeout 20 --max-time 420 "$url" -o "$file.part"
    echo "$digest  $file.part" | shasum -a 256 -c -
    mv "$file.part" "$file"
  else
    echo "$digest  $file" | shasum -a 256 -c -
  fi
}
fetch lima.tgz https://github.com/lima-vm/lima/releases/download/v2.3.2/lima-2.3.2-Darwin-arm64.tar.gz 40fcf4757d218735382c25ac69b82eb6cff87e85f55eb476352372080d92cf51 &
p1=$!
fetch bin/colima https://github.com/abiosoft/colima/releases/download/v0.10.3/colima-Darwin-arm64 980ad8bf61a4ca370243f4cb41401a61276dcd2c2502bee7b9b86f9250169f34 &
p2=$!
fetch bin/kind https://github.com/kubernetes-sigs/kind/releases/download/v0.33.0/kind-darwin-arm64 0c8c7dbe5e23594a198b786c4bc13dacc101fa6196b0cb0b23a1ca44e61f4b4f &
p3=$!
fetch helm.tgz https://get.helm.sh/helm-v3.19.4-darwin-arm64.tar.gz 7e82ca63fe80a298cecefad61d0c10bc47963ff3551e94ab6470be6393a6a74b &
p4=$!
fetch bin/kubectl https://dl.k8s.io/release/v1.36.0/bin/darwin/arm64/kubectl 4bcf268eacdc1d2df74e37d86f639f27ca7dea3ae185b7b452b73b9fb5ddc14e &
p5=$!
fetch docker.tgz https://download.docker.com/mac/static/stable/aarch64/docker-29.10.2.tgz d014808f55a299eb8f61c8c13c47fc673bf8092a92ff87c48b33dc975fe895f6 &
p6=$!
for pid in "$p1" "$p2" "$p3" "$p4" "$p5" "$p6"; do wait "$pid"; done
tar xzf lima.tgz
tar xzf docker.tgz -C bin --strip-components=1 docker/docker
tar xzf helm.tgz -C bin --strip-components=1 darwin-arm64/helm
chmod +x bin/colima bin/kind bin/kubectl
fetch argo.yaml https://raw.githubusercontent.com/argoproj/argo-cd/v3.6.7/manifests/core-install.yaml 4ef58c3726ada9932de025ac6891cf473e2aefacfbf4d70b63a44f287947094f
fetch trivy.tgz https://github.com/aquasecurity/trivy/releases/download/v0.77.0/trivy_0.77.0_macOS-ARM64.tar.gz 83a0ed9b360e31c07b9bdfed3dadea01136f83fbe3b7f6f57112b2aa033783c5
tar xzf trivy.tgz -C bin trivy
fetch bin/docker-buildx https://github.com/docker/buildx/releases/download/v0.39.1/buildx-v0.39.1.darwin-arm64 7a7f10602f0826d36b046e8db012b4cbfaa4ba56f9d2a5d374fe5bb7ae864fc4
chmod +x bin/docker-buildx
