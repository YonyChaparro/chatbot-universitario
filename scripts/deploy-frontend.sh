#!/bin/bash
# Deploy manual del frontend a S3 + CloudFront
# Uso: ./scripts/deploy-frontend.sh
set -euo pipefail

DISTRIBUTION_ID="E2ONKBYNJOWVHT"
S3_BUCKET="unal-chatbot-frontend"
API_URL="https://rc3anltmu1.execute-api.us-east-1.amazonaws.com/prod"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
FRONTEND_DIR="$SCRIPT_DIR/../frontend"

echo "🔨 Building frontend..."
cd "$FRONTEND_DIR"
npm ci
VITE_API_BASE_URL="$API_URL" npm run build

echo "📤 Syncing assets to S3 (immutable cache)..."
aws s3 sync dist/ "s3://$S3_BUCKET" \
  --delete \
  --cache-control "public, max-age=31536000, immutable" \
  --exclude "index.html" \
  --exclude "favicon.svg" \
  --region us-east-1

echo "📤 Uploading index.html (no-cache)..."
aws s3 cp dist/index.html "s3://$S3_BUCKET/index.html" \
  --cache-control "no-cache, no-store, must-revalidate" \
  --region us-east-1

echo "📤 Uploading favicon..."
aws s3 cp dist/favicon.svg "s3://$S3_BUCKET/favicon.svg" \
  --cache-control "public, max-age=86400" \
  --region us-east-1 2>/dev/null || true

echo "🔄 Invalidating CloudFront cache..."
aws cloudfront create-invalidation \
  --distribution-id "$DISTRIBUTION_ID" \
  --paths "/index.html" "/favicon.svg" \
  --region us-east-1 > /dev/null

echo ""
echo "✅ Deploy completado exitosamente."
echo "🌐 URL: https://d21wzophkkd453.cloudfront.net"
echo "⏱  El sitio se actualizará en ~1-2 minutos (propagación CloudFront)."
