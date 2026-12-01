// Bundles the game into one self-contained HTML file (no backend needed).
// Usage: node scripts/build-demo.mjs  ->  demo/index.html
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = ['engine.js', 'lines.js', 'ui.js', 'simulator.js'];

const strip = (src) => src
  .split('\n')
  .filter((l) => !/^import\s.+from\s.+;$/.test(l.trim()))
  .join('\n')
  .replace(/^export\s+(const|function|class)/gm, '$1');

const code = files.map((f) => `// ---- ${f} ----\n` + strip(readFileSync(join(root, 'src/game', f), 'utf8'))).join('\n');

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hello, Inc. — 12 AI agents try to say hi</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Pixelify+Sans:wght@400;700&family=JetBrains+Mono:wght@400;700&display=swap">
<style>html,body{margin:0;background:#12141c}</style>
</head>
<body>
<div id="app"></div>
<script type="module">
${code}
const params = new URLSearchParams(location.search);
const speed = Number(params.get('speed')) || 1;
mountOffice(document.getElementById('app'), createSimulator({ speed }), {
  mode: 'DEMO · simulated workflows',
  defaultTask: params.get('task') || 'say hi',
  footer: 'Offline demo: a local simulator plays the same events the Inngest workflows publish. 12 agents · 12 durable workflows · 1 greeting.',
});
</script>
</body>
</html>
`;

mkdirSync(join(root, 'demo'), { recursive: true });
writeFileSync(join(root, 'demo/index.html'), html);
console.log('demo/index.html written,', html.length, 'bytes');
