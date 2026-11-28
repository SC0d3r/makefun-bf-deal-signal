// Router and board state. The board reads its filters from the hash and writes
// every change back to it, so a filtered view can be linked or screenshotted.
//
//   #/                     the whole board
//   #/?q=...&cat=...       a filtered board
//   #/deal/<listing id>    one deal

import { deals } from './data.js';
import { DEFAULT_STATE, boardHTML, countLine, dealGridHTML, dealHTML, filterDeals, fitCardTitles, notFoundHTML } from './views.js';

const root = document.getElementById('app');
const CATEGORIES = new Set(['All', ...deals.map((deal) => deal.category)]);
const STORES = new Set(['All', ...deals.map((deal) => deal.store)]);
const SORTS = new Set(['score', 'discount', 'price', 'checked']);
const CHECKS = new Set(['all', 'above', 'below', 'routine']);
const DISCOUNTS = new Set([0, 20, 40, 50, 60]);

let state = { ...DEFAULT_STATE };

function readLocation() {
  const hash = location.hash || '#/';
  const dealMatch = hash.match(/^#\/deal\/([^/?]+)/);
  if (dealMatch) return { route: 'deal', id: decodeURIComponent(dealMatch[1]) };

  const queryAt = hash.indexOf('?');
  const params = new URLSearchParams(queryAt >= 0 ? hash.slice(queryAt + 1) : '');
  const discount = Number(params.get('off'));
  return {
    route: 'board',
    state: {
      q: params.get('q') || '',
      category: CATEGORIES.has(params.get('cat')) ? params.get('cat') : 'All',
      discount: DISCOUNTS.has(discount) ? discount : 0,
      store: STORES.has(params.get('store')) ? params.get('store') : 'All',
      vs: CHECKS.has(params.get('vs')) ? params.get('vs') : 'all',
      sort: SORTS.has(params.get('sort')) ? params.get('sort') : 'score',
    },
  };
}

function writeHash(next) {
  const params = new URLSearchParams();
  if (next.q.trim()) params.set('q', next.q.trim());
  if (next.category !== 'All') params.set('cat', next.category);
  if (next.discount) params.set('off', String(next.discount));
  if (next.store !== 'All') params.set('store', next.store);
  if (next.vs !== 'all') params.set('vs', next.vs);
  if (next.sort !== 'score') params.set('sort', next.sort);
  const query = params.toString();
  history.replaceState(null, '', '#/' + (query ? '?' + query : ''));
}

function setPressed(container, value) {
  if (!container) return;
  for (const button of container.querySelectorAll('button[data-value]')) {
    const on = button.dataset.value === String(value);
    button.classList.toggle('active', on);
    button.setAttribute('aria-pressed', String(on));
  }
}

function refreshResults() {
  const visible = filterDeals(deals, state);
  const grid = document.getElementById('deal-grid');
  const count = document.getElementById('result-count');
  const summary = document.getElementById('result-summary');
  const shown = document.getElementById('stat-shown');
  const clearSearch = document.getElementById('clear-search');
  if (grid) { grid.innerHTML = dealGridHTML(visible); fitCardTitles(grid); }
  if (count) count.textContent = countLine(visible.length, deals.length);
  if (summary) summary.textContent = countLine(visible.length, deals.length);
  if (shown) shown.textContent = String(visible.length);
  if (clearSearch) clearSearch.hidden = state.q.length === 0;
  const sortLabel = document.getElementById('sort-label');
  if (sortLabel) {
    const labels = { score: 'Deal score', discount: 'Biggest discount', price: 'Price low to high', checked: 'Recently checked' };
    sortLabel.textContent = labels[state.sort] || 'Deal score';
  }
}

function bindBoard() {
  const search = document.getElementById('search');
  const clearSearch = document.getElementById('clear-search');
  const clearFilters = document.getElementById('clear-filters');
  const categoryChips = document.getElementById('category-chips');
  const discountChips = document.getElementById('discount-chips');
  const checkChips = document.getElementById('check-chips');
  const storeSelect = document.getElementById('store-select');
  const sortSelect = document.getElementById('sort-select');

  search?.addEventListener('input', () => {
    state.q = search.value;
    writeHash(state);
    refreshResults();
  });

  clearSearch?.addEventListener('click', () => {
    state.q = '';
    if (search) search.value = '';
    writeHash(state);
    refreshResults();
    search?.focus();
  });

  clearFilters?.addEventListener('click', () => {
    state = { ...DEFAULT_STATE };
    writeHash(state);
    render();
  });

  categoryChips?.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-value]');
    if (!button) return;
    state.category = button.dataset.value;
    setPressed(categoryChips, state.category);
    writeHash(state);
    refreshResults();
  });

  discountChips?.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-value]');
    if (!button) return;
    state.discount = Number(button.dataset.value);
    setPressed(discountChips, state.discount);
    writeHash(state);
    refreshResults();
  });

  checkChips?.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-value]');
    if (!button) return;
    state.vs = state.vs === button.dataset.value ? 'all' : button.dataset.value;
    setPressed(checkChips, state.vs);
    writeHash(state);
    refreshResults();
  });

  storeSelect?.addEventListener('change', () => {
    state.store = storeSelect.value;
    writeHash(state);
    refreshResults();
  });

  sortSelect?.addEventListener('change', () => {
    state.sort = sortSelect.value;
    writeHash(state);
    refreshResults();
  });
}

function bindDeal() {
  for (const button of root.querySelectorAll('[data-copy]')) {
    button.addEventListener('click', async () => {
      const code = button.dataset.copy;
      try {
        await navigator.clipboard.writeText(code);
        button.textContent = 'Copied';
        setTimeout(() => { button.textContent = 'Copy code'; }, 1800);
      } catch {
        button.textContent = code;
      }
    });
  }
}

function render() {
  window.__shotReady = false;
  const locationState = readLocation();

  if (locationState.route === 'deal') {
    const deal = deals.find((item) => item.id === locationState.id);
    root.innerHTML = deal ? dealHTML(deal, deals) : notFoundHTML(deals);
    document.title = deal ? `${deal.title} | DROP TRACE` : 'Deal not found | DROP TRACE';
    bindDeal();
  } else {
    state = locationState.state;
    root.innerHTML = boardHTML(deals, state);
    fitCardTitles(root);
    document.title = 'DROP TRACE | Black Friday deals, price checked';
    bindBoard();
  }

  window.scrollTo(0, 0);
  requestAnimationFrame(() => { window.__shotReady = true; });
}

document.addEventListener('keydown', (event) => {
  const tag = document.activeElement ? document.activeElement.tagName : '';
  const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  if (event.key === '/' && !typing) {
    const search = document.getElementById('search');
    if (search) {
      event.preventDefault();
      search.focus();
      search.select();
    }
  }
  if (event.key === 'Escape' && document.activeElement?.id === 'search') {
    const search = document.getElementById('search');
    if (search && search.value) {
      state.q = '';
      search.value = '';
      writeHash(state);
      refreshResults();
    }
    search?.blur();
  }
});

window.addEventListener('hashchange', render);
render();
