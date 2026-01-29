#!/bin/bash
# Automated extraction monitor - checks every 5 minutes

PROGRESS_FILE="extraction-progress.json"
CHECK_INTERVAL=300  # 5 minutes

echo "🔍 Starting automated extraction monitor..."
echo "Checking every $CHECK_INTERVAL seconds"
echo ""

last_processed=0
stuck_count=0

while true; do
    # Check if process is still running
    if ! pgrep -f "extract-batch.js" > /dev/null; then
        echo "⚠️  Extraction process stopped!"
        
        if [ -f "$PROGRESS_FILE" ]; then
            processed=$(jq -r '.lastProcessed' "$PROGRESS_FILE")
            total=$(jq -r '.total' "$PROGRESS_FILE")
            success=$(jq -r '.success' "$PROGRESS_FILE")
            failed=$(jq -r '.failed' "$PROGRESS_FILE")
            
            if [ "$processed" -eq "$total" ]; then
                echo "✅ EXTRACTION COMPLETE!"
                echo "   Total: $total"
                echo "   Success: $success"
                echo "   Failed: $failed"
            else
                echo "❌ Process exited prematurely"
                echo "   Processed: $processed/$total"
                echo "   Success: $success, Failed: $failed"
            fi
        fi
        break
    fi
    
    # Read current progress
    if [ -f "$PROGRESS_FILE" ]; then
        current_processed=$(jq -r '.lastProcessed' "$PROGRESS_FILE")
        total=$(jq -r '.total' "$PROGRESS_FILE")
        success=$(jq -r '.success' "$PROGRESS_FILE")
        failed=$(jq -r '.failed' "$PROGRESS_FILE")
        
        # Check if stuck
        if [ "$current_processed" -eq "$last_processed" ]; then
            stuck_count=$((stuck_count + 1))
            if [ $stuck_count -ge 3 ]; then
                echo "⚠️  WARNING: Extraction appears stuck!"
                echo "   Last processed: $current_processed/$total"
                echo "   No progress for $((stuck_count * CHECK_INTERVAL / 60)) minutes"
            fi
        else
            stuck_count=0
        fi
        
        # Log milestones
        if [ $((current_processed % 50)) -eq 0 ] && [ "$current_processed" -ne "$last_processed" ]; then
            percentage=$((current_processed * 100 / total))
            echo "📊 Milestone: $current_processed/$total ($percentage%) - Success: $success, Failed: $failed"
        fi
        
        last_processed=$current_processed
    fi
    
    sleep $CHECK_INTERVAL
done

echo ""
echo "Monitor stopped at $(date)"
