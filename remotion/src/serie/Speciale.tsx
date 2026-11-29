// Versione "speciale" del tonno intero (29/11/2026): stessa voce e stesse informazioni verificate, ma con la FORMULA del
// video di successo "Rosso o viola?" (skill sez. 0-bis): gancio a sfida con foto vere, identikit con ✓ sulle parole,
// colore per specie, sfondi con foto vere sfocate, timbri, finale TEAM a tre squadre che fa commentare.
import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile} from 'remotion';
import {H, W} from '../theme';
import {C_GIALLA, C_OBESO, C_ROSSO, CREAM, INK, ORANGE, OceanBack, Credito, clamp, sp} from './Kit5';

export const SPECIE = {
  rosso: {col: C_ROSSO, nome: 'TONNO ROSSO', foto: 'serie/rosso_linguadoca.jpg', pos: '50% 8%'},
  gialla: {col: C_GIALLA, nome: 'PINNA GIALLA', foto: 'vr2_gialla.jpg', pos: '50% 50%'},
  obeso: {col: C_OBESO, nome: 'TONNO OBESO', foto: 'vr2_obeso.jpg', pos: '78% 50%'},
} as const;
type Sp = keyof typeof SPECIE;
const ORD: Sp[] = ['rosso', 'gialla', 'obeso'];

const Pill: React.FC<{txt: string; bg: string; fg?: string; size?: number; style?: React.CSSProperties}> = ({txt, bg, fg = INK, size = 50, style}) => (
  <span style={{display: 'inline-block', background: bg, color: fg, fontFamily: 'Inter', fontWeight: 900, fontSize: size, padding: `${size * 0.2}px ${size * 0.55}px`, borderRadius: size, letterSpacing: 1, boxShadow: '0 14px 40px rgba(0,0,0,.45)', whiteSpace: 'nowrap', ...style}}>{txt}</span>
);

// banda orizzontale con foto vera della specie (gancio e finale)
const Banda: React.FC<{s: Sp; y: number; h: number; p: number; from: 1 | -1; f: number; label?: string; labelY?: number; dim?: number}> = ({s, y, h, p, from, f, label, labelY = 40, dim = 0.25}) => {
  const k = SPECIE[s];
  return (
    <div style={{position: 'absolute', left: 0, top: y, width: W, height: h, overflow: 'hidden', transform: `translateX(${(1 - p) * from * W}px)`}}>
      <Img src={staticFile(`img/${k.foto}`)} style={{width: W, height: h, objectFit: 'cover', objectPosition: k.pos, transform: `scale(${1.04 + f * 0.0012})`, filter: 'contrast(1.06) saturate(1.12)'}} />
      <AbsoluteFill style={{background: `linear-gradient(180deg, rgba(4,12,28,${dim + 0.25}) 0%, rgba(4,12,28,${dim}) 40%, rgba(4,12,28,${dim + 0.2}) 100%)`}} />
      {label && <div style={{position: 'absolute', left: 60, top: labelY}}><Pill txt={label} bg={k.col} fg={s === 'gialla' ? INK : '#fff'} size={56} /></div>}
      <Credito src={k.foto} style={y + h > 1600 ? {left: undefined, right: 16, bottom: undefined, top: 14} : {}} />
    </div>
  );
};

const Divisori: React.FC<{p: number; ys: number[]}> = ({p, ys}) => (
  <>{ys.map((y, i) => (
    <div key={i} style={{position: 'absolute', left: 0, top: y - 5, width: W, height: 10, background: `linear-gradient(90deg, ${C_ROSSO}, ${C_GIALLA}, ${C_OBESO})`, transform: `scaleX(${p})`, zIndex: 30}} />
  ))}</>
);

