/* Il "Tic tac" di sempre: orologio e carillon, generati al volo. Parte da solo al primo tocco, finché non lo spegni; tace mentre si detta. */
const K = 'ds.suono'; let ctx, master, pista, fonte = null, vuole = true; try { vuole = localStorage.getItem(K) !== 'no'; } catch {}
export const suona = () => vuole;
function compose(){
 // Meccanismo a due battiti al secondo, campane con parziali inarmoniche e cassa di legno.
 const sr=22050,n=24*sr,buf=ctx.createBuffer(2,n,sr),l=buf.getChannelData(0),r=buf.getChannelData(1);
 const campioni=new Map();
 function nota(at,key,vol,pan,mode=0){
  const k=key+"."+mode;
  let a=campioni.get(k);
  if(!a){
   const f=440*2**((key-69)/12),w=2*Math.PI*f,Len=Math.ceil(sr*[2.4,3.8,.06,2.1][mode]);
   a=new Float32Array(Len);
   for(let j=0;j<Len;j++){
    const t=j/sr,x=w*t;
    const y=mode===2?(Math.sin(x)+.65*Math.sin(1.73*x)+.22*Math.sin(2.42*x))*Math.exp(-t*122):
     mode===1?(Math.sin(x)+.28*Math.sin(2.002*x)+.3*Math.sin(.998*x))*Math.exp(-t*.92)*Math.min(1,t*7):
     mode===3?Math.exp(-t*3)*(Math.sin(x)+.16*Math.sin(2*x)+.05*Math.sin(3*x)):
     Math.exp(-t*2.15)*(Math.sin(x)+.34*Math.sin(1.0018*x)+Math.exp(-3.2*t)*(.32*Math.sin(2.756*x)+.14*Math.sin(5.41*x)+.055*Math.sin(8.9*x)));
    a[j]=y*Math.min(1,j/(mode===2?6:57),(Len-j)/400)
   }
   campioni.set(k,a)
  }
  const pos=Math.floor(at*sr);
  for(let i=0;i<a.length;i++){const j=(pos+i)%n,p=a[i]*vol;l[j]+=p*(1-pan);r[j]+=p*(1+pan)}
 }
 const legato=[[50,57,62,66],[45,52,61,64],[47,54,62,66],[43,50,59,62],[50,57,64,66],[45,52,61,64],[43,50,59,62],[45,52,57,64]];
 const tema=[[78,81,86,85],[81,76,73,76],[78,83,86,81],[79,74,71,74],[78,81,88,86],[85,81,76,73],[71,74,79,83],[81,76,73,76]];
 for(let i=0;i<48;i++)nota(.5*i,i%2?78:85,.071,i%2?.28:-.28,2);
 for(let m=0;m<8;m++){
  const t=m*3,c=legato[m];nota(t,c[0],.145,-.12,1);nota(t+.03,c[2],.062,.17,1);
  for(let i=0;i<6;i++)nota(t+i*.5,c[[0,1,2,3,2,1][i]],i%3===0?.12:.082,i%2?.23:-.23,3);
  tema[m].forEach((key,i)=>{const a=t+[.06,.81,1.56,2.56][i];nota(a,key,[.136,.09,.118,.074][i],.11);nota(a+.17,key,.022,-.3)});
 }
 return buf
}
function via(voluto) { if (!vuole || document.hidden || window.Insieme?.muto) return; if (fonte) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); return; } try {
 // da solo rispetta il tasto del silenzioso e la musica di altre app; se lo accendi tu si sente comunque
 const a = navigator.audioSession; if (a && (voluto === true || a.type === 'auto')) try { a.type = voluto === true ? 'playback' : 'ambient'; } catch {}
 if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = .45; master.connect(ctx.destination); } if (ctx.state !== 'running') ctx.resume().catch(() => {}); pista ??= compose(); const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = pista; src.loop = true; src.connect(g); g.connect(master); g.gain.value = 0; g.gain.linearRampToValueAtTime(.57, ctx.currentTime + .48); src.start(); fonte = { src, g }; } catch {} }
export function zitto() { if (!fonte) return; const { src, g } = fonte; fonte = null; try { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, .03); src.stop(ctx.currentTime + .15); } catch {} }
export const riprendi = via;
export function suono(si) { vuole = si; try { localStorage.setItem(K, si ? 'si' : 'no'); } catch {} si ? via(true) : zitto(); }
for (const e of ['click', 'keydown']) document.addEventListener(e, via); document.addEventListener('visibilitychange', () => document.hidden ? zitto() : ctx && via()); addEventListener('pagehide', zitto);
