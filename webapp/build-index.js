#!/usr/bin/env node

/**
 * DR Academy Search Index Builder
 * Indexes all transcripts for fast full-text search
 */

const fs = require('fs');
const path = require('path');

const RECORDINGS_DIR = path.join(__dirname, '../recordings');
const OUTPUT_FILE = path.join(__dirname, 'search-index.json');

// Topic mappings from TOPICS.md
const TOPICS = [
  'Backtesting',
  'Chart Analysis & Price Action',
  'DR Methodology & Technical Concepts',
  'Data Analysis & Statistics',
  'Entry Models & Strategies',
  'Live Trading Analysis',
  'Markets & Instruments',
  'Models & Patterns',
  'Performance & Mindset',
  'Risk Management & Trade Execution',
  'Student Interaction & Q&A',
  'Technology & Tools'
];

// Load topic mappings from TOPICS.md
function loadTopicMappings() {
  const topicsFile = path.join(__dirname, '../TOPICS.md');
  const content = fs.readFileSync(topicsFile, 'utf8');
  
  const mappings = {};
  let currentTopic = null;
  
  const lines = content.split('\n');
  for (const line of lines) {
    // Detect topic headers
    if (line.startsWith('### ') && !line.includes('Topic Distribution')) {
      currentTopic = line.replace('### ', '').trim();
      mappings[currentTopic] = [];
    }
    
    // Capture markdown filenames
    if (currentTopic && line.includes('-M7-DR-ACADEMY.md')) {
      const match = line.match(/([A-Za-z0-9\-\.]+\.md)/);
      if (match) {
        mappings[currentTopic].push(match[1]);
      }
    }
  }
  
  return mappings;
}

// Parse date from filename (DD.MM.YYYY format)
function parseDate(filename) {
  const match = filename.match(/(\d{2})\.(\d{2})\.(\d{4})/);
  if (match) {
    const [, day, month, year] = match;
    return new Date(`${year}-${month}-${day}`);
  }
  return null;
}

// Determine session type from filename
function getSessionType(filename) {
  if (filename.includes('DR-LIVE')) return 'DR-LIVE';
  if (filename.includes('PhD') || filename.includes('PHD')) return 'PhD';
  return 'Other';
}

// Extract transcript segments with timestamps
function parseTranscript(content) {
  const lines = content.split('\n');
  const segments = [];
  let currentTimestamp = null;
  let currentText = '';
  
  for (const line of lines) {
    const tsMatch = line.match(/\[(\d{2}:\d{2}:\d{2})\]\s*(.*)/);
    
    if (tsMatch) {
      // Save previous segment
      if (currentTimestamp && currentText.trim()) {
        segments.push({
          timestamp: currentTimestamp,
          text: currentText.trim()
        });
      }
      
      // Start new segment
      currentTimestamp = tsMatch[1];
      currentText = tsMatch[2];
    } else if (currentTimestamp) {
      // Continue current segment
      currentText += ' ' + line.trim();
    }
  }
  
  // Save last segment
  if (currentTimestamp && currentText.trim()) {
    segments.push({
      timestamp: currentTimestamp,
      text: currentText.trim()
    });
  }
  
  return segments;
}

// Extract metadata from transcript header
function extractMetadata(content) {
  const lines = content.split('\n');
  const metadata = {};
  
  for (let i = 0; i < Math.min(20, lines.length); i++) {
    const line = lines[i];
    
    if (line.startsWith('**Source:**')) {
      metadata.source = line.replace('**Source:**', '').trim();
    }
    if (line.startsWith('**Vimeo ID:**')) {
      metadata.vimeoId = line.replace('**Vimeo ID:**', '').trim();
    }
    if (line.startsWith('**Segments:**')) {
      metadata.segments = parseInt(line.replace('**Segments:**', '').trim());
    }
  }
  
  return metadata;
}

// Build search index
function buildIndex() {
  console.log('🔍 Building DR Academy search index...\n');
  
  const topicMappings = loadTopicMappings();
  const index = [];
  
  // Find all transcript files
  const folders = ['dr-live', 'phd', 'phd-whisper'];
  
  for (const folder of folders) {
    const folderPath = path.join(RECORDINGS_DIR, folder);
    
    if (!fs.existsSync(folderPath)) {
      console.log(`⚠️  Folder not found: ${folder}`);
      continue;
    }
    
    const files = fs.readdirSync(folderPath)
      .filter(f => f.endsWith('.md'));
    
    console.log(`📁 Processing ${folder}/: ${files.length} files`);
    
    for (const file of files) {
      const filePath = path.join(folderPath, file);
      const content = fs.readFileSync(filePath, 'utf8');
      
      // Parse transcript
      const segments = parseTranscript(content);
      const metadata = extractMetadata(content);
      const date = parseDate(file);
      const sessionType = getSessionType(file);
      
      // Find topics for this file
      const topics = [];
      for (const [topic, files] of Object.entries(topicMappings)) {
        if (files.includes(file)) {
          topics.push(topic);
        }
      }
      
      // Create index entry
      const entry = {
        id: file.replace('.md', ''),
        filename: file,
        folder: folder,
        sessionType: sessionType,
        date: date ? date.toISOString().split('T')[0] : null,
        topics: topics,
        metadata: metadata,
        segments: segments,
        fullText: segments.map(s => s.text).join(' ')
      };
      
      index.push(entry);
    }
  }
  
  // Sort by date (newest first)
  index.sort((a, b) => {
    if (!a.date) return 1;
    if (!b.date) return -1;
    return b.date.localeCompare(a.date);
  });
  
  // Write index
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(index, null, 2));
  
  console.log(`\n✅ Index built successfully!`);
  console.log(`📊 Total transcripts: ${index.length}`);
  console.log(`💾 Output: ${OUTPUT_FILE}`);
  console.log(`📦 Size: ${(fs.statSync(OUTPUT_FILE).size / 1024 / 1024).toFixed(2)} MB`);
}

// Run
buildIndex();
