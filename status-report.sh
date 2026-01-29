#!/bin/bash
echo "🎓 DR ACADEMY EXTRACTION STATUS REPORT"
echo "======================================"
echo ""
echo "📊 Progress:"
if [ -f extraction-progress.json ]; then
    jq -r '"  Processed: \(.lastProcessed)/\(.total) (\((.lastProcessed/.total*100)|floor)%)\n  Success: \(.success)\n  Failed: \(.failed)\n  Last URL: \(.lastUrl)\n  Updated: \(.timestamp)"' extraction-progress.json
fi
echo ""
echo "📁 Files Extracted:"
find recordings -type f -name '*.md' 2>/dev/null | wc -l | xargs -I{} echo "  Total: {} transcripts"
find recordings/phd -type f 2>/dev/null | wc -l | xargs -I{} echo "  PhD: {} files"
find recordings/dr-live -type f 2>/dev/null | wc -l | xargs -I{} echo "  DR LIVE: {} files"
echo ""
echo "🔄 Process Status:"
if pgrep -f "extract-batch.js" > /dev/null; then
    echo "  ✅ Running"
else
    echo "  ❌ Stopped"
fi
echo ""
echo "⏱️  Estimated Time Remaining:"
if [ -f extraction-progress.json ]; then
    processed=$(jq -r '.lastProcessed' extraction-progress.json)
    total=$(jq -r '.total' extraction-progress.json)
    remaining=$((total - processed))
    # Assuming ~10 seconds per recording
    minutes=$((remaining * 10 / 60))
    echo "  ~$minutes minutes ($remaining recordings left)"
fi
