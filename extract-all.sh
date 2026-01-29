#!/bin/bash
# DR Academy Transcript Extraction - Batch Script
# Processes all PhD and DR LIVE recordings

set -e
cd "$(dirname "$0")"

echo "🎓 DR Academy Transcript Extractor"
echo "=================================="
echo ""

# PhD Sessions
PHD_URLS=(
  "https://academy.themas7er.com/phd-group-session-28-01-2026/"
  "https://academy.themas7er.com/phd-group-session-23-01-2026/"
  "https://academy.themas7er.com/phd-group-session-21-01-2026/"
)

# DR LIVE Sessions
LIVE_URLS=(
  "https://academy.themas7er.com/dr-live-27-01-2026/"
  "https://academy.themas7er.com/dr-live-26-01-2026/"
  "https://academy.themas7er.com/dr-live-22-01-2026/"
  "https://academy.themas7er.com/dr-live-20-01-2026/"
)

# Extract PhD sessions
echo "📚 Extracting PhD Sessions..."
mkdir -p recordings/phd
for url in "${PHD_URLS[@]}"; do
  echo ""
  node extract-transcript.js "$url" "recordings/phd" || echo "  ⚠️  Failed, continuing..."
done

# Extract DR LIVE sessions
echo ""
echo "📺 Extracting DR LIVE Sessions..."
mkdir -p recordings/dr-live
for url in "${LIVE_URLS[@]}"; do
  echo ""
  node extract-transcript.js "$url" "recordings/dr-live" || echo "  ⚠️  Failed, continuing..."
done

echo ""
echo "=================================="
echo "✅ Extraction complete!"
echo ""
echo "Results in:"
echo "  - recordings/phd/"
echo "  - recordings/dr-live/"
