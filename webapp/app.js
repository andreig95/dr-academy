/**
 * DR Academy Search App
 * Fast full-text search with context and highlighting
 */

class SearchApp {
  constructor() {
    this.index = [];
    this.filteredResults = [];
    this.searchTerm = '';
    this.filters = {
      topic: '',
      sessionType: '',
      dateFrom: '',
      dateTo: ''
    };
    
    this.init();
  }

  async init() {
    await this.loadIndex();
    this.setupEventListeners();
    this.render();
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
      document.getElementById('loading').innerHTML = '<p>❌ Failed to load search index. Please refresh the page.</p>';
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
      }, 300);
    });

    // Filters
    document.getElementById('topicFilter').addEventListener('change', (e) => {
      this.filters.topic = e.target.value;
      this.search();
    });

    document.getElementById('sessionTypeFilter').addEventListener('change', (e) => {
      this.filters.sessionType = e.target.value;
      this.search();
    });

    document.getElementById('dateFrom').addEventListener('change', (e) => {
      this.filters.dateFrom = e.target.value;
      this.search();
    });

    document.getElementById('dateTo').addEventListener('change', (e) => {
      this.filters.dateTo = e.target.value;
      this.search();
    });
  }

  search() {
    let results = [...this.index];

    // Apply filters
    if (this.filters.topic) {
      results = results.filter(r => r.topics.includes(this.filters.topic));
    }

    if (this.filters.sessionType) {
      results = results.filter(r => r.sessionType === this.filters.sessionType);
    }

    if (this.filters.dateFrom) {
      results = results.filter(r => r.date >= this.filters.dateFrom);
    }

    if (this.filters.dateTo) {
      results = results.filter(r => r.date <= this.filters.dateTo);
    }

    // Full-text search
    if (this.searchTerm) {
      const searchLower = this.searchTerm.toLowerCase();
      const terms = searchLower.split(/\s+/).filter(t => t.length > 0);
      
      results = results.map(transcript => {
        const matches = [];
        
        transcript.segments.forEach((segment, index) => {
          const textLower = segment.text.toLowerCase();
          
          // Check if all search terms are present
          const hasAllTerms = terms.every(term => textLower.includes(term));
          
          if (hasAllTerms) {
            // Get context (this segment + surrounding segments)
            const contextStart = Math.max(0, index - 1);
            const contextEnd = Math.min(transcript.segments.length, index + 2);
            const context = transcript.segments.slice(contextStart, contextEnd);
            
            matches.push({
              timestamp: segment.timestamp,
              text: segment.text,
              context: context,
              matchIndex: index
            });
          }
        });

        return {
          ...transcript,
          matches: matches,
          matchCount: matches.length
        };
      }).filter(r => r.matchCount > 0);

      // Sort by match count (most relevant first)
      results.sort((a, b) => b.matchCount - a.matchCount);
    }

    this.filteredResults = results;
    this.render();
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
    const totalMatches = this.filteredResults.length;
    const totalSegments = this.filteredResults.reduce((sum, r) => sum + (r.matchCount || 0), 0);

    // Update stats
    document.getElementById('matchCount').textContent = totalMatches;
    document.getElementById('segmentCount').textContent = this.searchTerm ? totalSegments : '—';

    if (totalMatches === 0) {
      resultsDiv.innerHTML = `
        <div class="no-results">
          <div class="no-results-icon">🔍</div>
          <h2>No results found</h2>
          <p>Try adjusting your search terms or filters</p>
        </div>
      `;
      return;
    }

    // Render results
    const html = this.filteredResults.map((result, idx) => {
      const topicsHtml = result.topics.length > 0
        ? `<div class="topics">
             ${result.topics.map(t => `<span class="topic-tag">${t}</span>`).join('')}
           </div>`
        : '';

      const matchesHtml = result.matches && result.matches.length > 0
        ? `<div class="matches">
             ${result.matches.slice(0, 5).map(match => `
               <div class="match">
                 <div class="match-timestamp">[${match.timestamp}]</div>
                 <div class="match-text">${this.highlightText(match.text, this.searchTerm)}</div>
               </div>
             `).join('')}
             ${result.matches.length > 5 ? `<p style="color: var(--text-secondary); font-size: 0.9rem; margin-top: 10px;">... and ${result.matches.length - 5} more matches</p>` : ''}
           </div>`
        : '<p style="color: var(--text-secondary);">No preview available</p>';

      return `
        <div class="result-card" data-id="${idx}">
          <div class="result-header">
            <h2 class="result-title">${result.id}</h2>
            <div class="result-meta">
              <span class="badge badge-type">${result.sessionType}</span>
              <span class="badge badge-date">${this.formatDate(result.date)}</span>
              ${result.matchCount ? `<span class="badge badge-matches">${result.matchCount} matches</span>` : ''}
            </div>
          </div>
          
          ${topicsHtml}
          ${matchesHtml}
          
          <button class="expand-btn" onclick="app.toggleTranscript(${idx})">
            📄 View Full Transcript (${result.segments.length} segments)
          </button>
          
          <div class="full-transcript" id="transcript-${idx}">
            ${result.segments.map(seg => `
              <div class="transcript-segment">
                <div class="match-timestamp">[${seg.timestamp}]</div>
                <div class="match-text">${this.highlightText(seg.text, this.searchTerm)}</div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }).join('');

    resultsDiv.innerHTML = html;
  }

  toggleTranscript(idx) {
    const transcriptDiv = document.getElementById(`transcript-${idx}`);
    transcriptDiv.classList.toggle('expanded');
    
    const btn = event.target;
    if (transcriptDiv.classList.contains('expanded')) {
      btn.textContent = '📄 Hide Full Transcript';
      transcriptDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else {
      btn.textContent = `📄 View Full Transcript (${this.filteredResults[idx].segments.length} segments)`;
    }
  }
}

// Initialize app
let app;
document.addEventListener('DOMContentLoaded', () => {
  app = new SearchApp();
});
