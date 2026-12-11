// Usage : node run.mjs <port> <dossier-sortie> <idCertif>
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
import fs from 'fs';
const [,, port, out, id] = process.argv;
const pages = { accueil: '/', catalogue: '/certifications', fiche: `/certifications/${id}`, ressources: '/ressources', apropos: '/a-propos', connexion: '/connexion' };
fs.mkdirSync(out, { recursive: true });
const chrome = await chromeLauncher.launch({ chromePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', chromeFlags: ['--headless=new', '--no-sandbox'] });
const resume = {};
for (const [nom, chemin] of Object.entries(pages)) {
  for (const preset of ['mobile', 'desktop']) {
    const config = preset === 'desktop' ? (await import('lighthouse/core/config/desktop-config.js')).default : undefined;
    const r = await lighthouse(`http://localhost:${port}${chemin}`, { port: chrome.port, output: 'html', logLevel: 'error', onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'] }, config);
    const c = r.lhr.categories; const a = r.lhr.audits;
    resume[`${nom}-${preset}`] = {
      performance: Math.round(c.performance.score * 100), accessibilite: Math.round(c.accessibility.score * 100),
      bonnesPratiques: Math.round(c['best-practices'].score * 100), seo: Math.round(c.seo.score * 100),
      FCP: a['first-contentful-paint'].displayValue, LCP: a['largest-contentful-paint'].displayValue, TBT: a['total-blocking-time'].displayValue, CLS: a['cumulative-layout-shift'].displayValue,
      poids: a['total-byte-weight'].displayValue,
      echecs: Object.values(a).filter((x) => x.score !== null && x.score < 0.9 && x.scoreDisplayMode !== 'informative' && x.scoreDisplayMode !== 'manual' && x.scoreDisplayMode !== 'notApplicable').map((x) => x.id),
    };
    fs.writeFileSync(`${out}/${nom}-${preset}.html`, r.report);
  }
}
await chrome.kill();
fs.writeFileSync(`${out}/resume.json`, JSON.stringify(resume, null, 2));
for (const [k, v] of Object.entries(resume)) console.log(k.padEnd(20), 'P', v.performance, 'A', v.accessibilite, 'BP', v.bonnesPratiques, 'SEO', v.seo, '|', v.FCP, v.LCP, v.TBT, v.CLS, v.poids, '|', v.echecs.join(','));
