#!/bin/bash
AUDIO="recordings/phd-whisper/1141126582.mp3"
CHUNKS_DIR="recordings/phd-whisper/chunks"
OUTPUT="recordings/phd-whisper/phd-group-session-26-11-2025.md"

mkdir -p "$CHUNKS_DIR"

echo "Splitting audio into 12-minute chunks..."
ffmpeg -i "$AUDIO" -f segment -segment_time 720 -c copy "$CHUNKS_DIR/chunk_%03d.mp3" 2>/dev/null

echo "Transcribing chunks..."
TRANSCRIPT=""
for chunk in "$CHUNKS_DIR"/chunk_*.mp3; do
  echo "  Processing: $chunk"
  TEXT=$(curl -s https://api.openai.com/v1/audio/transcriptions \
    -H "Authorization: Bearer $OPENAI_API_KEY" \
    -F "file=@$chunk" \
    -F "model=whisper-1" \
    -F "response_format=text")
  TRANSCRIPT="$TRANSCRIPT$TEXT\n\n"
  rm "$chunk"
done

rmdir "$CHUNKS_DIR" 2>/dev/null

echo "Saving transcript..."
cat > "$OUTPUT" << MDEOF
# PhD Group Session 26.11.2025

**Source:** https://academy.themas7er.com/phd-group-session-26-11-2025/
**Vimeo ID:** 1141126582
**Transcribed:** $(date +%Y-%m-%d)
**Method:** OpenAI Whisper API

---

## Transcript

$(echo -e "$TRANSCRIPT")
MDEOF

echo "Done! Saved to: $OUTPUT"
rm "$AUDIO"
