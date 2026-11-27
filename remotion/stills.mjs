// Uso: node stills.mjs <Composizione> <cartella_out> <scala> <sec1> <sec2> ...  (un solo bundle, molti fotogrammi)
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'path';
const [comp, out, scale, ...secs] = process.argv.slice(2);
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const composition = await selectComposition({serveUrl, id: comp});
for (const s of secs) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(parseFloat(s) * composition.fps));
  await renderStill({composition, serveUrl, output: `${out}/s_${String(s).padStart(6, '0')}.png`, frame, scale: parseFloat(scale)});
  console.log('ok', s);
}
