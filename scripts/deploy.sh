#!/usr/bin/env bash
# Deploy backend + frontend to the sandbox. Usage: scripts/deploy.sh   (needs: aws sso login --profile sandbox)
set -euo pipefail
cd "$(dirname "$0")/.."
source .env.local  # API_KEY_VALUE (git-ignored)
PROFILE="${PROFILE:-sandbox}" REGION=ap-southeast-5 STACK=cleanup-crew-matcher
AWS=(aws --profile "$PROFILE" --region "$REGION")

sam build --template infra/template.yaml
sam deploy --stack-name "$STACK" --resolve-s3 --capabilities CAPABILITY_IAM \
  --region "$REGION" --profile "$PROFILE" --parameter-overrides "ApiKeyValue=$API_KEY_VALUE" \
  --no-confirm-changeset --no-fail-on-empty-changeset

out() { "${AWS[@]}" cloudformation describe-stacks --stack-name "$STACK" --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text; }

# The filled-in page holds the API key: it lives only in build/ (git-ignored) and the bucket.
mkdir -p build
sed -e "s|__API_URL__|$(out ApiUrl)|" -e "s|__API_KEY__|$API_KEY_VALUE|" frontend/index.html > build/index.html
"${AWS[@]}" s3 sync build/ "s3://$(out FrontendBucketName)/" --cache-control no-cache --delete
"${AWS[@]}" cloudfront create-invalidation --distribution-id "$(out DistributionId)" --paths "/*" --query Invalidation.Id --output text

echo "Frontend: $(out FrontendUrl)"
echo "API:      $(out ApiUrl)"
