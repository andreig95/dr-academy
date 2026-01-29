# 🤖 DR Academy AI-Powered Search

**Ask M7 anything** — Get AI-generated answers from 549 trading transcripts with semantic search and source citations.

---

## ✨ What's New

### AI Features

- 🧠 **Natural Language Queries** — Ask questions like "How do I identify a squeeze model?"
- 🤖 **AI-Generated Answers** — GPT synthesizes answers from M7's actual teachings
- 🔍 **Semantic Search** — Find concepts without exact keywords
- 📚 **Source Citations** — Every answer links to specific transcripts with timestamps
- 📊 **Relevance Scores** — See how well each source matches your query

### Example Queries

```
How do I identify a squeeze model?
→ AI finds relevant segments about squeeze models
→ Synthesizes a clear explanation
→ Cites specific sessions with timestamps

What's the difference between ODR and RDR?
→ Finds discussions about both concepts
→ Compares and contrasts based on M7's teachings
→ Shows relevant excerpts

When should I avoid trading on NFP days?
→ Finds risk management discussions
→ Explains reasoning from multiple sessions
→ Links to M7's specific advice
```

---

## 🚀 Quick Start

### Prerequisites

- Node.js (already installed ✅)
- OpenAI API key ([Get one here](https://platform.openai.com/api-keys))
- ~$1-2 for one-time embeddings generation
- ~$0.01 per search query

### Installation

```bash
cd ~/clawd/dr-academy/webapp

# 1. Install dependencies
npm install

# 2. Set your OpenAI API key
export OPENAI_API_KEY="sk-..."

# 3. Generate embeddings (one-time, 10-30 min, ~$1-2)
node generate-embeddings.js

# 4. Start the AI server
node ai-server.js
```

In a separate terminal:

```bash
# 5. Start web server
npx serve -l 3000

# 6. Open in browser
open http://localhost:3000/ai-index.html
```

**Done!** Try asking a question.

---

## 📁 Files Overview

### New AI Files

| File | Purpose |
|------|---------|
| `ai-index.html` | AI search UI with answer box |
| `ai-app.js` | Frontend logic for AI search |
| `ai-server.js` | Express backend (handles OpenAI API) |
| `generate-embeddings.js` | Creates embeddings for all transcripts |
| `embeddings.json` | Generated embeddings (150-300MB, gitignored) |

### Documentation

| File | Description |
|------|-------------|
| `AI-README.md` | This file - overview and quick start |
| `QUICK-START.md` | Command reference card |
| `AI-SETUP.md` | Detailed setup instructions |
| `UPGRADE-SUMMARY.md` | Technical details and architecture |
| `test-ai-setup.sh` | Setup verification script |

### Original Files (Still Work!)

| File | Purpose |
|------|---------|
| `index.html` | Classic keyword search |
| `app.js` | Classic search frontend |
| `search-index.json` | Transcript index |

---

## 🎯 How It Works

```
┌─────────────────────────────────────────────────────────┐
│  User asks: "How do I identify a squeeze model?"        │
└─────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────┐
│  Query → OpenAI Embeddings API                          │
│  "How do I..." → [0.023, -0.045, ...] (1536 numbers)   │
└─────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────┐
│  Compare with all transcript embeddings                 │
│  Find top 10 most similar segments (cosine similarity)  │
└─────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────┐
│  Send top segments to GPT-4                             │
│  Prompt: "Answer this question using these excerpts"   │
└─────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────┐
│  GPT generates answer with source citations            │
│  "A squeeze model is... [Source 1] [Source 2]"         │
└─────────────────────────────────────────────────────────┘
                           ↓
┌─────────────────────────────────────────────────────────┐
│  Display AI answer + transcript excerpts               │
│  Beautiful UI with dark mode and gradients             │
└─────────────────────────────────────────────────────────┘
```

---

## 💡 Usage Tips

### When to Use AI Search
- ✅ Conceptual questions ("How does X work?")
- ✅ Learning strategies ("Explain the goldfish entry")
- ✅ Comparing concepts ("ODR vs RDR")
- ✅ Finding best practices ("When to avoid trading?")

### When to Use Classic Search
- ✅ Exact keyword lookups
- ✅ Quick searches (faster)
- ✅ Offline access
- ✅ No API costs

### Query Examples

**Good AI queries:**
```
How do I manage risk in volatile markets?
What's the best entry technique for beginners?
Explain the relationship between ODR and price action
When should I take profit on a winning trade?
```

**Better as classic search:**
```
goldfish entry
NFP calendar
backtesting results
specific timestamps
```

---

## 📊 Performance & Costs

### Speed
- **Classic search**: <100ms (instant)
- **AI search**: 2-5 seconds (includes API calls)

### Costs

**One-time setup:**
- Embedding generation: **$0.50-$2.00**
- Time: 10-30 minutes
- Frequency: Only when new transcripts added

**Per query:**
- Embedding: $0.0001
- GPT completion: $0.001-0.01
- **Total: ~$0.01 per search**

**Monthly estimates:**
- 10 queries/day: ~$3/month
- 100 queries/day: ~$30/month
- 500 queries/day: ~$150/month

**Monitor usage:** https://platform.openai.com/usage

---

## 🔧 Configuration

### Change Models

Edit `ai-server.js`:

```javascript
// Embeddings (cheaper = text-embedding-3-small, better = 3-large)
model: 'text-embedding-3-small',

// Completions (cheaper = gpt-4o-mini, better = gpt-4o)
model: 'gpt-4o-mini',
```

### Adjust Search

```javascript
// Number of segments for answer generation
const topSegments = results.slice(0, 10);  // Default: 10

// Number of transcripts displayed
results.slice(0, 30).forEach(...)  // Default: 30
```

### Customize Prompt

Change the GPT prompt in `ai-server.js` to adjust tone, format, or focus.

---

## 🐛 Troubleshooting

### "Cannot connect to AI server"
```bash
# Start the AI server
export OPENAI_API_KEY="sk-..."
node ai-server.js
```

### "embeddings.json not found"
```bash
# Generate embeddings first (one-time)
export OPENAI_API_KEY="sk-..."
node generate-embeddings.js
```

### "OpenAI API error: 401"
```bash
# Check your API key
echo $OPENAI_API_KEY
# Should start with: sk-

# Get a new key at:
# https://platform.openai.com/api-keys
```

### "Rate limit exceeded"
Wait 60 seconds, or increase `RATE_LIMIT_DELAY` in `generate-embeddings.js`

### Run Setup Test
```bash
./test-ai-setup.sh
# Shows what's working and what needs fixing
```

---

## 📖 Full Documentation

- **Quick commands**: `QUICK-START.md`
- **Setup guide**: `AI-SETUP.md`
- **Technical details**: `UPGRADE-SUMMARY.md`
- **Test setup**: `./test-ai-setup.sh`

---

## 🎬 Demo Checklist

Before demoing to users:

- [ ] Generate embeddings (`node generate-embeddings.js`)
- [ ] Start AI server (`node ai-server.js`)
- [ ] Start web server (`npx serve -l 3000`)
- [ ] Test example queries in browser
- [ ] Verify AI answer box shows
- [ ] Check source citations work
- [ ] Monitor API costs on OpenAI dashboard

---

## 🚦 What's Next

### After Setup

1. **Generate embeddings** (one-time, ~30 min)
2. **Start servers** (AI backend + web frontend)
3. **Test queries** to verify it works
4. **Monitor costs** on OpenAI dashboard
5. **Add more transcripts** → regenerate embeddings

### Future Enhancements

- [ ] Caching for common queries
- [ ] Streaming GPT responses
- [ ] Follow-up questions with context
- [ ] Voice search
- [ ] Export answers to notes
- [ ] User feedback on answer quality
- [ ] Analytics dashboard

---

## ❓ FAQ

**Q: Do I need to regenerate embeddings when I add transcripts?**
A: Yes, run `node generate-embeddings.js` again after updating `search-index.json`

**Q: Can I use this offline?**
A: No, AI search requires OpenAI API. Use classic search (`index.html`) for offline.

**Q: How much does this cost?**
A: ~$1-2 one-time setup + ~$0.01 per query. See "Performance & Costs" section.

**Q: Can I use a different AI model?**
A: Yes! Edit `ai-server.js` to change models. See "Configuration" section.

**Q: Is the classic search still available?**
A: Yes! Open `index.html` for the original keyword search.

**Q: How accurate are the AI answers?**
A: They're based on actual transcript content, but always verify critical info.

---

## 📞 Support

**Setup issues?**
```bash
./test-ai-setup.sh  # Run diagnostic
```

**Need help?**
- Check `AI-SETUP.md` for detailed instructions
- Review `UPGRADE-SUMMARY.md` for technical details
- Run test script to verify setup

---

## 🎉 Ready to Demo!

All code is production-ready. Just:

1. Set `OPENAI_API_KEY`
2. Run `node generate-embeddings.js` (one-time)
3. Run `node ai-server.js`
4. Open `ai-index.html` in browser
5. Ask M7 anything!

**Enjoy AI-powered search!** 🚀
