import { createRequire } from "node:module"; const pw = createRequire("/opt/npm-tools/node_modules/")("playwright");
const b = await pw.chromium.launch(), U = "http://localhost:4320";
for (const [n, t, m, sc] of [["alba", "2026-12-22T07:20:00+01:00", "casa", "light"], ["giorno", "2026-12-22T11:30:00+01:00", "casa", "light"], ["tramonto", "2026-12-22T17:10:00+01:00", "fuori", "dark"], ["notte", "2026-12-22T22:30:00+01:00", "notte", "dark"]]) {
  const c = await b.newContext({ ...pw.devices["iPhone 15"], defaultBrowserType: undefined, colorScheme: sc, locale: "it-IT", timezoneId: "Europe/Rome", serviceWorkers: "block" }), p = await c.newPage(); await p.clock.setFixedTime(new Date(t));
  await p.goto(U); await p.fill("[name=login]", "dama"); await p.fill("[name=password]", "provaprova"); await p.click(".entra .bot"); await p.waitForSelector("#barra"); await p.evaluate((m) => fetch("/api/modo", { method: "POST", headers: { "X-Dama": "1", "Content-Type": "application/json" }, body: JSON.stringify({ modo: m }) }), m); await p.waitForTimeout(900); await p.screenshot({ path: `/tmp/occhio/ora-${n}.png` }); await c.close();
}
await b.close();
