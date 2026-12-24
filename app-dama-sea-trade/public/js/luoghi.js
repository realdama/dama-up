/* Dama Sea Trade: porti e mercati del pesce con la loro posizione (gradi), per la mappa e per mettere un contatto sulla carta */
export const PORTI = [
  ['Mazara del Vallo', 37.6493, 12.5889], ['Sciacca', 37.5052, 13.0783], ['Porticello', 38.0848, 13.5406], ['Trapani', 38.0112, 12.5108], ['Siracusa', 37.0586, 15.2873], ['Catania', 37.4963, 15.0944], ['Milazzo', 38.2167, 15.2453], ['Lampedusa', 35.4985, 12.6046],
  ['Cagliari', 39.2085, 9.1098], ['Alghero', 40.5604, 8.3122], ['Carloforte', 39.1452, 8.3095],
  ['Gallipoli', 40.0553, 17.9831], ['Taranto', 40.4733, 17.2255], ['Molfetta', 41.2077, 16.5975], ['Manfredonia', 41.6237, 15.9207], ['Termoli', 42.0055, 14.9968],
  ['Pescara', 42.4681, 14.2273], ['San Benedetto del Tronto', 42.9576, 13.8889], ['Ancona', 43.6210, 13.5028], ['Cesenatico', 44.2057, 12.4004], ['Chioggia', 45.2190, 12.2830], ['Venezia', 45.4346, 12.3063], ['Trieste', 45.6485, 13.7620],
  ['Napoli', 40.8376, 14.2606], ['Pozzuoli', 40.8246, 14.1200], ['Gaeta', 41.2151, 13.5716], ['Terracina', 41.2829, 13.2594], ['Anzio', 41.4460, 12.6300], ['Fiumicino', 41.7702, 12.2290], ['Civitavecchia', 42.0932, 11.7888],
  ['Porto Santo Stefano', 42.4374, 11.1208], ['Livorno', 43.5510, 10.3000], ['Viareggio', 43.8622, 10.2420], ['La Spezia', 44.1040, 9.8260], ['Genova', 44.4090, 8.9250]
];
/* dove si compra all'ingrosso, lontano dal mare */
export const CITTA = [['Roma', 41.8933, 12.4829], ['Milano', 45.4642, 9.1896]];
export const LUOGHI = [...PORTI, ...CITTA];
export const luogo = n => LUOGHI.find(x => x[0].toLowerCase() === String(n || '').trim().toLowerCase()) || null;
