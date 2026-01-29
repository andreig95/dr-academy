#!/usr/bin/env python3
"""
Extract quotes about specific concepts from DR Academy transcripts
"""
import os
import re
from pathlib import Path

RECORDINGS_DIR = Path.home() / "clawd/dr-academy/recordings"

def extract_context(file_path, line_num, context_lines=3):
    """Extract context around a specific line"""
    with open(file_path, 'r', encoding='utf-8') as f:
        lines = f.readlines()
    
    start = max(0, line_num - context_lines)
    end = min(len(lines), line_num + context_lines + 1)
    return ''.join(lines[start:end])

def search_concept(keyword, max_results=10):
    """Search for concept mentions across all transcripts"""
    results = []
    
    for folder in ['dr-live', 'phd', 'phd-whisper']:
        folder_path = RECORDINGS_DIR / folder
        if not folder_path.exists():
            continue
            
        for md_file in folder_path.glob('*.md'):
            with open(md_file, 'r', encoding='utf-8') as f:
                for i, line in enumerate(f, 1):
                    if re.search(keyword, line, re.IGNORECASE):
                        # Get timestamp from line
                        timestamp_match = re.search(r'\[(\d{2}:\d{2}:\d{2})\]', line)
                        timestamp = timestamp_match.group(1) if timestamp_match else "N/A"
                        
                        results.append({
                            'file': md_file.name,
                            'line': i,
                            'timestamp': timestamp,
                            'text': line.strip(),
                            'path': str(md_file)
                        })
                        
                        if len(results) >= max_results:
                            return results
    
    return results

if __name__ == "__main__":
    import sys
    if len(sys.argv) < 2:
        print("Usage: python extract-quotes.py <keyword>")
        sys.exit(1)
    
    keyword = sys.argv[1]
    results = search_concept(keyword, max_results=20)
    
    for r in results:
        print(f"\n{'='*80}")
        print(f"File: {r['file']}")
        print(f"Time: {r['timestamp']}")
        print(f"Line: {r['line']}")
        print(f"{'-'*80}")
        print(r['text'])
