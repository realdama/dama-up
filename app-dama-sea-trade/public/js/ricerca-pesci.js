/* Ricerca locale. Tenere separati nomi, schede di specie e guide commerciali:
   il mercato di un prodotto non identifica l'origine di un singolo lotto. */
import { chiave } from './aste.js';
const sinonimi = { carabineros:'carabinero', carabinieros:'carabinero', mazzara:'mazara', palombi:'palombo', gamberi:'gambero', rossi:'rosso', orate:'orata', allevate:'allevata', allevati:'allevato', spigole:'spigola', branzini:'branzino', scampi:'scampo', calamari:'calamaro' };
const normalizza = s => chiave(s).split(' ').map(x => Object.hasOwn(sinonimi,x) ? sinonimi[x] : x).join(' ');
export const notaCalibro = 'Carabineros Maxi, prima, seconda o terza scelta? Chiedi al fornitore quanti pezzi ci sono per kg e il peso netto della confezione. Confronta le offerte a parità di calibro.';
export function indicePesci(pesci, { SCHEDE, PRODOTTI }) {
  const specie = pesci.map(p => {
    const s = SCHEDE[p.k] || {};
    const nome = normalizza([p.nome,p.altri,p.latino,p.fao].join(' '));
    const extra = ['r','c','u','n','z','t'].flatMap(c=>s[c] || []);
    if (p.k === 'carabinero') extra.push('maxi prima seconda terza');
    return { p, nome, titolo:normalizza(p.nome), testo:normalizza([nome,...extra].join(' ')) };
  });
  const guide = PRODOTTI.map(x => ({
    x, titolo:normalizza(x.nome),
    testo:normalizza([x.nome, ...(x.tg || []).flat(), ...(x.pr || []).flatMap(([luogo,zona])=>[luogo,zona]),x.c].join(' '))
  }));
  return frase => {
    const q = normalizza(frase), parole = q.split(' ').filter(x=>x && !['di','del','della','da','al','alla','fao'].includes(x));
    if (!parole.length) return { pesci:[], prodotti:[], dentro:[] };
    const codice = q.match(/^fao ([a-z]{3})$/);
    if (codice) return { pesci:pesci.filter(p => chiave(p.fao) === codice[1]), prodotti:[], dentro:[] };
    const contiene = s => parole.every(x => (' '+s).includes(' '+x));
    const diretti = specie.filter(i=>contiene(i.nome));
    const grado = i => i.titolo===q ? 3 : chiave(i.p.fao)===q ? 2 : i.titolo.startsWith(q) ? 1 : 0;
    diretti.sort((a,b)=>grado(b)-grado(a));
    const trovati = new Set(diretti.map(i=>i.p.k));
    const dettagli = q.length < 4 ? [] : specie.filter(i=>!trovati.has(i.p.k) && contiene(i.testo));
    const prodotti = guide.filter(i=>contiene(i.titolo) || (q.length>=4 && contiene(i.testo)));
    const rilevanza = i => parole.filter(p => (' '+i.titolo).includes(' '+p)).length;
    dettagli.sort((a,b)=>rilevanza(b)-rilevanza(a));
    return { pesci:diretti.map(i=>i.p), prodotti:prodotti.map(i=>i.x), dentro:dettagli.slice(0,12).map(i=>i.p) };
  };
}
