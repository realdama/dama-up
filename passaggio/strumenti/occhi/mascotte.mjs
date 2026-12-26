import fs from "fs"; import { createRequire } from "module"; const { chromium } = createRequire(import.meta.url)("playwright");
const S = "/tmp/claude-0/s/866451060960/scratchpad/"; const { dama } = await import(S + "logo/dama.js?" + Date.now());
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 420 }, deviceScaleFactor: 1 });
await p.setContent(`<body style="margin:0;background:linear-gradient(90deg,#e2eaff 50%,#0b2d96 50%);display:flex;gap:10px;padding:10px">${["felice", "attenta", "allarme", "dorme"].map((u) => `<div style="width:280px">${dama(u)}</div>`).join("")}</body>`); await p.waitForTimeout(300); await p.screenshot({ path: S + "occhi/mascotte.png" }); await b.close();
