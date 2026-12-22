// Iconos SVG de trazo (24×24), dibujados para este proyecto. Se insertan en cualquier elemento con data-ic="nombre".
const P = {
  camara: '<rect x="3" y="7" width="12" height="10" rx="2"/><path d="M15 11l6-3v8l-6-3"/>',
  reloj: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>',
  menu: '<path d="M4 6.5h16M4 12h16M4 17.5h16"/>',
  texto: '<path d="M4 5h16v11H11l-4.5 4V16H4z"/><path d="M8 9.2h8M8 12.2h5"/>',
  capas: '<path d="M12 3.5l9 4.8-9 4.8-9-4.8z"/><path d="M3.5 12.6L12 17l8.5-4.4M3.5 16.4L12 20.8l8.5-4.4"/>',
  regla: '<path d="M3 16.2L16.2 3 21 7.8 7.8 21z"/><path d="M7 12.2l2 2M10 9.2l2.6 2.6M13 6.2l2 2"/>',
  ayuda: '<path d="M8.8 9a3.3 3.3 0 116 1.8c-1 1.3-2.8 1.6-2.8 3.4"/><circle cx="12" cy="18" r=".6" fill="currentColor"/>',
  play: '<path d="M8 5.2v13.6L19 12z" fill="currentColor" stroke-linejoin="round"/>',
  pausa: '<path d="M8.5 5.5v13M15.5 5.5v13" stroke-width="3.4"/>',
  inicio: '<path d="M6 5.5v13"/><path d="M18.5 5.8v12.4L9 12z" fill="currentColor" stroke-linejoin="round"/>',
  cctv: '<path d="M3.5 9.5l12-4.5 2.6 6.6-12 4.5z"/><path d="M9 15l1.4 4H4"/><path d="M18 9.4l2.8 1"/>',
  columna: '<path d="M6 4h12M6 20h12M8 4v16M16 4v16M12 7v10"/>',
  bordillo: '<path d="M3 9h11a2 2 0 012 2v7h5"/><path d="M3 14h13M8.5 9v9"/>',
  luz: '<path d="M9 17.5h6M10 20.5h4M8.6 14.5a5.6 5.6 0 116.8 0c-.8.6-.9 1.4-.9 3h-5c0-1.6-.1-2.4-.9-3z"/>',
  puerta: '<path d="M6 21V3.5h12V21M3.5 21h17"/><circle cx="14.7" cy="12.5" r=".7" fill="currentColor"/>',
  tienda: '<path d="M4 10v10h16V10M3 9.5L5 4h14l2 5.5a2.6 2.6 0 01-4.5 0 3 3 0 01-4.5 0 3 3 0 01-4.5 0A2.6 2.6 0 013 9.5z"/>',
  ciudad: '<path d="M3.5 20.5V9h6v11.5M9.5 20.5V3.5h7v17M16.5 11h4v9.5M2.5 20.5h19M12 7.5h2M12 11h2M12 14.5h2M6 12.5h1M6 16h1"/>',
  planta: '<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M4 14h16M11 4v10"/><circle cx="15.5" cy="17" r=".8" fill="currentColor"/>',
  paseo: '<circle cx="13" cy="4.6" r="1.8"/><path d="M12.5 8.5l-1.2 6 3.4 2.6 1 4.4M11.3 14.5L8 21M12.5 8.5l-4 2-.8 3.4M12.7 9l2.6 3 3 .8"/>',
  cine: '<rect x="3.5" y="9" width="17" height="11" rx="1.5"/><path d="M3.8 9l16-4M8 8l-1.6-2.4M13 6.8l-1.6-2.4M18 5.5L16.6 3.6"/>',
  choque: '<path d="M12 2.8l2 5.4 5.5-1.9-2.7 5.1 4.4 3.4-5.7.3.3 5.7-3.8-4.2-3.8 4.2.3-5.7-5.7-.3 4.4-3.4L4.5 6.3 10 8.2z"/>',
};
export const icon = (n) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;
export const paintIcons = (root = document) => root.querySelectorAll('[data-ic]').forEach((e) => { e.insertAdjacentHTML('afterbegin', icon(e.dataset.ic)); e.removeAttribute('data-ic'); });
