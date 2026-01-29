#!/bin/bash
# Helper script to search for concept mentions across all transcripts

CONCEPT="$1"
RECORDINGS_DIR="$HOME/clawd/dr-academy/recordings"

if [ -z "$CONCEPT" ]; then
    echo "Usage: $0 <concept>"
    exit 1
fi

echo "Searching for: $CONCEPT"
echo "=" | head -c 80; echo

grep -r -i -n --include="*.md" "$CONCEPT" "$RECORDINGS_DIR" | head -30
