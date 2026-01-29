#!/bin/bash
# Test script to verify AI search setup

echo "🧪 DR Academy AI Search - Setup Test"
echo "====================================="
echo ""

# Check for required files
echo "📋 Checking files..."

if [ ! -f "search-index.json" ]; then
  echo "❌ search-index.json not found"
  echo "   Run: node build-index.js"
  exit 1
fi
echo "✅ search-index.json found"

if [ ! -f "ai-server.js" ]; then
  echo "❌ ai-server.js not found"
  exit 1
fi
echo "✅ ai-server.js found"

if [ ! -f "ai-index.html" ]; then
  echo "❌ ai-index.html not found"
  exit 1
fi
echo "✅ ai-index.html found"

if [ ! -f "generate-embeddings.js" ]; then
  echo "❌ generate-embeddings.js not found"
  exit 1
fi
echo "✅ generate-embeddings.js found"

echo ""
echo "📦 Checking dependencies..."

if ! command -v node &> /dev/null; then
  echo "❌ Node.js not found"
  exit 1
fi
echo "✅ Node.js installed: $(node --version)"

if ! command -v npm &> /dev/null; then
  echo "❌ npm not found"
  exit 1
fi
echo "✅ npm installed: $(npm --version)"

if [ ! -d "node_modules" ]; then
  echo "⚠️  node_modules not found"
  echo "   Run: npm install"
  exit 1
fi
echo "✅ node_modules found"

echo ""
echo "🔑 Checking environment..."

if [ -z "$OPENAI_API_KEY" ]; then
  echo "⚠️  OPENAI_API_KEY not set"
  echo "   Set with: export OPENAI_API_KEY='sk-...'"
  echo ""
  echo "   You'll need this to:"
  echo "   - Generate embeddings"
  echo "   - Run the AI server"
else
  echo "✅ OPENAI_API_KEY is set (${OPENAI_API_KEY:0:8}...)"
fi

echo ""
echo "📊 Checking embeddings..."

if [ ! -f "embeddings.json" ]; then
  echo "⚠️  embeddings.json not found"
  echo "   This is normal for first-time setup"
  echo ""
  echo "   To generate embeddings:"
  echo "   1. Set OPENAI_API_KEY (see above)"
  echo "   2. Run: node generate-embeddings.js"
  echo "   3. Wait 10-30 minutes (progress is saved)"
  echo "   4. Cost: ~\$0.50-\$2.00 in OpenAI credits"
else
  EMBEDDINGS_SIZE=$(du -h embeddings.json | cut -f1)
  EMBEDDINGS_COUNT=$(node -e "const e = require('./embeddings.json'); console.log(e.segments.length)")
  echo "✅ embeddings.json found"
  echo "   Size: $EMBEDDINGS_SIZE"
  echo "   Segments: $EMBEDDINGS_COUNT"
fi

echo ""
echo "🎯 Next steps:"
echo ""

if [ ! -f "embeddings.json" ]; then
  echo "1. Set your OpenAI API key:"
  echo "   export OPENAI_API_KEY='sk-...'"
  echo ""
  echo "2. Generate embeddings (one-time, ~10-30 min):"
  echo "   node generate-embeddings.js"
  echo ""
fi

echo "3. Start the AI server:"
echo "   node ai-server.js"
echo ""
echo "4. In another terminal, start the web server:"
echo "   npx serve -l 3000"
echo ""
echo "5. Open in browser:"
echo "   http://localhost:3000/ai-index.html"
echo ""

echo "📖 Full setup guide: AI-SETUP.md"
echo ""
