#!/usr/bin/env node
/**
 * DR Academy AI-Powered Search Server
 * Semantic search with GPT-generated answers
 */

const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3001;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

if (!OPENAI_API_KEY) {
  console.error('❌ OPENAI_API_KEY environment variable not set');
  process.exit(1);
}

// Load index and embeddings
const INDEX_FILE = path.join(__dirname, 'search-index.json');
const EMBEDDINGS_FILE = path.join(__dirname, 'embeddings.json');

let index = null;
let embeddings = null;

function loadData() {
  if (!fs.existsSync(INDEX_FILE)) {
    console.error('❌ search-index.json not found');
    return false;
  }
  
  if (!fs.existsSync(EMBEDDINGS_FILE)) {
    console.error('❌ embeddings.json not found. Run: node generate-embeddings.js');
    return false;
  }
  
  console.log('📚 Loading index...');
  index = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'));
  
  console.log('🧠 Loading embeddings...');
  embeddings = JSON.parse(fs.readFileSync(EMBEDDINGS_FILE, 'utf8'));
  
  console.log(`✅ Loaded ${index.length} transcripts with ${embeddings.segments.length} embedded segments`);
  return true;
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Helper: Cosine similarity
function cosineSimilarity(a, b) {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

// Helper: Get embedding from OpenAI
async function getEmbedding(text) {
  const response = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: 'text-embedding-3-small',
      input: text
    })
  });
  
  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.statusText}`);
  }
  
  const data = await response.json();
  return data.data[0].embedding;
}

// Helper: Generate answer with GPT
async function generateAnswer(query, relevantSegments) {
  const context = relevantSegments.map((seg, idx) => {
    return `[Source ${idx + 1}: ${seg.transcriptId} @ ${seg.timestamp}]\n${seg.text}`;
  }).join('\n\n');
  
  const prompt = `You are M7, a professional trading educator from DR Academy. A student asks:

"${query}"

Here are relevant excerpts from your teaching sessions:

${context}

Provide a clear, direct answer based on your actual teachings above. If the question asks about methodology, strategies, or concepts:
- Explain the concept clearly
- Reference specific techniques you teach
- Cite sources with [Source X] notation
- Stay true to the DR methodology

If the sources don't contain enough information, say so honestly.

Answer:`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are M7, a professional trading educator. Answer based strictly on the provided transcript excerpts.' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.7,
      max_tokens: 500
    })
  });
  
  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.statusText}`);
  }
  
  const data = await response.json();
  return data.choices[0].message.content;
}

// API: AI Search
app.post('/api/ai-search', async (req, res) => {
  try {
    const { query, filters = {} } = req.body;
    
    if (!query || query.trim().length === 0) {
      return res.status(400).json({ error: 'Query is required' });
    }
    
    console.log(`🔍 AI Search: "${query}"`);
    
    // 1. Get query embedding
    const queryEmbedding = await getEmbedding(query);
    
    // 2. Find similar segments
    let results = embeddings.segments.map((seg, idx) => ({
      ...seg,
      similarity: cosineSimilarity(queryEmbedding, seg.embedding)
    }));
    
    // Apply filters
    if (filters.topic) {
      results = results.filter(r => {
        const transcript = index.find(t => t.id === r.transcriptId);
        return transcript && transcript.topics.includes(filters.topic);
      });
    }
    
    if (filters.sessionType) {
      results = results.filter(r => {
        const transcript = index.find(t => t.id === r.transcriptId);
        return transcript && transcript.sessionType === filters.sessionType;
      });
    }
    
    if (filters.dateFrom) {
      results = results.filter(r => {
        const transcript = index.find(t => t.id === r.transcriptId);
        return transcript && transcript.date >= filters.dateFrom;
      });
    }
    
    if (filters.dateTo) {
      results = results.filter(r => {
        const transcript = index.find(t => t.id === r.transcriptId);
        return transcript && transcript.date <= filters.dateTo;
      });
    }
    
    // Sort by similarity
    results.sort((a, b) => b.similarity - a.similarity);
    
    // Take top 10 for answer generation
    const topSegments = results.slice(0, 10);
    
    // 3. Generate AI answer
    const answer = await generateAnswer(query, topSegments);
    
    // 4. Group by transcript for display
    const transcriptMap = new Map();
    
    results.slice(0, 30).forEach(seg => {
      if (!transcriptMap.has(seg.transcriptId)) {
        const transcript = index.find(t => t.id === seg.transcriptId);
        if (transcript) {
          transcriptMap.set(seg.transcriptId, {
            ...transcript,
            matches: []
          });
        }
      }
      
      const transcriptData = transcriptMap.get(seg.transcriptId);
      if (transcriptData) {
        transcriptData.matches.push({
          timestamp: seg.timestamp,
          text: seg.text,
          similarity: seg.similarity
        });
      }
    });
    
    const transcripts = Array.from(transcriptMap.values()).map(t => ({
      ...t,
      matchCount: t.matches.length,
      maxSimilarity: Math.max(...t.matches.map(m => m.similarity))
    }));
    
    res.json({
      query,
      answer,
      sources: topSegments.map((seg, idx) => ({
        id: idx + 1,
        transcriptId: seg.transcriptId,
        timestamp: seg.timestamp,
        text: seg.text.substring(0, 200) + (seg.text.length > 200 ? '...' : ''),
        similarity: seg.similarity
      })),
      transcripts,
      totalResults: transcripts.length
    });
    
  } catch (error) {
    console.error('❌ AI Search error:', error);
    res.status(500).json({ error: error.message });
  }
});

// API: Classic search (fallback)
app.get('/api/search', (req, res) => {
  const query = req.query.q || '';
  if (!query) {
    return res.json({ results: [] });
  }
  
  const searchLower = query.toLowerCase();
  const results = [];
  
  index.forEach(transcript => {
    const matches = transcript.segments.filter(seg => 
      seg.text.toLowerCase().includes(searchLower)
    );
    
    if (matches.length > 0) {
      results.push({
        ...transcript,
        matches: matches.slice(0, 5),
        matchCount: matches.length
      });
    }
  });
  
  results.sort((a, b) => b.matchCount - a.matchCount);
  res.json({ results: results.slice(0, 20) });
});

// API: Stats
app.get('/api/stats', (req, res) => {
  res.json({
    totalTranscripts: index.length,
    totalSegments: embeddings.segments.length,
    embeddingModel: embeddings.model,
    buildDate: embeddings.buildDate
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', hasOpenAI: !!OPENAI_API_KEY });
});

// Start server
if (!loadData()) {
  console.error('❌ Failed to load data');
  process.exit(1);
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🤖 DR Academy AI Search Server`);
  console.log(`   http://localhost:${PORT}`);
  console.log(`   OpenAI: ${OPENAI_API_KEY.substring(0, 8)}...`);
  console.log('');
});
