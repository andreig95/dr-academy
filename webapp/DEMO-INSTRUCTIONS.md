# 🎬 DR Academy AI Search - Demo Instructions

## Pre-Demo Setup (One-Time)

**⏱️ Allow 30-45 minutes before demo**

### Step 1: Generate Embeddings

```bash
cd ~/clawd/dr-academy/webapp
export OPENAI_API_KEY="your-openai-api-key"
node generate-embeddings.js
```

**Expected:**
- Processing time: 10-30 minutes
- Cost: ~$0.50-$2.00
- Output: `embeddings.json` (150-300MB)
- Progress is saved (safe to interrupt and resume)

### Step 2: Verify Setup

```bash
./test-ai-setup.sh
```

**Should show:**
- ✅ All files found
- ✅ Dependencies installed
- ✅ OPENAI_API_KEY is set
- ✅ embeddings.json exists

---

## Demo Day Setup (5 minutes)

### Terminal 1: Start AI Server

```bash
cd ~/clawd/dr-academy/webapp
export OPENAI_API_KEY="your-openai-api-key"
node ai-server.js
```

**Expected output:**
```
🤖 DR Academy AI Search Server
   http://localhost:3001
   OpenAI: sk-proj-...
```

### Terminal 2: Start Web Server

```bash
cd ~/clawd/dr-academy/webapp
npx serve -l 3000
```

**Expected output:**
```
Serving!
Local: http://localhost:3000
```

### Open in Browser

```
http://localhost:3000/ai-index.html
```

---

## Demo Script

### 1. Show the UI (30 seconds)

**Point out:**
- Clean, dark mode interface
- Natural language search box
- Filters (topic, session type, date range)
- "Ask M7 Anything" placeholder

### 2. First Query - Simple Concept (1 minute)

**Query:** "How do I identify a squeeze model?"

**Narrate:**
1. "I'll type a natural language question"
2. "The AI is now searching 549 transcripts"
3. "It's finding the most relevant segments using semantic search"
4. "And GPT is synthesizing an answer..."

**Show:**
- Loading spinner (2-5 seconds)
- AI answer box appears
- Purple gradient styling
- Clear explanation in M7's teaching style
- Source citations [Source 1], [Source 2], etc.

### 3. Expand Sources (30 seconds)

**Click:** "📚 Sources Used"

**Show:**
- List of 10 source segments
- Each with transcript ID, timestamp, and relevance score
- Actual text excerpts used to generate the answer
- Relevance percentages (e.g., "87.3% match")

### 4. Show Full Transcripts (30 seconds)

**Scroll down** to transcript results

**Point out:**
- Multiple matching transcripts
- Relevance-based sorting
- "View Full Transcript" buttons
- Clickable timestamps

**Click:** "📄 View Full Transcript"

**Show:**
- Expandable full transcript
- All segments with timestamps
- Highlighted search terms

### 5. Second Query - Comparison (1 minute)

**Query:** "What's the difference between ODR and RDR?"

**Narrate:**
- "Let me ask a more complex question that requires comparison"
- "The AI needs to understand both concepts and explain differences"

**Show:**
- AI answer synthesizes from multiple sources
- Compares both concepts
- Cites specific examples from different sessions

### 6. Third Query - Practical Advice (1 minute)

**Query:** "When should I avoid trading on NFP days?"

**Narrate:**
- "Now a practical, risk management question"
- "AI searches for relevant risk management discussions"

**Show:**
- AI provides actionable advice
- References M7's actual teachings
- Multiple sources with timestamps for verification

### 7. Show Filters (30 seconds)

**Demonstrate filters:**
1. Select topic: "Risk Management & Trade Execution"
2. Re-run a query
3. Show filtered results

**Point out:**
- Filters work with AI search
- Can narrow down by session type, date, topic

### 8. Compare with Classic Search (1 minute)

**Open:** `http://localhost:3000/index.html`

**Query:** "squeeze model"

**Point out:**
- Classic search: keyword matching only
- Shows matches but no understanding
- No synthesized answer
- Faster but less intelligent

**Back to AI search**

