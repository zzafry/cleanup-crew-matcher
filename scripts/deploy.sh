#!/usr/bin/env bash
# Deploy backend + frontend to the sandbox. Usage: scripts/deploy.sh   (needs: aws sso login --profile sandbox)
set -euo pipefail
cd "$(dirname "$0")/.."
source .env.local  # API_KEY_VALUE, and ALERT_EMAIL for the error alarms (git-ignored)
PROFILE="${PROFILE:-sandbox}" REGION=ap-southeast-5 STACK=cleanup-crew-matcher
AWS=(aws --profile "$PROFILE" --region "$REGION")

sam build --template infra/template.yaml
sam deploy --stack-name "$STACK" --resolve-s3 --capabilities CAPABILITY_IAM \
  --region "$REGION" --profile "$PROFILE" --parameter-overrides "ApiKeyValue=$API_KEY_VALUE" "PlanModel=${PLAN_MODEL:-none}" \
  "AlertEmail=${ALERT_EMAIL:-}" \
  --no-confirm-changeset --no-fail-on-empty-changeset

out() { "${AWS[@]}" cloudformation describe-stacks --stack-name "$STACK" --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text; }

# v2 (Vue, docs/v2/PLAN.md) is the live site. The key is baked into the built JS (the usage plan caps its daily use).
# v1 (frontend/index.html) is no longer deployed; it stays in git.
API_URL="$(out ApiUrl)"
# For `npm run dev` (proxy + sign-in). Cognito IDs are not secrets; the file is git-ignored anyway.
printf 'DEV_API_URL=%s\nVITE_USER_POOL_ID=%s\nVITE_USER_POOL_CLIENT_ID=%s\n' "$API_URL" "$(out UserPoolId)" "$(out UserPoolClientId)" > web/.env.local
(cd web && npm ci --silent && VITE_API_URL="$API_URL" VITE_API_KEY="$API_KEY_VALUE" VITE_ORG_URL="$(out OrgUrl)" VITE_PHOTO_HOST="$(out PhotoHost)" npm run build)
BUCKET="s3://$(out FrontendBucketName)"
# site root; --exclude keeps the /v2/ copy, so links and QR codes made during the preview keep working
"${AWS[@]}" s3 sync web/dist/ "$BUCKET/" --cache-control no-cache --delete --exclude "v2/*"
"${AWS[@]}" s3 sync web/dist/ "$BUCKET/v2/" --cache-control no-cache --delete

"${AWS[@]}" cloudfront create-invalidation --distribution-id "$(out DistributionId)" --paths "/*" --query Invalidation.Id --output text

echo "Live:     $(out FrontendUrl)"
echo "Also at:  $(out FrontendUrl)/v2/index.html (old preview links)"
echo "API:      $(out ApiUrl)"

# T3 (docs/wa-review.md): name this deploy as the last working version, so it can be rolled back (README "Roll back")
TAG="deploy-$(date +%Y%m%d-%H%M)"
if git diff --quiet HEAD -- backend infra web; then
  git tag "$TAG" && git push -q origin "$TAG" && echo "Tagged:   $TAG"
else
  echo "Not tagged: backend/, infra/ or web/ has uncommitted changes, so this deploy is not a commit. Commit, then deploy again."
fi
