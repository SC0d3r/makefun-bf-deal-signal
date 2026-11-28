// The two pages: the deal board and a single deal. Every string that comes from
// the parsed eBay data is escaped before it reaches the page.

import {
  auditStats,
  boardStats,
  cardTitle,
  checkClock,
  checkDay,
  checkStamp,
  discountOf,
  displayTitle,
  escapeHTML,
  countFor,
  medianFor,
  money,
  scoreOf,
  sourceLabel,
  storeLabel,
} from './format.js';
import { arrowIcon, categoryIcon, externalIcon, searchIcon } from './icons.js';

const CATEGORY_ORDER = ['Tech', 'Home', 'Fashion', 'Beauty', 'Outdoors', 'Fitness', 'Toys', 'Other'];
const DISCOUNTS = [
  { value: 0, label: 'Any discount' },
  { value: 20, label: '20% or more' },
  { value: 40, label: '40% or more' },
  { value: 50, label: '50% or more' },
  { value: 60, label: '60% or more' },
];
const SORTS = [
  { value: 'score', label: 'Deal score' },
  { value: 'discount', label: 'Biggest discount' },
  { value: 'price', label: 'Price low to high' },
  { value: 'checked', label: 'Recently checked' },
];

export const DEFAULT_STATE = { q: '', category: 'All', discount: 0, store: 'All', vs: 'all', sort: 'score' };

