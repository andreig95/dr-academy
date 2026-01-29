#!/bin/bash
# Monitor DR Academy extraction progress

echo "🎓 DR Academy Extraction Monitor"
echo "================================="
echo ""

# Check if extraction process is running
if pgrep -f "extract-batch.js" > /dev/null; then
    echo "✅ Extraction process is running"
else
    echo "❌ Extraction process is NOT running"
fi

echo ""

# Read progress file
if [ -f "extraction-progress.json" ]; then
    echo "📊 Current Progress:"
    cat extraction-progress.json | jq '{
        processed: .lastProcessed,
        total: .total,
        success: .success,
        failed: .failed,
        percentage: ((.lastProcessed / .total * 100) | floor),
        lastUrl: .lastUrl,
        timestamp: .timestamp
    }'
else
    echo "❌ No progress file found"
fi

echo ""

# Count extracted files
if [ -d "recordings" ]; then
    echo "📁 Extracted Files:"
    echo "   PhD: $(find recordings/phd -type f 2>/dev/null | wc -l | tr -d ' ') files"
    echo "   DR LIVE: $(find recordings/dr-live -type f 2>/dev/null | wc -l | tr -d ' ') files"
    echo "   Total: $(find recordings -type f -name '*.md' 2>/dev/null | wc -l | tr -d ' ') transcripts"
fi

echo ""
echo "Last updated: $(date)"
