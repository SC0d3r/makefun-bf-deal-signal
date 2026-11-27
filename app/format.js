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
for (const deal of deals) {
  if (!categoryMedians.has(deal.category)) categoryMedians.set(deal.category, []);
  categoryMedians.get(deal.category).push(discountOf(deal));
}
for (const [category, values] of categoryMedians) {
  categoryMedians.set(category, median(values));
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

export function displayTitle(deal) {
  let title = String(deal.title || '').replace(/\s+/g, ' ').trim();
  const parts = title.split(' ');
  const last = parts[parts.length - 1] || '';
  const code = /^[A-Z0-9][A-Z0-9-]{5,}$/.test(last) && /[0-9]/.test(last);
  if (code && parts.length > 3 && title.length > 40) {
    title = parts.slice(0, -1).join(' ');
  }
  return title.replace(/[\s,;:|/\-]+$/, '').trim();
}

export function sourceLabel(deal) {
  const raw = String(deal.source || 'eBay Deals');
  if (/^eBay Deals/i.test(raw)) return 'eBay Deals (ebay.com/deals)';
  return raw
    .replace(/,\s*read\s+.*$/i, '')
    .replace(/\s*-\s*save\s.*$/i, '')
    .trim() || 'eBay Deals';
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
