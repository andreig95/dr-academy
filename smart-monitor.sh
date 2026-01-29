#!/bin/bash
# Smart monitoring - checks periodically and reports milestones

PROGRESS_FILE="extraction-progress.json"
MILESTONES=(50 100 150 200 250 300 350 400 450)
CHECK_INTERVAL=300  # 5 minutes
last_reported=0

echo "🤖 Smart Extraction Monitor Started"
echo "===================================="
echo "Milestones: ${MILESTONES[@]}"
echo "Check interval: $((CHECK_INTERVAL / 60)) minutes"
echo ""

while true; do
    # Check if extraction process is running
    if ! pgrep -f "extract-batch.js" > /dev/null; then
        echo ""
        echo "⚠️  Extraction process stopped at $(date)"
        
        # Check completion
        if [ -f "$PROGRESS_FILE" ]; then
            processed=$(jq -r '.lastProcessed' "$PROGRESS_FILE")
            total=$(jq -r '.total' "$PROGRESS_FILE")
            
            if [ "$processed" -eq "$total" ]; then
                echo "✅ EXTRACTION COMPLETE!"
                ./completion-check.sh
            else
                echo "❌ Process stopped prematurely at $processed/$total"
            fi
        fi
        break
    fi
    
    # Check milestones
    if [ -f "$PROGRESS_FILE" ]; then
        current=$(jq -r '.lastProcessed' "$PROGRESS_FILE")
        success=$(jq -r '.success' "$PROGRESS_FILE")
        failed=$(jq -r '.failed' "$PROGRESS_FILE")
        
        # Check if we've passed a milestone
        for milestone in "${MILESTONES[@]}"; do
            if [ "$current" -ge "$milestone" ] && [ "$last_reported" -lt "$milestone" ]; then
                echo ""
                echo "🎯 MILESTONE: $milestone recordings at $(date)"
                echo "   Success: $success | Failed: $failed"
                total=$(jq -r '.total' "$PROGRESS_FILE")
                pct=$((current * 100 / total))
                echo "   Progress: $current/$total ($pct%)"
                echo ""
                last_reported=$milestone
            fi
        done
    fi
    
    sleep $CHECK_INTERVAL
done

echo ""
echo "✅ Monitoring complete at $(date)"