// ---------- GANCIO: tre tonni veri a confronto + "È TUTTO UGUALE?" → timbro "ASSOLUTAMENTE NO!" ----------
export const Gancio3: React.FC<{f: number; no: number}> = ({f, no}) => {
  const bh = H / 3;
  const q = sp(f - 6, 11, 200);
  const st = f - no;
  const ks = interpolate(st, [0, 5], [0, 1], {...clamp, easing: Easing.in(Easing.quad)});
  return (
    <AbsoluteFill style={{background: '#020a16'}}>
      {ORD.map((s, i) => (
        <Banda key={s} s={s} y={i * bh} h={bh} p={sp(f - i * 3, 14, 170)} from={i % 2 ? 1 : -1} f={f} label={SPECIE[s].nome} labelY={i === 0 ? 470 : 40} />
      ))}
      <Divisori p={sp(f - 9, 12, 200)} ys={[bh, 2 * bh]} />
      <div style={{position: 'absolute', top: 175, width: '100%', textAlign: 'center', zIndex: 40, opacity: Math.min(1, q * 2), transform: `scale(${0.7 + 0.3 * q})`}}>
        <Pill txt="IL TONNO È TUTTO UGUALE?" bg={ORANGE} size={58} />
      </div>
      {st >= 0 && (
        <div style={{position: 'absolute', top: 820, width: '100%', textAlign: 'center', zIndex: 45, opacity: Math.min(1, ks * 1.5), transform: `scale(${2.3 - 1.3 * ks}) rotate(-8deg)`}}>
          <div style={{display: 'inline-block', border: `12px solid ${C_ROSSO}`, borderRadius: 30, padding: '10px 44px 16px', background: 'rgba(255,255,255,.94)', color: C_ROSSO, fontFamily: 'Inter', fontWeight: 900, lineHeight: 1, boxShadow: `0 0 0 6px rgba(255,255,255,.94), 0 0 0 12px ${C_ROSSO}, 0 24px 70px rgba(0,0,0,.6)`}}>
            <div style={{fontSize: 52, letterSpacing: 6}}>ASSOLUTAMENTE</div>
            <div style={{fontSize: 170}}>NO!</div>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

// ---------- IDENTIKIT: foto vera in cornice colorata, nome, latino, righe ✓ che entrano SULLE parole ----------
export type Riga = [string, number, string?]; // testo, istante (s, tempi della parte), nota piccola
export const Identikit: React.FC<{f: number; at: (t: number) => number; s: Sp; num: string; latin: string; righe: Riga[]; foto?: string; pos?: string}> = ({f, at, s, num, latin, righe, foto, pos}) => {
  const k = SPECIE[s];
  const flip = interpolate(f, [0, 14], [90, 0], {...clamp, easing: Easing.out(Easing.back(1.2))});
  const nm = sp(f - 8, 12, 180);
  return (
    <>
      <OceanBack />
      <div style={{position: 'absolute', left: 80, top: 300, width: 920, height: 470, borderRadius: 26, overflow: 'hidden', border: `6px solid ${k.col}`, boxShadow: `0 0 60px ${k.col}55, 0 30px 80px rgba(0,0,0,.6)`, transform: `perspective(1400px) rotateY(${flip}deg)`, zIndex: 20}}>
        <Img src={staticFile(`img/${foto ?? k.foto}`)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos ?? k.pos, transform: `scale(${1.06 + f * 0.0008})`}} />
        <div style={{position: 'absolute', right: 18, top: 16, fontFamily: 'Inter', fontWeight: 900, fontSize: 30, color: s === 'gialla' ? INK : '#fff', background: k.col, padding: '6px 16px', borderRadius: 10, letterSpacing: 3}}>IDENTIKIT {num}</div>
        <div style={{position: 'absolute', left: 16, top: 16, fontFamily: 'Inter', fontWeight: 800, fontSize: 22, color: '#fff', background: 'rgba(5,12,24,.65)', padding: '5px 12px', borderRadius: 8, letterSpacing: 2}}>FOTO REALE</div>
        <Credito src={foto ?? k.foto} />
      </div>
      <div style={{position: 'absolute', left: 80, top: 795, opacity: nm, transform: `translateY(${(1 - nm) * 30}px)`, zIndex: 25}}>
        <div style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 88, color: k.col, lineHeight: 1, textShadow: '0 6px 30px rgba(0,0,0,.6)'}}>{k.nome}</div>
        <div style={{fontFamily: 'Cinzel', fontWeight: 600, fontSize: 30, color: 'rgba(230,236,248,.85)', letterSpacing: 4, marginTop: 8}}>{latin}</div>
      </div>
      {righe.map(([txt, t, nota], i) => {
        const lf = f - at(t);
        if (lf < 0) return null;
        const p = sp(lf, 13, 200);
        return (
          <div key={i} style={{position: 'absolute', left: 80, top: 965 + i * 92, display: 'flex', alignItems: 'center', gap: 22, transform: `translateX(${(1 - p) * -700}px)`, opacity: Math.min(1, p), zIndex: 25}}>
            <svg width={56} height={56} viewBox="0 0 56 56">
              <circle cx="28" cy="28" r="26" fill={k.col} />
              <path d="M16 29 L25 38 L41 19" stroke={s === 'gialla' ? INK : '#fff'} strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="44" strokeDashoffset={44 * (1 - interpolate(lf, [3, 10], [0, 1], clamp))} />
            </svg>
            <div>
              <div style={{fontFamily: 'Inter', fontWeight: 900, fontSize: 50, color: '#fff', letterSpacing: 1, lineHeight: 1, textShadow: '0 4px 16px rgba(0,0,0,.6)'}}>{txt}</div>
              {nota && <div style={{fontFamily: 'Inter', fontWeight: 600, fontSize: 26, color: 'rgba(230,236,248,.8)', marginTop: 6}}>{nota}</div>}
            </div>
          </div>
        );
      })}
    </>
  );
};

// ---------- TIMBRI su foto vera ----------
export type Timbro = [string, number, number, number, string]; // testo, istante, x, y, colore
export const Timbri: React.FC<{f: number; at: (t: number) => number; foto: string; pos?: string; titolo: string; items: Timbro[]}> = ({f, at, foto, pos = '50% 50%', titolo, items}) => {
  const tk = sp(f, 15, 210);
  return (
    <>
      <AbsoluteFill style={{overflow: 'hidden'}}>
        <Img src={staticFile(`img/${foto}`)} style={{width: W, height: H, objectFit: 'cover', objectPosition: pos, transform: `scale(${1.1 + f * 0.0015})`, filter: 'contrast(1.06) saturate(1.1) brightness(.7)'}} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(4,12,28,.85), rgba(4,12,28,.25) 30%, rgba(4,12,28,.35) 70%, rgba(4,12,28,.9))'}} />
      <Credito src={foto} style={{left: 54, bottom: undefined, top: 1500}} />
      <div style={{position: 'absolute', left: 54, top: 300, transform: `translateX(${(1 - Math.min(1, tk)) * -760}px)`, zIndex: 40}}>
        <div style={{display: 'inline-block', background: CREAM, color: INK, border: `5px solid ${ORANGE}`, borderRadius: 14, padding: '10px 24px', fontFamily: 'Inter', fontWeight: 900, fontSize: 50, boxShadow: '0 8px 0 #b56d14, 0 14px 30px rgba(0,0,0,.45)', whiteSpace: 'nowrap'}}>{titolo}</div>
      </div>
      {items.map(([t, s, x, y, col], i) => {
        const lf = f - at(s);
        if (lf < 0) return null;
        const p = interpolate(lf, [0, 5], [0, 1], {...clamp, easing: Easing.in(Easing.quad)});
        return (
          <div key={i} style={{position: 'absolute', left: x, top: y, transform: `translate(-50%, 0) scale(${2.4 - 1.4 * p}) rotate(${-12 + i * 9}deg)`, opacity: Math.min(1, p * 1.5), zIndex: 45}}>
            <div style={{border: `9px solid ${col}`, borderRadius: 26, padding: '12px 32px', color: col, fontFamily: 'Inter', fontWeight: 900, fontSize: 80, letterSpacing: 5, background: 'rgba(255,255,255,.93)', boxShadow: `0 0 0 5px rgba(255,255,255,.93), 0 0 0 9px ${col}, 0 20px 60px rgba(0,0,0,.5)`, whiteSpace: 'nowrap'}}>{t}</div>
          </div>
        );
      })}
    </>
  );
};