**Query:** "entry technique"

**Show:**
- AI finds "goldfish entry", "monkey entry", etc.
- Understands semantic meaning
- Doesn't require exact keywords

---

## Key Talking Points

### Technical Highlights

✅ **Natural Language Understanding**
- Ask questions like talking to M7
- No need to guess exact keywords

✅ **Semantic Search**
- Finds concepts, not just words
- "entry technique" → finds all entry models

✅ **AI Answer Generation**
- Synthesizes info from multiple sources
- Explains concepts clearly
- Uses M7's actual teachings

✅ **Source Citations**
- Every answer is verifiable
- Links to specific transcripts + timestamps
- Relevance scoring

✅ **Production Ready**
- Clean, dark mode UI
- Fast responses (2-5 seconds)
- Error handling
- Original search still available

### Business Value

💰 **Cost Effective**
- $1-2 one-time setup
- ~$0.01 per query
- Much cheaper than human support

📚 **Knowledge Access**
- 549 transcripts instantly searchable
- Students can self-serve answers
- 24/7 availability

🎓 **Learning Experience**
- Like asking M7 directly
- Clear explanations
- Multiple examples from real sessions

⚡ **Time Saving**
- No manual searching through transcripts
- Instant answers to common questions
- Reduces repetitive Q&A

---

## Demo Questions & Answers

**Q: How accurate are the answers?**
A: Answers are based strictly on actual transcript content. GPT synthesizes but doesn't invent. Always citable to source.

**Q: What if the AI doesn't know the answer?**
A: It will say "The sources don't contain enough information" and show what it found.

**Q: Can students use this directly?**
A: Yes! Just need to host it and provide access. No training required.

**Q: What about costs?**
A: ~$0.01 per query. For 100 students doing 10 queries/day = ~$30/month. Very affordable.

**Q: How do you keep it updated?**
A: When new transcripts are added, re-run `node generate-embeddings.js`. Takes 10-30 min.

**Q: What if OpenAI goes down?**
A: Classic search (index.html) still works. Good fallback.

---

## Backup Demo (If OpenAI API Fails)

**Show:**
1. The UI and interface design
2. Code structure in `ai-server.js`
3. Example embeddings in `embeddings.json`
4. Classic search as fallback

**Explain:**
- "This is how it works normally" (show screenshots)
- "The architecture is..." (explain flow)
- "Fallback to classic search works offline"

---

## After Demo

### Next Steps for Production

1. **Host the servers**
   - Deploy `ai-server.js` to cloud (Heroku, Railway, etc.)
   - Serve `ai-index.html` via CDN or static host

2. **Monitor costs**
   - Set up OpenAI usage alerts
   - Track query patterns

3. **Gather feedback**
   - Which queries are most common?
   - Is answer quality good?
   - Any missing topics?

4. **Iterate**
   - Fine-tune prompts
   - Adjust number of sources
   - Add caching for popular queries

### Resources to Share

- **AI-README.md** - Overview and quick start
- **QUICK-START.md** - Command reference
- **AI-SETUP.md** - Detailed setup guide
- **UPGRADE-SUMMARY.md** - Technical details

---

## Troubleshooting During Demo

### "Cannot connect to AI server"

```bash
# Check if ai-server.js is running
ps aux | grep "node ai-server"

# If not, start it
export OPENAI_API_KEY="..."
node ai-server.js
```

### "Search is slow"

Normal! AI search takes 2-5 seconds due to:
- OpenAI API latency
- Embedding generation
- GPT answer synthesis

**Show classic search** as comparison (instant).

### "API error"

Check:
```bash
# API key is set
echo $OPENAI_API_KEY

# Server logs
tail -f ai-server.log
```

**Have classic search ready** as backup!

---

## Success Metrics

What makes this demo successful:

✅ AI answer box loads and shows synthesized response
✅ Source citations are visible and expandable
✅ Semantic search finds relevant content
✅ Filters work correctly
✅ Full transcripts are viewable
✅ Demo questions elicit good responses
✅ Audience understands the value

---

**Good luck with the demo!** 🚀

