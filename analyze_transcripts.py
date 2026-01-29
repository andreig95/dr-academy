#!/usr/bin/env python3
"""
DR Academy Transcript Topic Analyzer
Analyzes transcripts and categorizes them by topic/theme
"""

import os
import re
from pathlib import Path
from collections import defaultdict
from datetime import datetime

# Define topic keywords and patterns
TOPIC_PATTERNS = {
    "Live Trading Analysis": [
        r"let's have a look at",
        r"crude light|crude lloyd|CL",
        r"\bES\b",
        r"price action",
        r"volume mode",
        r"setup",
        r"trading session",
        r"ODR|ADR|RDR|DDR",
        r"confirmation",
    ],
    
    "Backtesting": [
        r"back ?test",
        r"competitor|competition",
        r"data entry",
        r"re-?engineer",
        r"historical data",
        r"pattern recognition",
    ],
    
    "DR Methodology & Technical Concepts": [
        r"retracement",
        r"DR\s?(line|box|C)",
        r"M7 (box|candle|state)",
        r"weekly DR",
        r"limiter",
        r"imbalance",
        r"goldfish",
        r"trumpet",
        r"magnetic whip",
        r"volume range",
        r"UXP|UX|DXP|RX",
        r"transition period",
        r"squeeze model",
        r"false (weak )?confirmation",
        r"sequence",
    ],
    
    "Data Analysis & Statistics": [
        r"probability|probabilities",
        r"confidence",
        r"percent|%",
        r"median|mean",
        r"cluster",
        r"dataset",
        r"statistics",
        r"distribution",
        r"predictive",
    ],
    
    "Entry Models & Strategies": [
        r"entry (model|method)",
        r"RBC",
        r"box reversal",
        r"M7 candle (trade|entry)",
        r"retirement setup",
        r"free ?lunch",
        r"seesaw",
        r"directional imbalance",
        r"trampoline",
    ],
    
    "Risk Management & Trade Execution": [
        r"stop loss|stop-loss",
        r"take profit|target",
        r"risk[ -]?reward",
        r"\bR\b.*ratio",
        r"break ?even",
        r"trailing|trail",
        r"position size",
        r"bullet",
        r"grandma stop",
    ],
    
    "Performance & Mindset": [
        r"performance coach",
        r"mindset",
        r"mental",
        r"psychology",
        r"commit(ment|ted)",
        r"habit",
        r"metrics.*performance",
        r"breath|breathing",
        r"cold shower",
        r"whooper",
        r"process",
    ],
    
    "Technology & Tools": [
        r"IntelliX|Intellix",
        r"QuantX",
        r"TradingView",
        r"developer|devs",
        r"database",
        r"pipeline",
        r"AI\b",
        r"script",
        r"indicator",
        r"automation",
        r"front end",
    ],
    
    "Markets & Instruments": [
        r"crude (light|oil)",
        r"\bCL\b",
        r"\bES\b",
        r"S&P|SPX",
        r"NFP",
        r"FOMC",
        r"news (candle|event)",
        r"volatility",
    ],
    
    "Chart Analysis & Price Action": [
        r"gap (close|fill)",
        r"wick",
        r"rejection",
        r"support|resistance",
        r"break(out)?",
        r"bounce",
        r"consolidation",
        r"range (day|bound)",
    ],
    
    "Student Interaction & Q&A": [
        r"question",
        r"how are you doing",
        r"hello everyone",
        r"how was.*session",
        r"homework",
        r"onboarding",
        r"student",
        r"explain",
    ],
    
    "Models & Patterns": [
        r"model (A|B|C|D|E)",
        r"expansion model",
        r"contraction model",
        r"range contraction",
        r"turnaround (Thursday|Monday)",
        r"broken model",
    ],
}


def analyze_transcript(file_path):
    """Analyze a single transcript and identify its topics"""
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()
        
        # Extract metadata
        filename = os.path.basename(file_path)
        
        # Count topic mentions
        topic_scores = defaultdict(int)
        
        for topic, patterns in TOPIC_PATTERNS.items():
            for pattern in patterns:
                matches = len(re.findall(pattern, content, re.IGNORECASE))
                topic_scores[topic] += matches
        
        # Normalize by content length
        total_words = len(content.split())
        normalized_scores = {
            topic: (score / total_words * 1000) if total_words > 0 else 0
            for topic, score in topic_scores.items()
        }
        
        # Get top topics (threshold: normalized score > 0.5)
        top_topics = {
            topic: score 
            for topic, score in normalized_scores.items() 
            if score > 0.5
        }
        
        return {
            'filename': filename,
            'path': file_path,
            'topics': top_topics,
            'word_count': total_words
        }
    
    except Exception as e:
        print(f"Error analyzing {file_path}: {e}")
        return None


