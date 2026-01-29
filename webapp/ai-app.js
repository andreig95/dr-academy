/**
 * DR Academy AI-Powered Search App
 * With semantic search and GPT-generated answers
 */

class AISearchApp {
  constructor() {
    this.apiUrl = 'http://localhost:3001';
    this.index = [];
    this.currentResults = null;
    this.searchTerm = '';
    this.filters = {
      topic: '',
      sessionType: '',
      dateFrom: '',
      dateTo: ''
    };
    this.useAI = true; // Toggle between AI and classic search
    
    this.init();
  }

  async init() {
    await this.checkServer();
    await this.loadIndex();
    this.setupEventListeners();
    this.render();
  }

  async checkServer() {
    try {
      const response = await fetch(`${this.apiUrl}/health`);
      const data = await response.json();
      
      if (!data.hasOpenAI) {
        console.warn('⚠️  Server running without OpenAI API key');
        this.useAI = false;
      }
    } catch (error) {
      console.error('❌ Cannot connect to AI server:', error);
      alert('AI Search server not running. Start it with: OPENAI_API_KEY=your-key node ai-server.js');
    }
  }

  async loadIndex() {
    try {
      const response = await fetch('search-index.json');
      this.index = await response.json();
      console.log(`✅ Loaded ${this.index.length} transcripts`);
      
      document.getElementById('loading').style.display = 'none';
      document.getElementById('results').style.display = 'block';
    } catch (error) {
      console.error('Failed to load index:', error);
      document.getElementById('loading').innerHTML = '<p>❌ Failed to load search index.</p>';
    }
  }