// timbro singolo sopra una scena esistente (es. "TRACCIATO" sulla foto del tonno pescato)
export const TimbroSolo: React.FC<{lf: number; text: string; x: number; y: number; col: string; rot?: number}> = ({lf, text, x, y, col, rot = -10}) => {
  if (lf < 0) return null;
  const p = interpolate(lf, [0, 5], [0, 1], {...clamp, easing: Easing.in(Easing.quad)});
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%, 0) scale(${2.4 - 1.4 * p}) rotate(${rot}deg)`, opacity: Math.min(1, p * 1.5), zIndex: 45}}>
      <div style={{border: `8px solid ${col}`, borderRadius: 22, padding: '10px 28px', color: col, fontFamily: 'Inter', fontWeight: 900, fontSize: 70, letterSpacing: 5, background: 'rgba(255,255,255,.93)', boxShadow: `0 0 0 5px rgba(255,255,255,.93), 0 0 0 8px ${col}, 0 20px 60px rgba(0,0,0,.5)`, whiteSpace: 'nowrap'}}>{text}</div>
    </div>
  );
};

// ---------- FINALE: TEAM ROSSO / TEAM PINNA GIALLA / TEAM OBESO + "SCRIVILO NEI COMMENTI" ----------
export const Team3: React.FC<{f: number; at: (t: number) => number; tb: [number, number, number]; scrivi: number}> = ({f, at, tb, scrivi}) => {
  const bh = H / 3;
  const q = sp(f - 2, 12, 200);
  const bub = sp(f - at(scrivi), 9, 190);
  return (
    <AbsoluteFill style={{background: '#020a16', opacity: interpolate(f, [0, 5], [0, 1], clamp)}}>
      {ORD.map((s, i) => {
        const lf = f - at(tb[i]) + 2;
        if (lf < 0) return null;
        return <Banda key={s} s={s} y={i * bh} h={bh} p={sp(lf, 14, 170)} from={i % 2 ? 1 : -1} f={f} label={'TEAM ' + SPECIE[s].nome.replace('TONNO ', '')} labelY={i === 0 ? 470 : 40} dim={0.3} />;
      })}
      <Divisori p={sp(f - at(tb[1]), 12, 200)} ys={[bh, 2 * bh]} />
      <div style={{position: 'absolute', top: 185, width: '100%', textAlign: 'center', zIndex: 40, opacity: Math.min(1, q * 2), transform: `scale(${0.75 + 0.25 * q})`}}>
        <Pill txt="E TU, QUALE HAI ASSAGGIATO?" bg={CREAM} size={50} />
      </div>
      {f >= at(scrivi) && (
        <div style={{position: 'absolute', top: 1420, width: '100%', textAlign: 'center', zIndex: 45, transform: `scale(${bub})`, transformOrigin: '50% 100%'}}>
          <div style={{display: 'inline-block', position: 'relative', background: '#fff', color: INK, fontFamily: 'Inter', fontWeight: 900, fontSize: 54, padding: '20px 40px', borderRadius: 40, boxShadow: '0 18px 50px rgba(0,0,0,.55)'}}>
            SCRIVILO NEI COMMENTI 👇
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

// ---------- LA FAMIGLIA con FOTO VERE (29/11, l'utente: "alcune immagini non sembrano vere"): tre strisce fotografiche
// al posto dei tre tonni disegnati. dim = specie in secondo piano, corona = il re (tonno rosso), q = punto di domanda.
export const Famiglia: React.FC<{lf: number; y0?: number; h?: number; labels?: boolean; dim?: Sp[]; corona?: boolean; q?: boolean}> = ({lf, y0 = 420, h = 900, labels = true, dim = [], corona = false, q = false}) => {
  const gap = 22, hh = (h - 2 * gap) / 3;
  const POS: Record<Sp, string> = {rosso: '50% 48%', gialla: '50% 50%', obeso: '55% 50%'};
  return (
    <>
      {ORD.map((s, i) => {
        const k = SPECIE[s], p = sp(lf - 5 * i, 14, 170), y = y0 + i * (hh + gap);
        if (lf - 5 * i < 0) return null;
        const scuro = dim.includes(s);
        return (
          <div key={s} style={{position: 'absolute', left: 70, top: y, width: 940, height: hh, borderRadius: 20, overflow: 'hidden', border: `5px solid ${k.col}`,
            boxShadow: `0 0 40px ${k.col}44, 0 20px 50px rgba(0,0,0,.55)`, transform: `translateX(${(1 - Math.min(1, p)) * (i % 2 ? 1 : -1) * 1100}px)`, opacity: scuro ? 0.35 : 1, zIndex: 20}}>
            <Img src={staticFile(`img/${k.foto}`)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: POS[s], transform: `scale(${1.04 + lf * 0.0008})`, filter: scuro ? 'grayscale(.7)' : undefined}} />
            {labels && <div style={{position: 'absolute', left: 16, bottom: 30}}><Pill txt={k.nome} bg={k.col} fg={s === 'gialla' ? INK : '#fff'} size={36} /></div>}
            <Credito src={k.foto} style={{left: undefined, right: 14, bottom: 8}} />
          </div>
        );
      })}
      {corona && lf > 12 && <div style={{position: 'absolute', left: 880, top: y0 - 60, fontSize: 110, transform: `rotate(18deg) scale(${Math.min(1, sp(lf - 12, 9, 220))})`, zIndex: 30}}>👑</div>}
      {q && lf > 8 && <div style={{position: 'absolute', left: 0, right: 0, top: y0 + h / 2 - 170, textAlign: 'center', fontFamily: 'Inter', fontWeight: 900, fontSize: 300, color: '#ffd46b',
        textShadow: '0 10px 0 #8a5a12, 0 20px 50px rgba(0,0,0,.7)', transform: `scale(${Math.min(1, sp(lf - 8, 9, 220))})`, zIndex: 30}}>?</div>}
    </>
  );
};
