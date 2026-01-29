#!/usr/bin/env node
/**
 * DR Academy Smart AI Search Server
 * Uses keyword search + GPT for AI-generated answers (no embeddings needed)
 */

const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

const PORT = process.env.PORT || 3001;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

if (!OPENAI_API_KEY) {
  console.error('❌ OPENAI_API_KEY not set');
  process.exit(1);
}

// Load search index
const INDEX_FILE = path.join(__dirname, 'search-index.json');
let index = null;

function loadIndex() {
  console.log('📚 Loading search index...');
  const data = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'));
  index = Array.isArray(data) ? data : data.transcripts;
  console.log(`   Loaded ${index.length} transcripts`);
}

// Keyword search function
function keywordSearch(query, limit = 20) {
  const terms = query.toLowerCase().split(/\s+/).filter(t => t.length > 2);
  const results = [];
  
  for (const transcript of index) {
    const content = transcript.segments.map(s => s.text).join(' ').toLowerCase();
    const matches = terms.filter(term => content.includes(term));
    
    if (matches.length > 0) {
      // Find relevant segments
      const relevantSegments = [];
      for (let i = 0; i < transcript.segments.length; i++) {
        const seg = transcript.segments[i];
        const segLower = seg.text.toLowerCase();
        if (terms.some(t => segLower.includes(t))) {
          // Get context (2 before, 2 after)
          const start = Math.max(0, i - 2);
          const end = Math.min(transcript.segments.length, i + 3);
          const context = transcript.segments.slice(start, end)
            .map(s => `[${s.timestamp}] ${s.text}`).join('\n');
          relevantSegments.push({ index: i, segment: seg, context });
        }
      }
      
      results.push({
        title: transcript.title,
        date: transcript.date,
        type: transcript.type,
        url: transcript.url,
        score: matches.length / terms.length,
        matchedTerms: matches,
        relevantSegments: relevantSegments.slice(0, 5)
      });
    }
  }
  
  return results
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

// Generate AI answer using GPT
async function generateAnswer(query, searchResults) {
  const context = searchResults.slice(0, 5).map(r => {
    const segments = r.relevantSegments.map(s => s.context).join('\n---\n');
    return `### ${r.title} (${r.date})\n${segments}`;
  }).join('\n\n');
  
  const systemPrompt = `You are an expert on the DR (Defining Range) trading methodology taught by M7 at DR Academy. 
Answer questions based ONLY on the provided transcript excerpts. 
Be specific, cite timestamps when relevant, and explain concepts clearly.
If the excerpts don't contain enough info to answer, say so.
Keep answers concise but complete.`;

  const userPrompt = `Question: ${query}

Relevant transcript excerpts:
${context}

Please answer the question based on these excerpts from M7's teachings:`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      max_tokens: 1000,
      temperature: 0.3
    })
  });
  
  const data = await response.json();
  return data.choices?.[0]?.message?.content || 'Unable to generate answer.';
}

// API endpoint
app.post('/api/search', async (req, res) => {
  const { query } = req.body;
  
  if (!query || query.trim().length < 2) {
    return res.json({ error: 'Query too short' });
  }
  
  console.log(`🔍 Search: "${query}"`);
  
  // Get keyword search results
  const results = keywordSearch(query);
  
  if (results.length === 0) {
    return res.json({ 
      answer: "No matching content found in the transcripts.",
      results: [] 
    });
  }
  
  // Generate AI answer
  try {
    const answer = await generateAnswer(query, results);
    console.log(`✅ Generated answer (${answer.length} chars)`);
    res.json({ answer, results });
  } catch (err) {
    console.error('❌ GPT error:', err.message);
    res.json({ 
      answer: "Error generating AI answer. See search results below.",
      results,
      error: err.message 
    });
  }
});

// Serve AI interface
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'smart-ai.html'));
});

loadIndex();
app.listen(PORT, () => {
  console.log(`🚀 DR Academy AI Search running at http://localhost:${PORT}`);
});
