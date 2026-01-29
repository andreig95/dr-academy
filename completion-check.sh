#!/bin/bash
# Check if extraction is complete and generate final report

PROGRESS_FILE="extraction-progress.json"

if [ ! -f "$PROGRESS_FILE" ]; then
    echo "❌ Progress file not found"
    exit 1
fi

processed=$(jq -r '.lastProcessed' "$PROGRESS_FILE")
total=$(jq -r '.total' "$PROGRESS_FILE")
success=$(jq -r '.success' "$PROGRESS_FILE")
failed=$(jq -r '.failed' "$PROGRESS_FILE")

if [ "$processed" -eq "$total" ]; then
    echo "✅ EXTRACTION COMPLETE!"
    echo ""
    echo "📊 FINAL STATISTICS"
    echo "==================="
    echo "Total Recordings: $total"
    echo "Successful: $success"
    echo "Failed: $failed"
    echo "Success Rate: $(echo "scale=1; $success * 100 / $total" | bc)%"
    echo ""
    
    # Count extracted files
    total_files=$(find recordings -type f -name '*.md' 2>/dev/null | wc -l | tr -d ' ')
    phd_files=$(find recordings/phd -type f 2>/dev/null | wc -l | tr -d ' ')
    dr_live_files=$(find recordings/dr-live -type f 2>/dev/null | wc -l | tr -d ' ')
    
    echo "📁 EXTRACTED FILES"
    echo "=================="
    echo "Total Transcripts: $total_files"
    echo "PhD Sessions: $phd_files"
    echo "DR LIVE Sessions: $dr_live_files"
    echo ""
    
    # Total size
    total_size=$(du -sh recordings 2>/dev/null | cut -f1)
    echo "Total Size: $total_size"
    echo ""
    
    # Check for failures
    if [ "$failed" -gt 0 ]; then
        echo "⚠️  FAILED RECORDINGS"
        echo "===================="
        echo "Check extraction.log for details on $failed failed recordings"
        echo ""
    fi
    
    echo "✅ All done! Check recordings/ directory for transcripts."
    exit 0
else
    echo "⏳ Extraction still in progress: $processed/$total ($((processed * 100 / total))%)"
    exit 1
fi
