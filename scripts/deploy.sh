#!/usr/bin/env bash
# Deploy backend + frontend to the sandbox. Usage: scripts/deploy.sh   (needs: aws sso login --profile sandbox)
set -euo pipefail
cd "$(dirname "$0")/.."
source .env.local  # API_KEY_VALUE (git-ignored)
PROFILE="${PROFILE:-sandbox}" REGION=ap-southeast-5 STACK=cleanup-crew-matcher
AWS=(aws --profile "$PROFILE" --region "$REGION")

sam build --template infra/template.yaml
sam deploy --stack-name "$STACK" --resolve-s3 --capabilities CAPABILITY_IAM \
  --region "$REGION" --profile "$PROFILE" --parameter-overrides "ApiKeyValue=$API_KEY_VALUE" "PlanModel=${PLAN_MODEL:-none}" \
  --no-confirm-changeset --no-fail-on-empty-changeset

out() { "${AWS[@]}" cloudformation describe-stacks --stack-name "$STACK" --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text; }

# The filled-in page holds the API key: it lives only in build/ (git-ignored) and the bucket.
mkdir -p build
sed -e "s|__API_URL__|$(out ApiUrl)|" -e "s|__API_KEY__|$API_KEY_VALUE|" frontend/index.html > build/index.html
# v1 at the site root; --exclude keeps the v2 preview folder.
"${AWS[@]}" s3 sync build/ "s3://$(out FrontendBucketName)/" --cache-control no-cache --delete --exclude "v2/*"

# v2 (Vue, docs/v2/PLAN.md) at /v2/. The key is baked into the built JS, like v1's page.
API_URL="$(out ApiUrl)"
# For `npm run dev` (proxy + sign-in). Cognito IDs are not secrets; the file is git-ignored anyway.
printf 'DEV_API_URL=%s\nVITE_USER_POOL_ID=%s\nVITE_USER_POOL_CLIENT_ID=%s\n' "$API_URL" "$(out UserPoolId)" "$(out UserPoolClientId)" > web/.env.local
(cd web && npm ci --silent && VITE_API_URL="$API_URL" VITE_API_KEY="$API_KEY_VALUE" VITE_ORG_URL="$(out OrgUrl)" npm run build)
"${AWS[@]}" s3 sync web/dist/ "s3://$(out FrontendBucketName)/v2/" --cache-control no-cache --delete

"${AWS[@]}" cloudfront create-invalidation --distribution-id "$(out DistributionId)" --paths "/*" --query Invalidation.Id --output text

echo "v1 (live): $(out FrontendUrl)"
echo "v2 (preview): $(out FrontendUrl)/v2/index.html"
echo "API:      $(out ApiUrl)"
