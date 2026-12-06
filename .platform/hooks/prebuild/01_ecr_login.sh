#!/bin/bash
# Logs Docker in to the ECR registry referenced by docker-compose.yml, using the instance role.
# EB runs prebuild hooks from the staging directory, which holds the deployed docker-compose.yml.
set -euo pipefail

if [ ! -f docker-compose.yml ]; then
  echo "01_ecr_login: docker-compose.yml not found in $(pwd)" >&2
  exit 1
fi

registry=$(grep -oE '[0-9]+\.dkr\.ecr\.[a-z0-9-]+\.amazonaws\.com' docker-compose.yml | head -n1 || true)
if [ -z "$registry" ]; then
  echo "01_ecr_login: no ECR registry in docker-compose.yml, skipping login"
  exit 0
fi

region=$(echo "$registry" | cut -d. -f4)
echo "01_ecr_login: logging in to $registry"
aws ecr get-login-password --region "$region" | docker login --username AWS --password-stdin "$registry"
