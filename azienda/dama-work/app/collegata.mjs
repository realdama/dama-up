/* Dama Work · che cosa Stelvio può vedere o fare al lavoro, un permesso alla volta. Li dà il responsabile, dal suo profilo e con il suo PIN.
   Come ci si collega sta in legame.mjs, uguale in tutte le app Dama; qui c'è solo quello che è del lavoro. */
import { legame } from './legame.mjs';

const conta = (n, uno, tanti) => n + ' ' + (n === 1 ? uno : tanti), no = (testo, stato = 400) => { throw Object.assign(new Error(testo), { stato }); };
const kg = g => g ? (g / 1000).toLocaleString('it-IT', { maximumFractionDigits: 1 }) + ' kg' : '', elenco = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l.at(-1);

/** o = { db, C, A, voci(tipo) → [{ id, …}], schede(), nome(uid), verifica(uid, pin), attesa() → profili da confermare, dimenticati() → PIN da rifare, segna(turno) } */
export function collegata(o) {
  const { C, A } = o, attive = () => o.schede().filter(x => !x.archiviata).sort((a, b) => a.ordine - b.ordine), ittico = () => Object.fromEntries(o.voci('ittico').map(({ id, ...v }) => [id, v]));
  const nomi = () => { const m = new Map(attive().map(x => [x.id, x.nome])); return id => m.get(id); };
  const lavoro = (da, a) => { const n = nomi(); return o.voci('turno').filter(t => t.tipo === 'lavoro' && t.giorno >= da && t.giorno <= a && n(t.scheda)).sort((x, y) => (x.giorno + x.da).localeCompare(y.giorno + y.da)); };

  return legame({
    app: 'ore', nome: 'Dama Work', db: o.db, segreto: 'PIN', stelvio: process.env.PROVA_STELVIO, capo: uid => uid === 'capo', chi: o.nome, verifica: o.verifica,
    permessi: {
      turni: {
        nome: 'Turni e ore', spiega: 'Chi è al lavoro adesso, i turni segnati e il totale delle ore', tipo: 'vedi', parole: 'turni turno lavoro lavora lavorano orari ore timbrature', conta: ['turno', 'turni'],
        leggi() {
          const g = C.oggi(), dom = C.piu(g, 1), n = nomi(), regole = new Map(attive().map(x => [x.id, x])), l = lavoro(g, C.piu(g, 14)), di = d => l.filter(t => t.giorno === d).length;
          const netto = t => C.calcola(t, C.regolaPer(regole.get(t.scheda), t.giorno.slice(0, 7))).netto, ore = da => C.hm(lavoro(da, g).reduce((s, t) => s + netto(t), 0));
          const qui = o.voci('timbro').filter(t => n(t.scheda)), via = o.voci('turno').filter(t => t.giorno === g && t.tipo !== 'lavoro' && n(t.scheda));
          return {
            frase: `${qui.length ? 'Al lavoro adesso: ' + elenco(qui.map(t => n(t.scheda))) + '. ' : ''}Oggi ${di(g) ? conta(di(g), 'turno', 'turni') : 'nessun turno segnato'}, domani ${di(dom) || 'nessuno'}.${via.length ? ' ' + via.map(t => `${n(t.scheda)}: ${C.TIPI[t.tipo].toLowerCase()}`).join(', ') + '.' : ''}`,
            totale: `${qui.length} al lavoro adesso, oggi ${conta(di(g), 'turno', 'turni')}, domani ${di(dom)}`, numeri: [['Oggi', ore(g)], ['Settimana', ore(C.lunedi(g))], ['Mese', ore(g.slice(0, 7) + '-01')]],
            righe: [...qui.map(t => ({ id: 't' + t.id, ic: '🟢', t: n(t.scheda), s: `${t.pause.some(p => !p.a) ? 'In pausa' : 'Al lavoro'}, entrata alle ${C.oraRoma(t.inizio)}` })), ...l.map(t => ({ id: t.id, ic: '👷', t: n(t.scheda), s: [t.nome, C.hm(netto(t)), +t.pausa ? `pausa ${t.pausa} min` : ''].filter(Boolean).join(' · '), giorno: t.giorno, ora: t.da, fine: t.a }))]
          };
        }
      },
      aste: {
        nome: 'Aste e mercati', spiega: 'Quando aprono e i lotti da seguire oggi, senza prezzi', tipo: 'vedi', parole: 'aste asta mercato mercati ittico pesce lotti lotto', conta: ['asta', 'aste'],
        leggi() {
          const T = ittico(), g = C.oggi(), ch = A.di(T, 'chiusura'), m = A.di(T, 'mercato'), righe = [];
          for (let i = 0; i < 8; i++) { const d = C.piu(g, i); for (const x of m) { const s = A.statoMercato(x, ch, d); if (['dopo', 'aperta'].includes(s.s)) righe.push({ id: `${x.id}-${d}`, ic: '⚓', t: x.nome, s: i ? x.dove || 'Asta' : s.t, giorno: d, ora: x.da, fine: x.a }); } }
          righe.sort((a, b) => (a.giorno + a.ora).localeCompare(b.giorno + b.ora)); const oggi = righe.filter(r => r.giorno === g), dom = righe.filter(r => r.giorno === C.piu(g, 1)), lotti = A.di(T, 'lotto').filter(x => x.giorno === g && x.stato === 'seguire');
          return {
            frase: `${oggi.length ? 'Oggi ' + elenco(oggi.map(r => `${r.t} alle ${r.ora}`)) : 'Oggi nessun’altra asta'}. Domani ${dom.length ? elenco(dom.map(r => `${r.t} alle ${r.ora}`)) : 'nessuna'}.${lotti.length ? ` ${conta(lotti.length, 'lotto', 'lotti')} da seguire oggi.` : ''}`,
            totale: `oggi ${conta(oggi.length, 'asta', 'aste')}, domani ${dom.length}, ${conta(lotti.length, 'lotto', 'lotti')} da seguire`, fare: lotti.length,
            righe: [...lotti.map(x => ({ id: x.id, ic: '🐟', t: x.specie, s: ['Lotto da seguire oggi', x.calibro, kg(x.g), T[x.mercato]?.nome].filter(Boolean).join(' · ') })), ...righe]
          };
        }
      },
      consegne: {
        nome: 'Richieste dei clienti', spiega: 'Che pesce serve, a chi e per quando, senza prezzi', tipo: 'vedi', parole: 'consegne consegna richieste richiesta clienti cliente consegnare', conta: ['consegna', 'consegne'],
        leggi() {
          const T = ittico(), g = C.oggi(), l = A.di(T, 'richiesta').filter(x => !x.chiusa).sort((a, b) => a.consegna.localeCompare(b.consegna)), tardi = l.filter(x => x.consegna < g).length, di = d => l.filter(x => x.consegna === d).length;
          return {
            frase: l.length ? `Da consegnare oggi ${di(g) || 'niente'}, domani ${di(C.piu(g, 1)) || 'niente'}. In tutto ${conta(l.length, 'richiesta aperta', 'richieste aperte')}${tardi ? `, ${tardi} in ritardo` : ''}.` : 'Nessuna richiesta aperta.',
            totale: `${conta(l.length, 'richiesta aperta', 'richieste aperte')}, ${di(g)} per oggi${tardi ? `, ${tardi} in ritardo` : ''}`, fare: tardi + di(g),
            righe: l.map(x => ({ id: x.id, ic: '🚚', t: x.specie, s: [T[x.cliente]?.nome, x.calibro, kg(x.g), x.consegna < g ? 'in ritardo' : ''].filter(Boolean).join(' · ') || 'Richiesta', giorno: x.consegna, ...(x.consegna < g && { tono: 'male' }) }))
          };
        }
      },
      conferme: {
        nome: 'Cose da confermare', spiega: 'Chi chiede un profilo o ha dimenticato il PIN. La conferma si fa in Dama Work', tipo: 'vedi', parole: 'conferme conferma confermare profili dimenticato',
        leggi() {
          const p = o.attesa(), d = o.dimenticati(), t = [p.length && conta(p.length, 'profilo da confermare', 'profili da confermare'), d.length && conta(d.length, 'PIN da rifare', 'PIN da rifare')].filter(Boolean).join(', ');
          return { frase: t ? t + '.' : 'Niente da confermare.', totale: t, fare: p.length + d.length, righe: [...p.map(x => ({ id: 'p' + x.id, ic: '🙋', t: x.nome, s: 'Chiede un profilo' })), ...d.map(x => ({ id: 'd' + x.id, ic: '🔑', t: x.nome || x.chi || 'Una persona', s: 'Ha dimenticato il PIN' }))] };
        }
      },
      segna: {
        nome: 'Segnare i turni', spiega: 'Li aggiunge a nome tuo nella scheda che scegli. Non cambia e non cancella niente', tipo: 'fai',
        azioni: {
          turno: {
            t: 'Turno', ic: '👷', campi: () => [{ k: 'scheda', t: 'Scheda', tipo: 'scelta', voci: attive().map(x => [x.id, x.nome]) }, { k: 'giorno', t: 'Giorno', tipo: 'data' }, { k: 'da', t: 'Entrata', tipo: 'ora' }, { k: 'a', t: 'Uscita', tipo: 'ora' }, { k: 'pausa', t: 'Pausa in minuti', tipo: 'numero', min: 0, max: 600, forse: true }],
            fai(v) {
              const g = C.oggi(); if (v.giorno < C.piu(g, -60) || v.giorno > C.piu(g, 180)) no('Quel giorno è troppo lontano: segnalo in Dama Work');
              const s = attive().find(x => x.id === v.scheda), r = C.regolaPer(s, v.giorno.slice(0, 7)), t = { scheda: s.id, giorno: v.giorno, tipo: 'lavoro', nome: '', da: v.da, a: v.a, pausa: Math.round(+v.pausa || 0), note: '' };
              t.pausaNotte = C.pausaNotteMinima(t, r); const c = C.calcola(t, r); if (c.err) no(c.err.replace(/\.$/, ''));
              const giaLi = o.voci('turno').filter(x => x.scheda === s.id && x.giorno === t.giorno), altro = giaLi[0]; if (giaLi.some(x => x.tipo === 'lavoro' && x.da === t.da && x.a === t.a)) return `${s.nome}: era già segnato`;
              if (!o.segna(t)) no('Turno non salvato: riprova', 500); const quando = t.giorno === g ? 'oggi' : t.giorno === C.piu(g, 1) ? 'domani' : t.giorno === C.piu(g, -1) ? 'ieri' : C.data(t.giorno).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
              return `${s.nome}: ${quando} dalle ${t.da} alle ${t.a}, ${C.hm(c.netto)}${altro ? `. Attenzione: quel giorno c’era già ${altro.tipo === 'lavoro' ? `un turno dalle ${altro.da} alle ${altro.a}` : C.TIPI[altro.tipo].toLowerCase()}` : ''}`;
            }
          }
        }
      }
    }
  });
}