function uniqueStores(deals) {
  const counts = new Map();
  for (const deal of deals) counts.set(deal.store, (counts.get(deal.store) || 0) + 1);
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

function categoryCounts(deals) {
  const counts = new Map();
  for (const deal of deals) counts.set(deal.category, (counts.get(deal.category) || 0) + 1);
  return counts;
}

export function filterDeals(deals, state) {
  const tokens = state.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const out = deals.filter((deal) => {
    if (state.category !== 'All' && deal.category !== state.category) return false;
    if (state.store !== 'All' && deal.store !== state.store) return false;
    if (discountOf(deal) < state.discount) return false;
    if (state.vs === 'above' && scoreOf(deal).gapShown < 0) return false;
    if (state.vs === 'below' && scoreOf(deal).gapShown >= 0) return false;
    if (state.vs === 'routine' && scoreOf(deal).verdict !== 'Thin') return false;
    if (tokens.length) {
      const haystack = `${deal.title} ${deal.store} ${deal.category}`.toLowerCase();
      if (!tokens.every((token) => haystack.includes(token))) return false;
    }
    return true;
  });

  out.sort((a, b) => {
    if (state.sort === 'discount') return discountOf(b) - discountOf(a) || a.price - b.price;
    if (state.sort === 'price') return a.price - b.price || discountOf(b) - discountOf(a);
    if (state.sort === 'checked') {
      const time = new Date(b.checked).getTime() - new Date(a.checked).getTime();
      return time || scoreOf(b).score - scoreOf(a).score;
    }
    return scoreOf(b).score - scoreOf(a).score || discountOf(b) - discountOf(a) || a.price - b.price;
  });
  return out;
}

export function countLine(shown, total) {
  return `Showing ${shown} of ${total} deals`;
}

const VERDICT_WORD = { Standout: 'Great deal', Strong: 'Good deal', Fair: 'Fair price', Thin: 'Routine' };

const titleCanvas = document.createElement('canvas');
const titleCtx = titleCanvas.getContext('2d');

function linesUsed(words, maxW) {
  let lines = 1;
  let lineW = 0;
  for (const word of words) {
    const w = titleCtx.measureText(`${word} `).width;
    if (lineW === 0) lineW = w;
    else if (lineW + w <= maxW) lineW += w;
    else { lines += 1; lineW = w; }
    if (lines > 2) return lines;
  }
  return lines;
}

export function fitCardTitles(root) {
  const titles = [...root.querySelectorAll('.card-title')];
  if (titles.length === 0) return;
  const style = getComputedStyle(titles[0]);
  titleCtx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const maxW = titles[0].clientWidth - 2;
  if (maxW <= 0) return;
  for (const el of titles) {
    const text = el.textContent.replace(/\s+/g, ' ').trim();
    if (titleCtx.measureText(text).width <= maxW * 1.9) continue;
    const words = text.replace(/\u2026$/, '').trim().split(' ');
    while (words.length > 3 && linesUsed([...words, '\u2026'], maxW) > 2) words.pop();
    while (words.length > 3 && /[^A-Za-z0-9]+$/.test(words[words.length - 1])) words.pop();
    const CONNECTORS = new Set(['in', 'on', 'for', 'by', 'with', 'and', 'the', 'of', 'to', 'a', 'an', 'at', 'from', 'new', 'refurbished', 'used', 'open', 'box']);
    while (words.length > 3 && CONNECTORS.has(words[words.length - 1].toLowerCase())) words.pop();
    el.textContent = `${words.join(' ').replace(/[\s,;:|/\-]+$/, '')}\u2026`;
  }
}

function cardHTML(deal, index) {
  const score = scoreOf(deal);
  const off = score.discount.toFixed(1);
  const condition = deal.condition || 'Condition not stated';
  const caveat = /^(new)$/i.test(condition) ? '' : ' caveat';
  const verdictClass = score.verdict.toLowerCase();
  const barClass = score.verdict === 'Thin' ? 'routine' : (score.gapShown >= 0 ? 'above' : 'below');
  const barWord = score.verdict === 'Thin' ? 'Routine' : (score.gapShown >= 0 ? 'Above' : 'Below');
  const verdict = VERDICT_WORD[score.verdict] || score.verdict;
  const loading = index < 8 ? 'eager' : 'lazy';
  const priority = index < 4 ? 'high' : 'auto';
  return `<article class="deal-card">
  <a class="card-link" href="#/deal/${encodeURIComponent(deal.id)}" aria-label="${escapeHTML(deal.title)} at ${escapeHTML(deal.store)}, ${off}% off, deal score ${score.score}">
    <div class="card-media">
      <img src="${escapeHTML(deal.img)}" alt="${escapeHTML(deal.title)}" width="320" height="320" loading="${loading}" fetchpriority="${priority}" decoding="async">
      <span class="flag${score.verdict === 'Standout' ? ' hot' : ''}">${off}% off</span>
      <span class="score ${verdictClass}" title="Deal score ${score.score} of 100: ${verdict}"><span class="score-label">Deal score</span><b>${score.score}</b><small>${verdict}</small></span>
    </div>
    <div class="card-body">
      <span class="card-cat${caveat}">${escapeHTML(condition)}</span>
      <h2 class="card-title">${escapeHTML(cardTitle(deal))}</h2>
      <p class="card-meta"><b>${escapeHTML(storeLabel(deal.store))}</b> <span aria-hidden="true">&middot;</span> ${escapeHTML(deal.category)}</p>
      <div class="price-row"><strong class="price">${money(deal.price)}</strong><s class="was">${money(deal.was)}</s></div>
      <p class="card-verdict ${barClass}"><span class="cv-word">${barWord}</span><b class="cv-delta">${score.gapShown >= 0 ? '+' : '-'}${Math.abs(score.gapShown).toFixed(1)}</b><span class="cv-base">pts vs ${score.categoryMedian.toFixed(1)}% ${escapeHTML(deal.category)} median &middot; n=${countFor(deal.category)}</span></p>
      <div class="card-foot"><span class="checked">eBay Deals &middot; ${checkDay(deal.checked).replace(/ \d{4}$/, '')} ${checkClock(deal.checked)}</span></div>
    </div>
  </a>
  <a class="store-link" href="${escapeHTML(deal.url)}" target="_blank" rel="noopener" aria-label="Open this deal at ${escapeHTML(deal.store)}">Store ${externalIcon()}</a>
</article>`;
}

export function dealGridHTML(list) {
  if (list.length === 0) {
    return `<div class="no-results">
  <strong>No deal matches those filters.</strong>
  <span>Clear the search or widen the discount floor.</span>
  <a href="#/">Reset the board</a>
</div>`;
  }
  return list.map(cardHTML).join('\n');
}

function chip(label, value, active, extra = '') {
  return `<button type="button" class="chip${active ? ' active' : ''}" data-value="${escapeHTML(String(value))}" aria-pressed="${active}">${escapeHTML(label)}${extra}</button>`;
}

function storeOptions(deals, selected) {
  return uniqueStores(deals)
    .map(({ name, count }) => `<option value="${escapeHTML(name)}"${name === selected ? ' selected' : ''}>${escapeHTML(name)} (${count})</option>`)
    .join('');
}

function sortOptions(selected) {
  return SORTS
    .map((sort) => `<option value="${sort.value}"${sort.value === selected ? ' selected' : ''}>${escapeHTML(sort.label)}</option>`)
    .join('');
}

function footerHTML() {
  return `<footer class="site-foot">
  <p><b>DROP TRACE</b> reads the tile price and the previous price eBay posted. It never estimates a usual price and never invents a store link. Confirm condition, shipping and returns on the listing before you buy.</p>
  <p>Source page: <a href="https://www.ebay.com/deals" rel="noopener" target="_blank">eBay Deals</a>. Board built 27 Nov 2026.</p>
</footer>`;
}

export function boardHTML(deals, state) {
  const stats = boardStats(deals);
  const audit = auditStats(deals);
  const counts = categoryCounts(deals);
  const visible = filterDeals(deals, state);
  const checked = deals[0] ? deals[0].checked : '';
  const sortLabel = SORTS.find((sort) => sort.value === state.sort)?.label || 'Deal score';
  const categoryChips = [`<button type="button" class="chip${state.category === 'All' ? ' active' : ''}" data-value="All" aria-pressed="${state.category === 'All'}">All <span class="n">${deals.length}</span></button>`]
    .concat(CATEGORY_ORDER.map((category) => chip(category, category, state.category === category, ` <span class="n">${counts.get(category) || 0}</span>`)))
    .join('');
  const discountChips = DISCOUNTS
    .map((option) => chip(option.label, option.value, state.discount === option.value))
    .join('');
  const checkChips = [
    chip('Above median', 'above', state.vs === 'above', ` <span class="n">${audit.above}</span>`),
    chip('Below median', 'below', state.vs === 'below', ` <span class="n">${audit.below}</span>`),
    chip('Routine', 'routine', state.vs === 'routine', ` <span class="n">${audit.routine}</span>`),
  ].join('');

  return `<header class="masthead">
  <div class="mast-inner">
    <a class="brand" href="#/" aria-label="DROP TRACE home"><span class="brand-word">DROP <em>TRACE</em></span><span class="brand-tag">BF26 deal index</span></a>
    <p class="promise">Black Friday deals, traced to the price the store posted.</p>
    <div class="checked-line"><span class="pulse" aria-hidden="true"></span><span>eBay Deals read ${checkDay(checked)}, ${checkClock(checked)}</span></div>
  </div>
</header>

<section class="stats" aria-label="Board stats">
  <div class="stat"><b>${stats.total}</b><span>listings read</span></div>
  <div class="stat"><b>${stats.median}%</b><span>site median</span></div>
  <div class="stat best"><b>${stats.best}%</b><span>best discount</span></div>
  <div class="stat"><b>${audit.below}</b><span>below median</span></div>
  <div class="stat caught" title="Routine: no better than the category's usual discount"><b>${audit.routine}</b><span>routine discounts</span></div>
  <div class="stat shown"><b id="stat-shown">${visible.length}</b><span>shown now</span></div>
</section>

<section class="board-tools" aria-label="Search and filters">
  <div class="search-row">
    <label class="search-box">
      <span class="search-icon">${searchIcon()}</span>
      <span class="sr-only">Search deals</span>
      <input id="search" type="search" inputmode="search" autocomplete="off" value="${escapeHTML(state.q)}" placeholder="Search product, store or category">
      <button type="button" class="search-clear" id="clear-search" aria-label="Clear search"${state.q ? '' : ' hidden'}>&times;</button>
      <span class="kbd" aria-hidden="true">/</span>
    </label>
    <div class="result-count" id="result-count" aria-live="polite">${countLine(visible.length, deals.length)}</div>
    <div class="select-group">
      <label class="select-wrap"><span>Store</span><select id="store-select"><option value="All"${state.store === 'All' ? ' selected' : ''}>All stores</option>${storeOptions(deals, state.store)}</select></label>
      <label class="select-wrap"><span>Sort</span><select id="sort-select">${sortOptions(state.sort)}</select></label>
      <button type="button" class="clear-btn" id="clear-filters">Clear filters</button>
    </div>
  </div>

  <div class="filters">
    <div class="filter-group" id="category-chips">
      <span class="filter-label">Category</span>
      ${categoryChips}
    </div>
  </div>

  <div class="filters filters-split">
    <div class="filter-group" id="discount-chips">
      <span class="filter-label">Discount</span>
      ${discountChips}
    </div>
    <div class="filter-group" id="check-chips">
      <span class="filter-label">Check</span>
      ${checkChips}
    </div>
  </div>
</section>

<div class="board-head">
  <h1>Latest board</h1>
  <p><b id="result-summary">${countLine(visible.length, deals.length)}</b> <span aria-hidden="true">&middot;</span> <span id="audit-line">${audit.below} below median &middot; ${audit.routine} routine</span> <span aria-hidden="true">&middot;</span> Sorted by <span id="sort-label">${escapeHTML(sortLabel)}</span></p>
</div>

<main class="deal-grid" id="deal-grid">${dealGridHTML(visible)}</main>

${footerHTML()}`;
}

function familyKey(title) {
  return title
    .toLowerCase()
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/[^a-z0-9+ ]/g, ' ')
    .replace(/\b(refurbished|certified|open|box|used|excellent|good|very|condition|new|with|without|warranty|unlocked|all|colors|color|band|case|gb|tb|inch|in)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .slice(0, 5)
    .join(' ');
}

function familyDeals(deal, deals) {
  const key = familyKey(deal.title);
  if (!key) return [deal];
  return deals.filter((other) => familyKey(other.title) === key);
}

function compareHTML(deal, deals) {
  const family = familyDeals(deal, deals);
  if (family.length < 2) return '';
  const rows = family.map((other) => {
    const score = scoreOf(other);
    const current = other.id === deal.id;
    const condition = other.condition || 'Not stated';
    return `<tr${current ? ' class="current"' : ''}>
      <td><a href="#/deal/${encodeURIComponent(other.id)}">${escapeHTML(other.title)}</a>${current ? ' <span class="current-tag">This deal</span>' : ''}</td>
      <td>${escapeHTML(other.store)}</td>
      <td>${escapeHTML(condition)}</td>
      <td>${money(other.price)}</td>
      <td><s>${money(other.was)}</s></td>
      <td>${score.discount.toFixed(1)}%</td>
    </tr>`;
  }).join('');
  return `<section class="compare">
  <div class="section-head"><h2>Same product family</h2><span>${family.length} listings on this board</span></div>
  <div class="table-scroll">
    <table>
      <thead><tr><th>Listing</th><th>Store</th><th>Condition</th><th>Sale</th><th>Usual</th><th>Off</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </div>
</section>`;
}

function miniCardHTML(deal) {
  const score = scoreOf(deal);
  return `<a class="mini-card" href="#/deal/${encodeURIComponent(deal.id)}">
    <img src="${escapeHTML(deal.img)}" alt="${escapeHTML(deal.title)}" width="80" height="80" loading="lazy" decoding="async">
    <div>
      <span class="mini-store">${escapeHTML(deal.store)}</span>
      <h3>${escapeHTML(deal.title)}</h3>
      <p><b>${money(deal.price)}</b> <s>${money(deal.was)}</s> <span>${Math.round(score.discount)}% off</span></p>
    </div>
  </a>`;
}

function railHTML(deal, deals) {
  const more = deals
    .filter((other) => other.category === deal.category && other.id !== deal.id)
    .sort((a, b) => scoreOf(b).score - scoreOf(a).score)
    .slice(0, 8);
  if (more.length === 0) return '';
  return `<section class="rail">
  <div class="section-head"><h2>More ${escapeHTML(deal.category)} deals</h2><a href="#/?cat=${encodeURIComponent(deal.category)}">See all ${escapeHTML(deal.category)}</a></div>
  <div class="rail-track">${more.map(miniCardHTML).join('')}</div>
</section>`;
}

export function dealHTML(deal, deals) {
  const score = scoreOf(deal);
  const off = score.discount.toFixed(1);
  const saved = Math.max(0, Number(deal.was) - Number(deal.price));
  const verdictClass = score.verdict.toLowerCase();
  const gap = score.gapShown;
  const gapLabel = `${gap >= 0 ? '+' : ''}${gap.toFixed(1)} pts`;
  const condition = deal.condition || 'As listed';
  const promo = deal.promo || '';
  const checked = deal.checked;
  const source = sourceLabel(deal);

  const sidePanel = promo
    ? `<section class="panel promo-panel">
        <h2>Promo code from the section</h2>
        <p>The eBay Deals section named this code. The tile price does not include it, so confirm it at checkout.</p>
        <div class="promo-row"><code>${escapeHTML(promo)}</code><button type="button" class="copy-btn" data-copy="${escapeHTML(promo)}">Copy code</button></div>
      </section>`
    : `<section class="panel source-panel">
        <h2>How this was checked</h2>
        <dl class="source-list">
          <div><dt>Price checked</dt><dd>${checkStamp(checked)}</dd></div>
          <div><dt>Read from</dt><dd>${escapeHTML(source)}</dd></div>
          <div><dt>Listing</dt><dd>eBay item ${escapeHTML(deal.id)}</dd></div>
        </dl>
        <p>The sale price and the previous price are the two prices eBay posted on the tile. No estimate, coupon math or cross-store guess is added.</p>
      </section>`;

  return `<header class="masthead deal-mast">
  <div class="mast-inner">
    <a class="brand" href="#/" aria-label="DROP TRACE home"><span class="brand-word">DROP <em>TRACE</em></span><span class="brand-tag">BF26 deal index</span></a>
    <p class="promise">Black Friday deals, traced to the price the store posted.</p>
    <div class="checked-line"><span class="pulse" aria-hidden="true"></span><span>eBay Deals read ${checkDay(checked)}, ${checkClock(checked)}</span></div>
  </div>
</header>

<main class="deal-page">
  <nav class="breadcrumb" aria-label="Breadcrumb">
    <a href="#/">All deals</a><span aria-hidden="true">/</span>
    <a href="#/?cat=${encodeURIComponent(deal.category)}">${escapeHTML(deal.category)}</a><span aria-hidden="true">/</span>
    <span>${escapeHTML(deal.store)}</span>
  </nav>

  <section class="deal-hero">
    <div class="deal-side">
      <div class="deal-media">
        <div class="media-frame">
          <img src="${escapeHTML(deal.img)}" alt="${escapeHTML(deal.title)}" width="320" height="320" fetchpriority="high" decoding="async">
        </div>
      </div>
      <dl class="meta">
        <div><dt>Price checked</dt><dd>${checkStamp(checked)}</dd></div>
        <div><dt>Read from</dt><dd>${escapeHTML(source)}</dd></div>
        <div><dt>Listing</dt><dd>eBay item ${escapeHTML(deal.id)}</dd></div>
      </dl>
    </div>
    <div class="deal-intro">
      <p class="eyebrow">${categoryIcon(deal.category)}${escapeHTML(deal.category)} <span aria-hidden="true">/</span> deal detail</p>
      <h1 class="deal-title">${escapeHTML(displayTitle(deal))}</h1>
      <p class="deal-sold">Sold by <b>${escapeHTML(storeLabel(deal.store))}</b> <span aria-hidden="true">&middot;</span> Condition: ${escapeHTML(condition)}</p>

      <div class="price-panel">
        <div class="price-main">
          <span class="panel-label">Sale price</span>
          <strong class="sale-price">${money(deal.price)}</strong>
          <span class="was-line"><span class="was-label">Was</span> <s>${money(deal.was)}</s></span>
        </div>
        <div class="price-side"><strong class="save-badge"><span class="save-pct">${off}% OFF</span><span class="save-amt">Save ${money(saved)}</span></strong></div>
      </div>

      <div class="score-panel ${verdictClass}">
        <div class="big-score"><span class="big-score-word">Deal score</span><b>${score.score}</b><small>/100</small></div>
        <div class="score-copy">
          <span class="verdict ${verdictClass}">${VERDICT_WORD[score.verdict] || score.verdict}</span>
          <h2>${escapeHTML(deal.category)} check</h2>
          <p>${escapeHTML(score.reason)}</p>
        </div>
      </div>

      <div class="audit-strip" aria-label="Category audit">
        <div><b>${off}%</b><span>discount</span></div>
        <div><b>${score.categoryMedian.toFixed(1)}%</b><span>${escapeHTML(deal.category)} median</span></div>
        <div><b>${gapLabel}</b><span>vs median</span></div>
      </div>

      <a class="open-btn" href="${escapeHTML(deal.url)}" target="_blank" rel="noopener">Open at ${escapeHTML(deal.store)} ${externalIcon()}</a>
    </div>
  </section>

  <div class="detail-grid">
    <section class="panel math-panel">
      <h2>Price math</h2>
      <div class="math-line"><span>Usual price</span><b>${money(deal.was)}</b></div>
      <div class="math-line"><span>Sale price</span><b>${money(deal.price)}</b></div>
      <div class="math-line"><span>Amount saved</span><b>${money(saved)}</b></div>
      <div class="math-line"><span>Discount</span><b>${score.discount.toFixed(1)}% off</b></div>
      <p class="math-note">${money(saved)} divided by ${money(deal.was)} is ${score.discount.toFixed(1)}% off. That discount is compared with the ${escapeHTML(deal.category)} median of ${score.categoryMedian.toFixed(1)}%, a gap of ${gapLabel}.</p>
    </section>
    ${sidePanel}
  </div>

  ${compareHTML(deal, deals)}
  ${railHTML(deal, deals)}
  ${footerHTML()}
</main>`;
}

export function notFoundHTML(deals) {
  return `<header class="masthead">
  <div class="mast-inner">
    <a class="brand" href="#/" aria-label="DROP TRACE home"><span class="brand-word">DROP <em>TRACE</em></span><span class="brand-tag">BF26 deal index</span></a>
    <p class="promise">Black Friday deals, traced to the price the store posted.</p>
  </div>
</header>
<main class="missing">
  <span class="missing-code">404 / no trace</span>
  <h1>That deal is not on this board.</h1>
  <p>The listing id does not match any of the ${deals.length} deals parsed from the eBay Deals page.</p>
  <a class="open-btn" href="#/">Back to the board ${arrowIcon()}</a>
</main>
${footerHTML()}`;
}
