#!/usr/bin/env node
/**
 * DR Academy Knowledge Base Server
 * With bookmarks and notes support
 */

const express = require('express');
const fs = require('fs');
const path = require('path');
const FlexSearch = require('flexsearch');

const app = express();
const PORT = process.env.PORT || 3000;

// Load index
const INDEX_FILE = path.join(__dirname, 'search-index.json');
const USER_DATA_FILE = path.join(__dirname, 'user-data.json');

let index = null;
let searchIndex = null;
let userData = { bookmarks: {}, notes: {} };

function loadIndex() {
  if (!fs.existsSync(INDEX_FILE)) {
    console.log('⚠️  Index not found. Run: npm run build-index');
    return false;
  }
  
  index = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'));
  
  // Build FlexSearch index
  searchIndex = new FlexSearch.Document({
    document: {
      id: 'id',
      index: ['title', 'transcript'],
      store: ['title', 'category', 'date', 'segments', 'preview']
    },
    tokenize: 'forward',
    cache: true
  });
  
  // Add documents
  for (let i = 0; i < index.documents.length; i++) {
    searchIndex.add({
      id: i,
      title: index.documents[i].title,
      transcript: index.transcripts[i] || '',
      category: index.documents[i].category,
      date: index.documents[i].date,
      segments: index.documents[i].segments,
      preview: index.documents[i].preview
    });
  }
  
  console.log(`✅ Loaded ${index.totalDocuments} documents`);
  return true;
}

function loadUserData() {
  if (fs.existsSync(USER_DATA_FILE)) {
    try {
      userData = JSON.parse(fs.readFileSync(USER_DATA_FILE, 'utf8'));
    } catch (e) {
      console.log('⚠️  Failed to load user data, starting fresh');
    }
  }
}

function saveUserData() {
  fs.writeFileSync(USER_DATA_FILE, JSON.stringify(userData, null, 2));
}

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// API: Get stats
app.get('/api/stats', (req, res) => {
  if (!index) {
    return res.status(503).json({ error: 'Index not loaded' });
  }
  res.json({
    totalDocuments: index.totalDocuments,
    totalSegments: index.totalSegments,
    categories: index.categories,
    buildDate: index.buildDate,
    bookmarkCount: Object.keys(userData.bookmarks).length
  });
});

// API: List documents
app.get('/api/documents', (req, res) => {
  if (!index) {
    return res.status(503).json({ error: 'Index not loaded' });
  }
  
  let docs = index.documents;
  
  // Filter by category
  if (req.query.category && req.query.category !== 'all') {
    if (req.query.category === 'bookmarks') {
      docs = docs.filter(d => userData.bookmarks[d.id]);
    } else {
      docs = docs.filter(d => d.category === req.query.category);
    }
  }
  
  // Enrich with user data
  docs = docs.map(d => ({
    ...d,
    bookmarked: !!userData.bookmarks[d.id],
    hasNotes: !!userData.notes[d.id]
  }));
  
  // Pagination
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const start = (page - 1) * limit;
  
  res.json({
    total: docs.length,
    page,
    limit,
    documents: docs.slice(start, start + limit)
  });
});

// API: Search
app.get('/api/search', (req, res) => {
  if (!searchIndex) {
    return res.status(503).json({ error: 'Search index not loaded' });
  }
  
  const query = req.query.q || '';
  if (!query) {
    return res.json({ results: [], query: '' });
  }
  
  // Search
  const results = searchIndex.search(query, { limit: 50, enrich: true });
  
  // Flatten and dedupe results
  const seen = new Set();
  const docs = [];
  
  for (const field of results) {
    for (const result of field.result) {
      if (!seen.has(result.id)) {
        seen.add(result.id);
        const doc = index.documents[result.id];
        if (doc) {
          // Find matching snippet
          const transcript = index.transcripts[result.id] || '';
          const lowerTranscript = transcript.toLowerCase();
          const lowerQuery = query.toLowerCase();
          const matchIndex = lowerTranscript.indexOf(lowerQuery);
          
          let snippet = doc.preview;
          if (matchIndex !== -1) {
            const start = Math.max(0, matchIndex - 100);
            const end = Math.min(transcript.length, matchIndex + query.length + 200);
            snippet = (start > 0 ? '...' : '') + 
                     transcript.substring(start, end) + 
                     (end < transcript.length ? '...' : '');
          }
          
          docs.push({
            ...doc,
            snippet,
            bookmarked: !!userData.bookmarks[doc.id],
            hasNotes: !!userData.notes[doc.id]
          });
        }
      }
    }
  }
  
  res.json({
    query,
    total: docs.length,
    results: docs
  });
});

// API: Get single document
app.get('/api/documents/:id', (req, res) => {
  if (!index) {
    return res.status(503).json({ error: 'Index not loaded' });
  }
  
  const id = parseInt(req.params.id);
  if (isNaN(id) || id < 0 || id >= index.documents.length) {
    return res.status(404).json({ error: 'Document not found' });
  }
  
  const doc = index.documents[id];
  const transcript = index.transcripts[id];
  
  res.json({
    ...doc,
    transcript,
    bookmarked: !!userData.bookmarks[id],
    notes: userData.notes[id] || ''
  });
});

// API: Toggle bookmark
app.post('/api/bookmarks/:id', (req, res) => {
  const id = req.params.id;
  
  if (userData.bookmarks[id]) {
    delete userData.bookmarks[id];
  } else {
    userData.bookmarks[id] = Date.now();
  }
  
  saveUserData();
  res.json({ bookmarked: !!userData.bookmarks[id] });
});

// API: Get/Save notes
app.get('/api/notes/:id', (req, res) => {
  const id = req.params.id;
  res.json({ notes: userData.notes[id] || '' });
});

app.post('/api/notes/:id', (req, res) => {
  const id = req.params.id;
  const { notes } = req.body;
  
  if (notes && notes.trim()) {
    userData.notes[id] = notes.trim();
  } else {
    delete userData.notes[id];
  }
  
  saveUserData();
  res.json({ saved: true, notes: userData.notes[id] || '' });
});

// API: Export user data
app.get('/api/export', (req, res) => {
  res.json(userData);
});

// API: Rebuild index
app.post('/api/rebuild', (req, res) => {
  try {
    require('child_process').execSync('node build-index.js', { 
      cwd: __dirname,
      stdio: 'inherit' 
    });
    loadIndex();
    res.json({ success: true, documents: index.totalDocuments });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Serve HTML for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
loadUserData();
loadIndex();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🎓 DR Academy Knowledge Base`);
  console.log(`   http://localhost:${PORT}`);
  console.log('');
});
