#!/bin/bash
# Logs Docker in to the ECR registry referenced by docker-compose.yml, using the instance role.
set -euo pipefail

registry=$(grep -oE '[0-9]+\.dkr\.ecr\.[a-z0-9-]+\.amazonaws\.com' docker-compose.yml | head -n1 || true)
if [ -z "$registry" ]; then
  exit 0
fi

region=$(echo "$registry" | cut -d. -f4)
aws ecr get-login-password --region "$region" | docker login --username AWS --password-stdin "$registry"
