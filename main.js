import './style.css';

let editorials = [];

// Initialize the app
async function init() {
  await loadData();
  setupEventListeners();
  // Don't show all results initially, or show empty state as per design
}

async function loadData() {
  try {
    const response = await fetch('/editor.xml');
    if (!response.ok) throw new Error('Failed to load data');
    const text = await response.text();
    const parser = new DOMParser();
    const xml = parser.parseFromString(text, 'text/xml');
    const items = xml.querySelectorAll('editorial');
    
    editorials = Array.from(items).map(item => {
      const structure = item.querySelector('structure');
      // Helper to safely get content
      const getText = (parent, tag) => {
        const node = parent.querySelector(tag);
        return node ? node.textContent.trim() : '';
      };

      return {
        id: item.getAttribute('id'),
        title: getText(item, 'title'),
        author: getText(item, 'author'),
        date: getText(item, 'date'),
        background: getText(structure, 'background'),
        evidence: getText(structure, 'evidence'),
        argument: getText(structure, 'argument'),
        fact: getText(structure, 'fact'),
      };
    });
    console.log(`Loaded ${editorials.length} editorials`);
  } catch (error) {
    console.error('Error loading XML:', error);
    document.getElementById('results-section').innerHTML = `<p style="color:red; text-align:center;">데이터를 불러오는 데 실패했습니다.<br>${error.message}</p>`;
  }
}

function setupEventListeners() {
  const searchBtn = document.getElementById('search-btn');
  const searchInput = document.getElementById('search-input');
  const searchFilter = document.getElementById('search-filter');

  searchBtn.addEventListener('click', performSearch);
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') performSearch();
  });
  
  // Optional: Search filter change triggers search if input exists
  searchFilter.addEventListener('change', () => {
    if (searchInput.value.trim().length > 0) {
      performSearch();
    }
  });
}

function performSearch() {
  const query = document.getElementById('search-input').value.trim().toLowerCase();
  const filter = document.getElementById('search-filter').value;
  const resultsContainer = document.getElementById('results-section');

  if (!query) {
    resultsContainer.innerHTML = '<div class="empty-state"><p>검색어를 입력해주세요.</p></div>';
    return;
  }

  const results = editorials.filter(item => {
    if (filter === 'all') {
      // Search everything
      return Object.values(item).some(val => 
        String(val).toLowerCase().includes(query)
      );
    } else {
      // Search specific field
      // Note: 'author' maps to 'author', others map directly
      // Map 'writer' if needed, but our internal key is 'author'
      // The select values need to match keys or handle mapping
      const targetContent = item[filter];
      return targetContent && targetContent.toLowerCase().includes(query);
    }
  });

  renderResults(results, query);
}

function renderResults(results, query) {
  const container = document.getElementById('results-section');
  
  if (results.length === 0) {
    container.innerHTML = '<div class="empty-state"><p>검색 결과가 없습니다.</p></div>';
    return;
  }

  container.innerHTML = results.map(item => createCardHTML(item, query)).join('');
  
  // Re-attach event listeners for "Read More"
  document.querySelectorAll('.read-more-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const card = e.target.closest('.editorial-card');
      const details = card.querySelector('.detail-view');
      const isHidden = details.style.display === 'none' || !details.style.display;
      
      details.style.display = isHidden ? 'block' : 'none';
      e.target.textContent = isHidden ? '접기' : '더 보기 Details →';
      if (isHidden) details.classList.add('active');
    });
  });
}

function createCardHTML(item, query) {
  const highlight = (text) => {
    if (!query) return text;
    const regex = new RegExp(`(${escapeRegExp(query)})`, 'gi');
    return text.replace(regex, '<span class="highlight">$1</span>');
  };

  // Find which field matched to show a snippet if not title/author
  // Simple view: Show Title, Author, Date. 
  // Then snippets of matching fields.
  
  // Decide what default text to show in the card body
  // Maybe show Background as a summary?
  const summary = item.background;

  return `
    <article class="editorial-card">
      <div class="card-header">
        <div class="match-tag">${getMatchLabel(item, query)}</div>
        <h3 class="card-title">${highlight(item.title)}</h3>
        <div class="card-meta">
          <span>${highlight(item.author)}</span>
          <span>${item.date}</span>
        </div>
      </div>
      <div class="card-body">
        <p>${highlight(summary.substring(0, 100))}${summary.length > 100 ? '...' : ''}</p>
      </div>
      
      <a href="#" class="read-more-btn">더 보기 Details →</a>
      
      <div class="detail-view">
        <div class="detail-section">
          <div class="detail-label">Background</div>
          <p>${highlight(item.background)}</p>
        </div>
        <div class="detail-section">
          <div class="detail-label">Evidence</div>
          <p>${highlight(item.evidence)}</p>
        </div>
        <div class="detail-section">
          <div class="detail-label">Argument</div>
          <p>${highlight(item.argument)}</p>
        </div>
        <div class="detail-section">
          <div class="detail-label">Fact</div>
          <p>${highlight(item.fact)}</p>
        </div>
      </div>
    </article>
  `;
}

function getMatchLabel(item, query) {
  // Determine where the match was found for a badge
  const filter = document.getElementById('search-filter').value;
  if (filter !== 'all') return filter.toUpperCase();

  const matches = [];
  if (item.title.toLowerCase().includes(query)) matches.push('Title');
  if (item.author.toLowerCase().includes(query)) matches.push('Author');
  if (item.background.toLowerCase().includes(query)) matches.push('Background');
  if (item.evidence.toLowerCase().includes(query)) matches.push('Evidence');
  if (item.fact.toLowerCase().includes(query)) matches.push('Fact');
  
  return matches.length > 0 ? matches[0] : 'Match';
}

function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); // $& means the whole matched string
}

// Start
init();
