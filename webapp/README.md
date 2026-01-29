# 🎓 DR Academy Search Webapp

Fast, powerful search tool for DR Academy transcripts (549 sessions from 2023-2025).

## Features

✅ **Full-text search** across 549 transcripts (~124MB of content)  
✅ **Instant results** with pre-built search index  
✅ **Context highlighting** shows matches with surrounding text  
✅ **Multi-filter support** (topics, dates, session types)  
✅ **Expandable transcripts** view full sessions inline  
✅ **Dark mode UI** clean, modern interface  
✅ **Responsive design** works on desktop and mobile  

## Quick Start

### Option 1: Simple (No Server Required)

Just open `index.html` directly in your browser:

```bash
open ~/clawd/dr-academy/webapp/index.html
# or
firefox ~/clawd/dr-academy/webapp/index.html
```

**Note:** Some browsers (Chrome) may block loading `search-index.json` due to CORS when opening files directly. Use Option 2 for Chrome.

### Option 2: Local Server (Recommended for Chrome)

```bash
cd ~/clawd/dr-academy/webapp
python3 -m http.server 8000
```

Then open: http://localhost:8000

### Option 3: Using npm (if you have Node.js)

```bash
cd ~/clawd/dr-academy/webapp
npm install
npm start
```

Opens automatically at http://localhost:3000

## Search Tips

### Basic Search
- **Single term:** `goldfish` → finds all mentions
- **Multiple terms:** `goldfish entry RBC` → finds transcripts with ALL terms
- **Phrases:** Search for individual words (phrase matching coming soon)

### Example Searches

**Learn specific concepts:**
- `upside expansion model`
- `box reversal entry`
- `limiter imbalance`
- `trumpet squeeze`

**Find trading examples:**
- `crude light trade`
- `ES downside`
- `NFP setup`

**Student questions:**
- `question about stops`
- `how to determine risk`
- `when to take profit`

**Performance/mindset:**
- `Luis performance`
- `cold shower discipline`
- `trading psychology`

### Filters

**Topic Filter:**
- Use to narrow down by category (e.g., "Backtesting", "Entry Models")
- Topics are from the official TOPICS.md categorization

**Session Type:**
- `DR-LIVE` (373 sessions) — Real-time trading, Q&A, backtesting competitions
- `PhD` (175 sessions) — Advanced analysis, chart reviews, deep dives

**Date Range:**
- Filter by specific time periods
- Useful for tracking evolution (2023 foundations → 2025 advanced concepts)

## Project Structure

```
webapp/
├── index.html           # Main HTML interface
├── app.js               # Search and UI logic
├── search-index.json    # Pre-built index (124MB)
├── build-index.js       # Index builder (regenerate if needed)
├── package.json         # npm config (optional)
└── README.md           # This file
```

## Rebuilding the Index

If transcripts are updated:

```bash
cd ~/clawd/dr-academy/webapp
node build-index.js
```

This re-scans `../recordings/` and rebuilds `search-index.json`.

**Requirements:**
- Node.js installed
- Transcripts in `~/clawd/dr-academy/recordings/`
- TOPICS.md in `~/clawd/dr-academy/`

## Technical Details

### Index Structure

Each transcript entry contains:
- **Metadata:** filename, date, session type, topics
- **Segments:** timestamped text blocks
- **Full text:** searchable content

### Search Algorithm

1. **Filter phase:** Apply topic/date/session filters
2. **Search phase:** Find all matching segments
3. **Context phase:** Include surrounding segments
4. **Ranking phase:** Sort by match count

### Performance

- **Index size:** 124MB (compressed JSON)
- **Load time:** ~2-3 seconds on first load
- **Search speed:** <100ms for most queries
- **Memory usage:** ~200MB in browser

## Keyboard Shortcuts

- **Focus search:** Just start typing (autofocus enabled)
- **Expand transcript:** Click "View Full Transcript" button

## Browser Compatibility

✅ Chrome 90+  
✅ Firefox 88+  
✅ Safari 14+  
✅ Edge 90+  

## DR Academy Content Overview

### By Year
- **2023:** Foundation (June-Dec) — 153 sessions
- **2024:** Expansion (Jan-Dec) — 307 sessions  
- **2025:** Refinement (Jan+) — 89 sessions

### By Type
- **DR-LIVE:** 373 sessions (real-time trading)
- **PhD:** 175 sessions (advanced analysis)
- **PhD-Whisper:** 1 session (transcribed via Whisper)

### Top Topics
1. Live Trading Analysis (549/549 — 100%)
2. Data Analysis & Statistics (549/549 — 100%)
3. DR Methodology (542/549 — 99%)
4. Risk Management (513/549 — 93%)
5. Chart Analysis (512/549 — 93%)

## Terminology Quick Reference

**Core Concepts:**
- DR/ODR/RDR/ADR/IDR = Various defining ranges
- M7 Box = Specific trading setup
- Goldfish = Entry pattern
- RBC = Range Break Continuation
- Limiter = Price constraint level
- Imbalance = Volume/price gap

**Markets:**
- ES = E-mini S&P 500
- CL = Crude Light/Oil
- NQ = NASDAQ futures

**People:**
- M7/Master = Primary instructor
- Luis = Performance coach
- Megan/Maggie = Co-instructor

For more terminology, see: `~/clawd/dr-academy/QUICK_REFERENCE.md`

## Troubleshooting

### Search index not loading

**Problem:** Browser shows "Failed to load search index"

**Solutions:**
1. Use a local server (Option 2 or 3 above)
2. Check browser console for CORS errors
3. Verify `search-index.json` exists and is readable
4. Try a different browser

### Search is slow

**Problem:** Takes >2 seconds to show results

**Solutions:**
1. Clear browser cache and reload
2. Close other browser tabs
3. Use more specific search terms
4. Try filtering by topic/date first

### Can't find specific content

**Problem:** Know something exists but search doesn't find it

**Solutions:**
1. Try different search terms (synonyms)
2. Remove filters (may be filtered out)
3. Check spelling
4. Search for parts of phrases, not exact phrases

### Transcript won't expand

**Problem:** "View Full Transcript" button doesn't work

**Solution:** Check browser console for JavaScript errors. Hard refresh the page (Cmd+Shift+R).

## Future Enhancements

Potential improvements:
- [ ] Phrase search with quotes
- [ ] Regular expression support
- [ ] Export search results to PDF/CSV
- [ ] Bookmarking/favorites
- [ ] Search history
- [ ] Fuzzy matching (typo tolerance)
- [ ] Topic co-occurrence visualization
- [ ] Timeline view of concepts
- [ ] Direct links to specific timestamps

## Feedback & Issues

Found a bug or have a suggestion? Update this README or contact the development team.

---

**Built:** January 2026  
**Transcripts:** 549 sessions (June 2023 - January 2026)  
**Index Size:** 123.79 MB  
**Total Segments:** ~293,000 timestamped text blocks  

🚀 **Happy Searching!**
