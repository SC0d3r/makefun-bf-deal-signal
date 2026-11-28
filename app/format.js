// Money, percentages, dates and the honest deal score. The score compares a deal's
// discount with the median discount of the same category, so a routine sale never
// reads like an exceptional one.

import { deals } from './data.js';

export function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return map[char];
  });
}

export function money(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return '$0.00';
  return '$' + number.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function discountOf(deal) {
  const price = Number(deal.price);
  const was = Number(deal.was);
  if (!Number.isFinite(price) || !Number.isFinite(was) || was <= 0 || price >= was) return 0;
  return ((was - price) / was) * 100;
}

export function discountLabel(deal) {
  return Math.round(discountOf(deal)) + '%';
}

export function median(values) {
  const list = values.filter((value) => Number.isFinite(value)).slice().sort((a, b) => a - b);
  if (list.length === 0) return 0;
  const middle = Math.floor(list.length / 2);
  return list.length % 2 === 0 ? (list[middle - 1] + list[middle]) / 2 : list[middle];
}

const categoryMedians = new Map();
const categoryCounts = new Map();
for (const deal of deals) {
  if (!categoryMedians.has(deal.category)) categoryMedians.set(deal.category, []);
  categoryMedians.get(deal.category).push(discountOf(deal));
}
for (const [category, values] of categoryMedians) {
  categoryCounts.set(category, values.length);
  categoryMedians.set(category, median(values));
}
export function countFor(category) {
  return categoryCounts.get(category) || deals.length;
}

const overallMedian = median(deals.map(discountOf));

export function medianFor(category) {
  if (categoryMedians.has(category) && categoryMedians.get(category) > 0) return categoryMedians.get(category);
  return overallMedian;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parts(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return {
    year: date.getUTCFullYear(),
    month: MONTHS[date.getUTCMonth()],
    day: String(date.getUTCDate()).padStart(2, '0'),
    hour: String(date.getUTCHours()).padStart(2, '0'),
    minute: String(date.getUTCMinutes()).padStart(2, '0'),
  };
}

export function checkDay(iso) {
  const p = parts(iso);
  return p ? `${p.day} ${p.month} ${p.year}` : 'date not readable';
}

export function checkClock(iso) {
  const p = parts(iso);
  return p ? `${p.hour}:${p.minute} UTC` : 'time not readable';
}

export function checkStamp(iso) {
  const p = parts(iso);
  return p ? `${p.day} ${p.month} ${p.year}, ${p.hour}:${p.minute} UTC` : 'time not readable';
}

const scoreCache = new Map();

export function scoreOf(deal) {
  if (scoreCache.has(deal.id)) return scoreCache.get(deal.id);
  const discount = discountOf(deal);
  const categoryMedian = medianFor(deal.category);
  const gap = discount - categoryMedian;
  let verdict = 'Thin';
  if (discount >= 35 && gap >= 12) verdict = 'Standout';
  else if (discount >= 25 && gap >= 3) verdict = 'Strong';
  else if (discount >= 40) verdict = 'Fair';
  else if (discount >= 15 && gap >= -8) verdict = 'Fair';

  const numeric = clamp(Math.round(38 + discount * 0.42 + clamp(gap, -18, 18) * 0.9), 5, 98);
  const shownDiscount = discount.toFixed(1);
  const shownMedian = categoryMedian.toFixed(1);
  const gapShown = Number(shownDiscount) - Number(shownMedian);
  const shownGap = Math.abs(gapShown).toFixed(1);
  const relation = gapShown >= 0
    ? `${shownGap} points above`
    : `${shownGap} points below`;

  let reason;
  if (verdict === 'Standout') {
    reason = `${shownDiscount}% off is ${relation} the ${shownMedian}% median for ${deal.category}. That is a standout drop.`;
  } else if (verdict === 'Strong') {
    reason = `${shownDiscount}% off is ${relation} the ${shownMedian}% median for ${deal.category}. A strong low.`;
  } else if (verdict === 'Fair') {
    reason = gap >= 0
      ? `${shownDiscount}% off sits ${relation} the ${shownMedian}% median for ${deal.category}. Fair rather than exceptional.`
      : `${shownDiscount}% off is ${relation} the ${shownMedian}% median for ${deal.category}. Deep, but routine for this category.`;
  } else {
    reason = `${shownDiscount}% off is ${relation} the ${shownMedian}% median for ${deal.category}. Treat this as a routine or inflated sale.`;
  }

  const result = {
    discount,
    categoryMedian,
    gap,
    gapShown,
    score: numeric,
    verdict,
    reason,
  };
  scoreCache.set(deal.id, result);
  return result;
}

const KEEP_UPPER = new Set(['EDT', 'EDP', 'USB', 'LED', 'OLED', 'LCD', 'GPS', 'HDMI', 'SSD', 'HDD', 'CPU', 'GPU', 'RAM', 'SPF', 'RGB', 'NFC', 'SIM', 'ESIM', 'TV', 'PC', 'VR', 'AR', 'AI', 'GB', 'TB', 'MB', 'MAH', 'PSU', 'UHD', 'HD', '4K', '8K', 'XL', 'XXL', 'BMW', 'SUV', 'ATV']);

function normalizeCase(title) {
  return title.split(' ').map((word) => {
    const bare = word.replace(/[^A-Za-z]/g, '');
    if (bare.length < 4 || KEEP_UPPER.has(bare)) return word;
    if (!/^[A-Z0-9/&.-]+$/.test(word) || !/[A-Z]/.test(word)) return word;
    return word.charAt(0) + word.slice(1).toLowerCase();
  }).join(' ');
}

export function displayTitle(deal) {
  let title = String(deal.title || '').replace(/\s+/g, ' ').trim();
  const parts = title.split(' ');
  const last = parts[parts.length - 1] || '';
  const code = /^[A-Z0-9][A-Z0-9-]{5,}$/.test(last) && /[0-9]/.test(last);
  if (code && parts.length > 3 && title.length > 40) {
    title = parts.slice(0, -1).join(' ');
  }
  return normalizeCase(title.replace(/[\s,;:|/\-]+$/, '').trim());
}

export function storeLabel(store) {
  const value = String(store || '').trim();
  return /^ebay$/i.test(value) ? 'eBay marketplace' : value;
}

export function sourceLabel(deal) {
  const raw = String(deal.source || 'eBay Deals');
  if (/^eBay Deals/i.test(raw)) return 'eBay Deals (ebay.com/deals)';
  return raw
    .replace(/,\s*read\s+.*$/i, '')
    .replace(/\s*-\s*save\s.*$/i, '')
    .trim() || 'eBay Deals';
}

export function auditStats(list) {
  let below = 0;
  let above = 0;
  let routine = 0;
  let under15 = 0;
  for (const deal of list) {
    const score = scoreOf(deal);
    if (score.gapShown < 0) below += 1; else above += 1;
    if (score.verdict === 'Thin') routine += 1;
    if (score.discount < 15) under15 += 1;
  }
  return { total: list.length, below, above, routine, under15 };
}

export function cardTitle(deal) {
  const full = displayTitle(deal);
  const bar = full.indexOf(' | ');
  let title = bar > 24 ? full.slice(0, bar) : full;
  const letters = title.replace(/[^A-Za-z]/g, '');
  const upper = title.replace(/[^A-Z]/g, '').length;
  const budget = letters.length > 0 && upper / letters.length > 0.5 ? 64 : 74;
  if (title.length > budget) {
    const cut = title.slice(0, budget);
    const space = cut.lastIndexOf(' ');
    title = `${(space > 40 ? cut.slice(0, space) : cut).replace(/[\s,;:|/\-]+$/, '')}\u2026`;
  }
  return title;
}

export function boardStats(list) {
  const discounts = list.map(discountOf);
  const stores = new Set(list.map((deal) => deal.store));
  return {
    total: list.length,
    median: Math.round(median(discounts)),
    best: Math.round(Math.max(...discounts)),
    stores: stores.size,
  };
}
