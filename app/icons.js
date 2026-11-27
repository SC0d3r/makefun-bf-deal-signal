// Inline category icons. Each one is a small, original line drawing that inherits
// the color around it, so the board loads no icon font and no remote image.

const PATHS = {
  Audio: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2.5" y="13" width="4" height="7" rx="1.4"/><rect x="17.5" y="13" width="4" height="7" rx="1.4"/>',
  Tech: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4M7 8h4M7 11h7"/>',
  Home: '<path d="M3.5 11.5 12 4l8.5 7.5"/><path d="M5.5 10.5V20h13v-9.5"/><path d="M10 20v-5h4v5"/>',
  Fashion: '<path d="M9 4.5 12 7l3-2.5 4 2.2-1.8 3.6-1.7-.8V20h-7V9.5l-1.7.8L5 6.7z"/>',
  Watches: '<circle cx="12" cy="12" r="6"/><path d="M12 9v3.2l2 1.3M9 3.5h6M9 20.5h6"/>',
  Beauty: '<path d="M9 3h6v3H9zM8 6h8l1.2 4.2V20H6.8V10.2z"/><path d="M9.5 12h5"/>',
  Tools: '<path d="M14.7 5.2a4.4 4.4 0 0 0-5.9 5.4L3.5 15.9l2.6 2.6 5.3-5.3a4.4 4.4 0 0 0 5.4-5.9l-2.5 2.5-2.4-.7-.7-2.4z"/>',
  Toys: '<rect x="3.5" y="12" width="7" height="8" rx="1"/><rect x="13.5" y="12" width="7" height="8" rx="1"/><rect x="8.5" y="3.5" width="7" height="7" rx="1"/><path d="M7 12V9.5M17 12V9.5"/>',
  Outdoors: '<path d="M2.5 19.5 9 7l4.2 7.2L15.5 11l6 8.5z"/><path d="M7.2 12.5 9 15l2-3"/>',
  Fitness: '<path d="M6.5 8.5v7M3.5 10v4M17.5 8.5v7M20.5 10v4M6.5 12h11"/>',
  Other: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
};

export function categoryIcon(category) {
  const path = PATHS[category] || PATHS.Other;
  return `<svg class="cat-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
}

export function searchIcon() {
  return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>';
}

export function arrowIcon() {
  return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
}

export function externalIcon() {
  return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5H5V6h5"/></svg>';
}
