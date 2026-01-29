#!/bin/bash
# Continuous monitoring with milestone reporting

last_milestone=0
check_interval=300  # 5 minutes
milestone_interval=50  # Report every 50 recordings

echo "🔍 Starting continuous extraction monitor..."
echo "Check interval: $check_interval seconds"
echo "Milestone interval: every $milestone_interval recordings"
echo ""

while true; do
    # Check if process is still running
    if ! pgrep -f "extract-batch.js" > /dev/null; then
        echo ""
        echo "⚠️  Extraction process has stopped at $(date)"
        
        if [ -f extraction-progress.json ]; then
            ./status-report.sh
        fi
        break
    fi
    
    # Check for milestones
    if [ -f extraction-progress.json ]; then
        current=$(jq -r '.lastProcessed' extraction-progress.json)
        
        # Report every milestone_interval recordings
        if [ $((current / milestone_interval)) -gt $((last_milestone / milestone_interval)) ]; then
            echo ""
            echo "🎯 Milestone reached at $(date):"
            ./status-report.sh
            last_milestone=$current
        fi
    fi
    
    sleep $check_interval
done

echo ""
echo "✅ Monitoring complete at $(date)"
