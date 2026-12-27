// I disegni di Dama Group: icone a tratto e Mr Dama, il personaggio del logo.
const T = {
  scacchi: '<path d="M4 4h16v16H4zM12 4v16M4 12h16"/><path d="M4 4h8v8H4zM12 12h8v8h-8z" fill="currentColor"/>',
  campana: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.500a2.200 2.200 0 0 0 4 0"/>',
  numeri: '<path d="M4 20h16"/><path d="M7 20v-7M12 20V5M17 20v-10" stroke-width="3.400"/>',
  social: '<path d="M4 10v4h3l8 4.500v-13L7 10z"/><path d="M8 14.500V19h3v-3M18.500 9a4 4 0 0 1 0 6"/>',
  corona: '<path d="M4 8l3.500 4L12 5l4.500 7L20 8l-1.700 10H5.700z"/><path d="M6 21h12"/>',
  su: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', avanti: '<path d="m9 5 7 7-7 7"/>', indietro: '<path d="m15 5-7 7 7 7"/>', piu: '<path d="M12 5v14M5 12h14"/>',
  attento: '<path d="M12 4 21 19.500H3z"/><path d="M12 10v4.500M12 17v.01"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.500v.01"/>',
  giro: '<path d="M20 11a8 8 0 0 0-14-4.500L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4.500L20 15M20 20v-5h-5"/>', copia: '<path d="M9 9h11v11H9z"/><path d="M5 15H4V4h11v1"/>', apri: '<path d="M13 5h6v6M19 5l-9 9"/><path d="M17 14v5H5V7h5"/>',
  condividi: '<path d="M12 15V4M8 7.500 12 3.500l4 4"/><path d="M7 11H5v9h14v-9h-2"/>', qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.500v2.500H14zM20 14v2M14 20h2M19 19h1v1h-1z"/>',
  scudo: '<path d="M12 3.500 19.500 6v6c0 4.700-3.200 7.300-7.500 8.700C7.700 19.300 4.500 16.700 4.500 12V6z"/><path d="m8.800 12 2.300 2.300 4.200-4.500"/>', salva: '<path d="M4 7c0-1.700 3.600-3 8-3s8 1.300 8 3-3.600 3-8 3-8-1.300-8-3z"/><path d="M4 7v10c0 1.700 3.600 3 8 3s8-1.300 8-3V7M4 12c0 1.700 3.600 3 8 3s8-1.300 8-3"/>',
  agente: '<circle cx="12" cy="9" r="3.800"/><path d="M4.500 21c0-4 3.300-6 7.500-6s7.500 2 7.500 6M5.800 10V9a6.200 6.200 0 0 1 12.400 0v1M18.200 10.500c0 2.500-1.700 3.500-4 3.500"/>',
  persone: '<circle cx="9" cy="8.500" r="3.500"/><path d="M3 20c0-3.500 2.700-5.500 6-5.500s6 2 6 5.500M16 5.500a3.200 3.200 0 0 1 0 6M17.500 14.800c2.200.6 3.500 2.300 3.500 5.200"/>', persona: '<circle cx="12" cy="8.500" r="4"/><path d="M4.500 20.500c0-4 3.300-6 7.500-6s7.500 2 7.500 6"/>',
  posta: '<path d="M3.500 6h17v12h-17z"/><path d="m4 7 8 6.500L20 7"/>', megafono: '<path d="M4 10v4h3l9 4.500v-13L7 10z"/><path d="M19 9.500v5M8 14.500l1 5h2.500l-1-4"/>', palazzo: '<path d="M5 20.500V4h9v16.500M14 9h5v11.500M3.500 20.500h17"/><path d="M8 8h3M8 12h3M8 16h3"/>',
  tavolozza: '<path d="M12 3.500a8.500 8.500 0 1 0 0 17c1.500 0 2-1 1.600-2.200-.6-1.700.4-3 2.200-3h2c1.700 0 2.700-1.200 2.700-3 0-5-4-8.800-8.500-8.800z"/><path d="M7.500 12v.01M9.500 7.800v.01M14.500 7.800v.01" stroke-width="3"/>', bollino: '<path d="M12 3.500 14.300 6l3.400-.3.300 3.400 2.500 2.300-2.500 2.300-.3 3.400-3.400-.3L12 19.300 9.700 16.800l-3.400.3-.3-3.400-2.500-2.300L6 9.100l.3-3.400 3.400.3z"/><path d="m9 11.500 2.200 2.200 3.800-4"/>',
  telefono: '<rect x="7" y="3" width="10" height="18" rx="2.200"/><path d="M11 18h2"/>', scarica: '<path d="M12 4v11M8 11.500l4 4 4-4"/><path d="M5 20h14"/>', cestino: '<path d="M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13"/>', orologio: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5.300l3.500 2"/>', chiave: '<circle cx="8.500" cy="14.500" r="4.500"/><path d="m12 11 7.500-7.500M16.500 6.500l2.500 2.500"/>', manda: '<path d="M4 12 20 4.500 15 20l-3.500-6z"/><path d="m11.500 14 4-5"/>', casa: '<path d="M4 11.500 12 4l8 7.500"/><path d="M6.500 10v10h11V10"/>',
};
export const ic = (n, l = 24) => `<svg class="ic" viewBox="0 0 24 24" width="${l}" height="${l}" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(T[n] || T.info).replace(/(\.\d*?)0+(?=[^\d])/g, "$1").replace(/\.(?=[^\d])/g, "")}</svg>`;

/* ---- Mr Dama: sempre intero; il bollo in alto dice come vanno le app ---- */
const BOLLI = { attenta: ["attento", "Qualcosa da guardare"], allarme: ["x", "Un’app è ferma"], dorme: ["", "È notte"] };
export function dama(umore = "felice", classe = "dama") {
  const [i, t] = BOLLI[umore] || []; return `<span class="${classe} ${umore}"><img src="/img/mr-dama.webp" width="364" height="400" alt="Mr Dama">${t ? `<b title="${t}">${i ? ic(i, 22) : "Zz"}</b>` : ""}</span>`;
}