def main():
    recordings_dir = Path.home() / "clawd/dr-academy/recordings"
    
    # Find all transcript files
    dr_live_files = list((recordings_dir / "dr-live").glob("*.md"))
    phd_files = list((recordings_dir / "phd").glob("*.md"))
    phd_whisper_files = list((recordings_dir / "phd-whisper").glob("*.md"))
    
    all_files = dr_live_files + phd_files + phd_whisper_files
    
    print(f"Found {len(all_files)} transcripts to analyze...")
    print(f"  - DR-LIVE: {len(dr_live_files)}")
    print(f"  - PhD: {len(phd_files)}")
    print(f"  - PhD-Whisper: {len(phd_whisper_files)}")
    
    # Analyze all transcripts
    results = []
    for i, file_path in enumerate(all_files, 1):
        if i % 50 == 0:
            print(f"  Processed {i}/{len(all_files)}...")
        
        result = analyze_transcript(file_path)
        if result:
            results.append(result)
    
    # Organize by topic
    topic_index = defaultdict(list)
    
    for result in results:
        for topic in result['topics'].keys():
            topic_index[topic].append(result['filename'])
    
    # Generate report
    output_file = recordings_dir.parent / "TOPICS.md"
    
    with open(output_file, 'w') as f:
        f.write("# DR Academy Transcript Topic Index\n\n")
        f.write(f"**Generated:** {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n\n")
        f.write(f"**Total Transcripts Analyzed:** {len(results)}\n\n")
        f.write("---\n\n")
        
        f.write("## Overview\n\n")
        f.write("This index organizes DR Academy transcripts by topic. ")
        f.write("Each transcript may appear under multiple topics.\n\n")
        
        # Topic summary
        f.write("### Topic Distribution\n\n")
        for topic in sorted(topic_index.keys()):
            count = len(topic_index[topic])
            f.write(f"- **{topic}**: {count} transcripts\n")
        
        f.write("\n---\n\n")
        
        # Detailed topic sections
        f.write("## Topics & Transcripts\n\n")
        
        for topic in sorted(topic_index.keys()):
            f.write(f"### {topic}\n\n")
            
            # Add description based on topic
            descriptions = {
                "Live Trading Analysis": "Real-time market analysis and trade commentary during live trading sessions.",
                "Backtesting": "Backtesting exercises, competitions, and historical data analysis.",
                "DR Methodology & Technical Concepts": "Core DR Academy methodology including boxes, lines, limiters, and technical frameworks.",
                "Data Analysis & Statistics": "Statistical analysis, probability calculations, and data-driven decision making.",
                "Entry Models & Strategies": "Specific entry models, setups, and trading strategies.",
                "Risk Management & Trade Execution": "Stop loss placement, position sizing, risk-reward ratios, and trade management.",
                "Performance & Mindset": "Trading psychology, mindset work, habits, and performance coaching.",
                "Technology & Tools": "Platform development, tools, scripts, and technical infrastructure.",
                "Markets & Instruments": "Specific markets traded (CL, ES) and market events (NFP, FOMC).",
                "Chart Analysis & Price Action": "Price action patterns, chart reading, and technical analysis.",
                "Student Interaction & Q&A": "Student questions, discussions, and interactive learning sessions.",
                "Models & Patterns": "Trading models (A/B/C/D/E), expansion/contraction patterns, and recurring market behaviors.",
            }
            
            f.write(f"*{descriptions.get(topic, 'Related transcripts.')}*\n\n")
            
            # List files
            files = sorted(topic_index[topic])
            f.write(f"**{len(files)} transcripts:**\n\n")
            
            # Organize by folder
            dr_live = [fn for fn in files if fn.startswith("DR-LIVE")]
            phd = [fn for fn in files if fn.startswith("PhD") or fn.startswith("DR-PhD")]
            whisper = [fn for fn in files if "phd-group-session-26" in fn.lower()]
            
            if dr_live:
                f.write("**DR-LIVE Sessions:**\n")
                for fn in dr_live[:10]:  # Show first 10
                    f.write(f"- {fn}\n")
                if len(dr_live) > 10:
                    f.write(f"- ... and {len(dr_live) - 10} more\n")
                f.write("\n")
            
            if phd:
                f.write("**PhD Sessions:**\n")
                for fn in phd[:10]:  # Show first 10
                    f.write(f"- {fn}\n")
                if len(phd) > 10:
                    f.write(f"- ... and {len(phd) - 10} more\n")
                f.write("\n")
            
            f.write("\n")
    
    print(f"\n✅ Analysis complete! Report saved to: {output_file}")
    print(f"\nTopic Index Summary:")
    for topic in sorted(topic_index.keys()):
        print(f"  - {topic}: {len(topic_index[topic])} transcripts")


if __name__ == "__main__":
    main()
