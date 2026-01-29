# DR Academy AI Search - Quick Start

## 🚀 5-Minute Setup

### 1. Set API Key
```bash
export OPENAI_API_KEY="sk-..."
```

### 2. Generate Embeddings (one-time, ~10-30 min)
```bash
cd ~/clawd/dr-academy/webapp
node generate-embeddings.js
```

**⏳ Wait for completion.** Progress is saved - safe to interrupt and resume.

### 3. Start AI Server
```bash
# Terminal 1
node ai-server.js
```

### 4. Start Web Server
```bash
# Terminal 2
npx serve -l 3000
```

### 5. Open in Browser
```
http://localhost:3000/ai-index.html
```

---

## 💡 Example Queries

Try these to test the AI search:

```
How do I identify a squeeze model?
What's the difference between ODR and RDR?
When should I avoid trading on NFP days?
Explain the goldfish entry technique
What are the best risk management practices?
How do I backtest my strategy?
```

---

## 📋 Common Commands

### Generate Embeddings
```bash
export OPENAI_API_KEY="sk-..."
node generate-embeddings.js
```

### Start AI Server
```bash
export OPENAI_API_KEY="sk-..."
node ai-server.js
```

### Start Web Server
```bash
npx serve -l 3000
# or
python3 -m http.server 3000
```

### Check Setup
```bash
./test-ai-setup.sh
```

### View Logs
```bash
# If running in background
tail -f ai-server.log
```

---

## 🐛 Troubleshooting

### "Cannot connect to AI server"
```bash
# Make sure ai-server.js is running
node ai-server.js
```

### "OpenAI API error"
```bash
# Check your API key
echo $OPENAI_API_KEY
# Should start with sk-
```

### "embeddings.json not found"
```bash
# Generate embeddings first
node generate-embeddings.js
```

---

## 📖 Full Documentation

- **Setup Guide**: `AI-SETUP.md`
- **Technical Summary**: `UPGRADE-SUMMARY.md`
- **Original Search**: `index.html` (still works)

---

## 💰 Cost Estimate

- **One-time setup**: ~$0.50-$2.00 (embeddings)
- **Per query**: ~$0.01
- **Monthly** (100 queries/day): ~$30

Monitor usage: https://platform.openai.com/usage

---

## 🎯 Quick Tips

1. **Use classic search** (`index.html`) for exact keywords
2. **Use AI search** (`ai-index.html`) for questions
3. **Check AI-SETUP.md** for detailed instructions
4. **Monitor API costs** on OpenAI dashboard
5. **Regenerate embeddings** when adding new transcripts

---

**Need help?** Check `AI-SETUP.md` or run `./test-ai-setup.sh`
