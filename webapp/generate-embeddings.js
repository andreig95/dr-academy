#!/usr/bin/env node
/**
 * Generate embeddings for all transcript segments
 * Uses OpenAI text-embedding-3-small
 */

const fs = require('fs');
const path = require('path');

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const INDEX_FILE = path.join(__dirname, 'search-index.json');
const OUTPUT_FILE = path.join(__dirname, 'embeddings.json');
const BATCH_SIZE = 100; // OpenAI allows up to 2048 inputs per request
const RATE_LIMIT_DELAY = 1000; // 1 second between batches

if (!OPENAI_API_KEY) {
  console.error('❌ OPENAI_API_KEY environment variable not set');
  process.exit(1);
}

async function getEmbeddings(texts) {
  const response = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: 'text-embedding-3-small',
      input: texts
    })
  });
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenAI API error: ${response.status} ${error}`);
  }
  
  const data = await response.json();
  return data.data.map(d => d.embedding);
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
  console.log('📚 Loading search index...');
  
  if (!fs.existsSync(INDEX_FILE)) {
    console.error('❌ search-index.json not found');
    process.exit(1);
  }
  
  const index = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'));
  console.log(`   Loaded ${index.length} transcripts`);
  
  // Collect all segments with metadata
  console.log('📝 Collecting segments...');
  const allSegments = [];
  
  index.forEach(transcript => {
    transcript.segments.forEach((segment, idx) => {
      // Skip very short segments (likely artifacts)
      if (segment.text.length < 20) return;
      
      allSegments.push({
        transcriptId: transcript.id,
        sessionType: transcript.sessionType,
        date: transcript.date,
        timestamp: segment.timestamp,
        text: segment.text,
        segmentIndex: idx
      });
    });
  });
  
  console.log(`   Found ${allSegments.length} segments to embed`);
  
  // Check if we have a partial save
  let startIndex = 0;
  let embeddings = {
    model: 'text-embedding-3-small',
    buildDate: new Date().toISOString(),
    segments: []
  };
  
  if (fs.existsSync(OUTPUT_FILE)) {
    console.log('📂 Found existing embeddings file');
    const existing = JSON.parse(fs.readFileSync(OUTPUT_FILE, 'utf8'));
    embeddings = existing;
    startIndex = existing.segments.length;
    console.log(`   Resuming from segment ${startIndex}`);
  }
  
  // Generate embeddings in batches
  console.log('🧠 Generating embeddings...');
  const totalBatches = Math.ceil((allSegments.length - startIndex) / BATCH_SIZE);
  
  for (let i = startIndex; i < allSegments.length; i += BATCH_SIZE) {
    const batchNum = Math.floor((i - startIndex) / BATCH_SIZE) + 1;
    const batch = allSegments.slice(i, i + BATCH_SIZE);
    const texts = batch.map(s => s.text);
    
    try {
      console.log(`   Batch ${batchNum}/${totalBatches} (segments ${i}-${i + batch.length - 1})`);
      
      const batchEmbeddings = await getEmbeddings(texts);
      
      // Add embeddings to segments
      batch.forEach((segment, idx) => {
        embeddings.segments.push({
          ...segment,
          embedding: batchEmbeddings[idx]
        });
      });
      
      // Save progress after each batch
      fs.writeFileSync(OUTPUT_FILE, JSON.stringify(embeddings));
      
      // Rate limiting
      if (i + BATCH_SIZE < allSegments.length) {
        await sleep(RATE_LIMIT_DELAY);
      }
      
    } catch (error) {
      console.error(`❌ Error processing batch ${batchNum}:`, error.message);
      console.log('💾 Progress saved. Run again to resume.');
      process.exit(1);
    }
  }
  
  console.log(`\n✅ Generated embeddings for ${embeddings.segments.length} segments`);
  console.log(`💾 Saved to: ${OUTPUT_FILE}`);
  console.log(`📊 File size: ${(fs.statSync(OUTPUT_FILE).size / 1024 / 1024).toFixed(2)} MB`);
}

main().catch(error => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});
