/* Ricerca locale. Tenere separati nomi, schede di specie e guide commerciali:
   il mercato di un prodotto non identifica l'origine di un singolo lotto. */
import { chiave } from './aste.js';
const sinonimi = { carabineros:'carabinero', carabinieros:'carabinero', carabinerosmaxi:'carabinero maxi', momzabico:'mozambico', mozambique:'mozambico', mazzara:'mazara', palombi:'palombo', gamberi:'gambero', rossi:'rosso', orate:'orata', allevate:'allevata', allevati:'allevato', spigole:'spigola', branzini:'branzino', scampi:'scampo', calamari:'calamaro' };
const normalizza = s => chiave(s).split(' ').map(x => Object.hasOwn(sinonimi,x) ? sinonimi[x] : x).join(' ');
export const allevabile = s => /\ballevat[aeio]\b/i.test([s.z, ...(s.p || []).map(x=>x[0])].join(' '));
export const notaCalibro = 'Carabineros Maxi, prima, seconda o terza scelta? Chiedi al fornitore quanti pezzi ci sono per kg e il peso netto della confezione. Confronta le offerte a parità di calibro.';
// Alcune guide elencano più zone, altre solo il metodo di produzione.
const zoneDi = z => String(z).match(/\b\d{2}(?:\.\d+){0,2}\b/g) || [];
export const zonaGuida = z => zoneDi(z).length ? 'FAO ' + z : z;
export function indicePesci(pesci, { SCHEDE, PRODOTTI }) {
  const specie = pesci.map(p => {
    const s = SCHEDE[p.k] || {};
    const nome = normalizza([p.nome,p.altri,p.latino,p.fao].join(' '));
    const extra = ['r','c','u','n','z','t'].flatMap(c=>s[c] || []);
    if (p.k === 'carabinero') extra.push('maxi prima seconda terza');
    if (allevabile(s)) extra.push('allevato allevata allevamento');
    if (['orata','spigola'].includes(p.k)) extra.push('pescata pescato mare');
    if (p.k === 'gambero-rosso') extra.push('37.2.2 51 51.6');
    if (p.k === 'gambero-viola') extra.push('37.1.3 37.2.2');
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
    const zona = q.match(/^fao (\d{2}(?: \d+){0,2})$/);
    if (zona) {
      const area = zona[1].replaceAll(' ','.');
      const prodotti = PRODOTTI.filter(x=>(x.pr || []).some(([,z])=>zoneDi(z).some(codice=>codice===area || codice.startsWith(area+'.'))));
      const dentro = pesci.filter(p=>prodotti.some(x=>x.sp.includes(p.k)));
      return {pesci:[],prodotti,dentro};
    }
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
