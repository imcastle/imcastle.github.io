const P = {
  play: '<path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8A.8.8 0 0 0 8 5.2z" fill="currentColor" stroke="none"/>',
  pause: '<rect x="6" y="5" width="4.4" height="14" rx="1.4" fill="currentColor" stroke="none"/><rect x="13.6" y="5" width="4.4" height="14" rx="1.4" fill="currentColor" stroke="none"/>',
  next: '<path d="M6 5.5v13l9-6.5z" fill="currentColor"/><path d="M18.5 5.5v13"/>',
  prev: '<path d="M18 5.5v13L9 12z" fill="currentColor"/><path d="M5.5 5.5v13"/>',
  reset: '<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M7.2 2.8v4.1H3.1"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/>',
  replay: '<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5"/><path d="M16.8 2.8v4.1h4.1"/>',
  up: '<path d="M6 14.5l6-6 6 6"/>',
  back: '<path d="M4 12h12a4 4 0 0 1 0 8h-3"/><path d="M8 7.5 3.5 12 8 16.5"/>',
  check: '<path d="M5 12.5 10 17.5 19.5 7"/>',
  abc: '<path d="M3 17 7 7l4 10M4.4 13.8h5.2"/><path d="M14 7v10h3.2a2.8 2.8 0 0 0 0-5.4H14h2.8a2.3 2.3 0 0 0 0-4.6z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
};
export const icon = (n) => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
