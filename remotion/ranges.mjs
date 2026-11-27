// Uso: node ranges.mjs <Composizione> <cartella_out> a-b c-d ... : rende solo alcuni intervalli di fotogrammi (un solo bundle)
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import path from 'path';
const [comp, out, ...ranges] = process.argv.slice(2);
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const composition = await selectComposition({serveUrl, id: comp});
for (const r of ranges) {
  const [a, b] = r.split('-').map(Number);
  await renderMedia({composition, serveUrl, codec: 'h264', crf: 16, muted: true, concurrency: 4, frameRange: [a, b], outputLocation: `${out}/seg_${a}_${b}.mp4`});
  console.log('ok', r);
}
