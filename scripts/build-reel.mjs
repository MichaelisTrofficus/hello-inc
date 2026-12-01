// Builds media/reel.html: a 9:16 scene with the live system diagram on top
// and the office below, auto-playing the simulator. Used to record the GIF/MP4.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const strip = (src) => src.split('\n').filter((l) => !/^import\s.+from\s.+;$/.test(l.trim())).join('\n').replace(/^export\s+(const|function|class)/gm, '$1');
const code = ['engine.js', 'lines.js', 'simulator.js'].map((f) => strip(readFileSync(join(root, 'src/game', f), 'utf8'))).join('\n');
const dataUri = (f) => 'data:image/png;base64,' + readFileSync(join(root, 'media', f)).toString('base64');
// reel.html = 9:16 (Reels/Shorts), linkedin.html = 4:5 (LinkedIn feed)
for (const [tplName, out] of [['reel-template.html', 'reel.html'], ['linkedin-template.html', 'linkedin.html'], ['primitives-template.html', 'primitives.html']]) {
  const tpl = readFileSync(join(root, 'media', tplName), 'utf8');
  writeFileSync(
    join(root, 'media', out),
    tpl.replace('/*MODULES*/', () => code).replace('/*LOGO*/', () => dataUri('logo.png')).replace('/*MASCOT*/', () => dataUri('mascot.png')).replace('/*INNGEST*/', () => dataUri('inngest-lockup.png')).replace('/*LOGOTIGHT*/', () => dataUri('logo-tight.png')),
  );
  console.log(`media/${out} written`);
}