  setupEventListeners() {
    // Search input with debounce
    let searchTimeout;
    document.getElementById('searchInput').addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(() => {
        this.searchTerm = e.target.value.trim();
        this.search();
      }, 500);
    });

    // Search on Enter key
    document.getElementById('searchInput').addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        clearTimeout(searchTimeout);
        this.searchTerm = e.target.value.trim();
        this.search();
      }
    });

    // Filters
    document.getElementById('topicFilter').addEventListener('change', (e) => {
      this.filters.topic = e.target.value;
      if (this.searchTerm) this.search();
    });

    document.getElementById('sessionTypeFilter').addEventListener('change', (e) => {
      this.filters.sessionType = e.target.value;
      if (this.searchTerm) this.search();
    });

    document.getElementById('dateFrom').addEventListener('change', (e) => {
      this.filters.dateFrom = e.target.value;
      if (this.searchTerm) this.search();
    });

    document.getElementById('dateTo').addEventListener('change', (e) => {
      this.filters.dateTo = e.target.value;
      if (this.searchTerm) this.search();
    });
  }

  async search() {
    if (!this.searchTerm) {
      this.currentResults = null;
      this.render();
      return;
    }

    // Show loading state
    const resultsDiv = document.getElementById('results');
    resultsDiv.innerHTML = `
      <div class="loading">
        <div class="spinner"></div>
        <p>🤖 AI is analyzing transcripts and preparing an answer...</p>
      </div>
    `;

    try {
      const response = await fetch(`${this.apiUrl}/api/ai-search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          query: this.searchTerm,
          filters: this.filters
        })
      });

      if (!response.ok) {
        throw new Error(`Search failed: ${response.statusText}`);
      }

      this.currentResults = await response.json();
      this.render();
      
    } catch (error) {
      console.error('Search error:', error);
      resultsDiv.innerHTML = `
        <div class="no-results">
          <div class="no-results-icon">❌</div>
          <h2>Search Error</h2>
          <p>${error.message}</p>
          <p style="margin-top: 10px; color: var(--text-secondary); font-size: 0.9rem;">
            Make sure the AI server is running: <code>OPENAI_API_KEY=your-key node ai-server.js</code>
          </p>
        </div>
      `;
    }
  }

  highlightText(text, searchTerm) {
    if (!searchTerm) return text;
    
    const terms = searchTerm.toLowerCase().split(/\s+/).filter(t => t.length > 0);
    let highlighted = text;
    
    terms.forEach(term => {
      const regex = new RegExp(`(${this.escapeRegex(term)})`, 'gi');
      highlighted = highlighted.replace(regex, '<span class="highlight">$1</span>');
    });
    
    return highlighted;
  }

  escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  formatDate(dateStr) {
    if (!dateStr) return 'Unknown Date';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  render() {
    const resultsDiv = document.getElementById('results');

    // Update stats
    document.getElementById('totalResults').textContent = this.index.length;
    
    if (!this.currentResults) {
      document.getElementById('matchCount').textContent = '0';
      document.getElementById('segmentCount').textContent = '—';
      resultsDiv.innerHTML = `
        <div class="no-results">
          <div class="no-results-icon">🔍</div>
          <h2>Ask M7 Anything</h2>
          <p>Try questions like:</p>
          <ul style="text-align: left; margin: 20px auto; max-width: 500px; line-height: 2;">
            <li>"How do I identify a squeeze model?"</li>
            <li>"What's the difference between ODR and RDR?"</li>
            <li>"When should I avoid trading on NFP days?"</li>
            <li>"Explain the goldfish entry technique"</li>
          </ul>
        </div>
      `;
      return;
    }

    document.getElementById('matchCount').textContent = this.currentResults.transcripts.length;
    document.getElementById('segmentCount').textContent = this.currentResults.totalResults;

    // Render AI Answer Box
    const aiAnswerHtml = `
      <div class="ai-answer-box">
        <div class="ai-answer-header">
          <span class="ai-badge">🤖 AI Answer from M7</span>
          <span class="ai-confidence">Based on ${this.currentResults.sources.length} sources</span>
        </div>
        <div class="ai-answer-content">
          ${this.formatAnswer(this.currentResults.answer)}
        </div>
        <div class="ai-sources">
          <details>
            <summary><strong>📚 Sources Used</strong></summary>
            <div class="sources-list">
              ${this.currentResults.sources.map(source => `
                <div class="source-item">
                  <div class="source-header">
                    <span class="source-badge">[${source.id}]</span>
                    <span class="source-title">${source.transcriptId}</span>
                    <span class="source-timestamp">${source.timestamp}</span>
                    <span class="source-similarity">${(source.similarity * 100).toFixed(1)}% match</span>
                  </div>
                  <div class="source-text">${source.text}</div>
                </div>
              `).join('')}
            </div>
          </details>
        </div>
      </div>
    `;

    // Render transcript results
    const transcriptsHtml = this.currentResults.transcripts.length > 0
      ? this.currentResults.transcripts.map((transcript, idx) => {
          const topicsHtml = transcript.topics && transcript.topics.length > 0
            ? `<div class="topics">
                 ${transcript.topics.map(t => `<span class="topic-tag">${t}</span>`).join('')}
               </div>`
            : '';

          const matchesHtml = transcript.matches && transcript.matches.length > 0
            ? `<div class="matches">
                 ${transcript.matches.slice(0, 3).map(match => `
                   <div class="match">
                     <div class="match-timestamp">[${match.timestamp}]</div>
                     <div class="match-text">${this.highlightText(match.text, this.searchTerm)}</div>
                     <div class="match-relevance">Relevance: ${(match.similarity * 100).toFixed(1)}%</div>
                   </div>
                 `).join('')}
                 ${transcript.matches.length > 3 ? `
                   <p style="color: var(--text-secondary); font-size: 0.9rem; margin-top: 10px;">
                     ... and ${transcript.matches.length - 3} more matches
                   </p>
                 ` : ''}
               </div>`
            : '';

          return `
            <div class="result-card">
              <div class="result-header">
                <h2 class="result-title">${transcript.id}</h2>
                <div class="result-meta">
                  <span class="badge badge-type">${transcript.sessionType}</span>
                  <span class="badge badge-date">${this.formatDate(transcript.date)}</span>
                  <span class="badge badge-matches">${transcript.matchCount} matches</span>
                </div>
              </div>
              ${topicsHtml}
              ${matchesHtml}
              <button class="expand-btn" onclick="app.toggleTranscript(${idx})">
                📄 View Full Transcript (${transcript.segments.length} segments)
              </button>
              <div class="full-transcript" id="transcript-${idx}">
                ${transcript.segments.map(seg => `
                  <div class="transcript-segment">
                    <div class="match-timestamp">[${seg.timestamp}]</div>
                    <div class="match-text">${this.highlightText(seg.text, this.searchTerm)}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          `;
        }).join('')
      : `<div class="no-results">
           <div class="no-results-icon">🔍</div>
           <h2>No transcripts found</h2>
           <p>Try adjusting your filters</p>
         </div>`;

    resultsDiv.innerHTML = aiAnswerHtml + `
      <div class="results-divider">
        <h3>📚 Full Transcript Results</h3>
      </div>
      ${transcriptsHtml}
    `;
  }

  formatAnswer(answer) {
    // Convert [Source X] references to clickable badges
    return answer.replace(/\[Source (\d+)\]/g, '<span class="source-ref" data-source="$1">[Source $1]</span>');
  }

  toggleTranscript(idx) {
    const transcriptDiv = document.getElementById(`transcript-${idx}`);
    transcriptDiv.classList.toggle('expanded');
    
    const btn = event.target;
    if (transcriptDiv.classList.contains('expanded')) {
      btn.textContent = '📄 Hide Full Transcript';
      transcriptDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else {
      const transcript = this.currentResults.transcripts[idx];
      btn.textContent = `📄 View Full Transcript (${transcript.segments.length} segments)`;
    }
  }
}

// Initialize app
let app;
document.addEventListener('DOMContentLoaded', () => {
  app = new AISearchApp();
});
