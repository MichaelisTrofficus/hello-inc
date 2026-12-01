// Hello, Inc. — page UI around the office canvas.
// mountOffice(root, transport) works with any transport that can:
//   start(task) -> Promise, action(name) -> void, subscribe(cb) -> unsubscribe
// The demo uses a local simulator; the real app uses Inngest + Realtime.

import { createOffice, AGENTS } from './engine.js';

const CSS = `
.hi-root{--bg:#12141c;--panel:#1b1e2a;--line:#2c3044;--text:#ece8dd;--muted:#a3a9bd;--amber:#f5b544;--red:#ef5a5a;--green:#5ad19a;
  background:var(--bg);color:var(--text);font-family:'JetBrains Mono',ui-monospace,monospace;min-height:100vh;box-sizing:border-box;padding:18px 22px;display:flex;flex-direction:column;gap:14px}
.hi-root *{box-sizing:border-box}
.hi-head{display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between}
.hi-brand{font-family:'Press Start 2P',monospace;font-weight:400;font-size:22px;color:var(--amber);line-height:1.1}
.hi-sub{font-size:12px;color:var(--muted);margin-top:4px}
.hi-form{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.hi-form label{font-size:12px;color:var(--muted)}
.hi-order{display:inline-flex;align-items:center;height:44px;padding:0 14px;background:var(--panel);border:2px solid #3a3f55;font:700 14px 'JetBrains Mono',monospace;color:var(--text)}
.hi-byok{flex-basis:100%;font:12px 'JetBrains Mono',monospace;color:var(--text)}.hi-byok summary{cursor:pointer;opacity:.8}.hi-byok .hi-input{margin-top:6px;width:360px}.hi-byok small{display:block;margin-top:4px;opacity:.7;max-width:480px}
.hi-input{height:44px;width:260px;max-width:60vw;padding:0 12px;background:var(--panel);color:var(--text);border:2px solid #3a3f55;font:14px 'JetBrains Mono',monospace}
.hi-btn{height:44px;padding:0 16px;border:0;font:700 13px 'JetBrains Mono',monospace;cursor:pointer;background:var(--amber);color:#141414;box-shadow:3px 3px 0 #7a5a1c}
.hi-btn:active{transform:translate(2px,2px);box-shadow:1px 1px 0 #7a5a1c}
.hi-btn:disabled{opacity:.35;cursor:not-allowed;transform:none}
.hi-btn.ghost{background:#2a2e40;color:var(--text);box-shadow:3px 3px 0 #0c0d12}
.hi-btn.danger{background:var(--red);box-shadow:3px 3px 0 #7a2323}
.hi-btn.pulse:not(:disabled){animation:hipulse 1s steps(2) infinite}
@keyframes hipulse{50%{background:#fff3c4}}
.hi-clock{text-align:right}
.hi-clock b{font-family:'Press Start 2P',monospace;font-weight:400;font-size:16px;line-height:1.3;display:block}
.hi-clock span{font-size:11px;color:var(--muted)}
.hi-main{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start}
.hi-stage{flex:999 1 640px;min-width:0;background:var(--panel);border:2px solid var(--line);padding:10px}
.hi-stagebar{display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin-bottom:8px}
.hi-live{color:var(--green)}
.hi-canvaswrap{position:relative;overflow-x:auto}
.hi-canvas{display:block;width:100%;max-width:960px;min-width:640px;image-rendering:pixelated;margin:0 auto}
.hi-final{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(12,13,18,.72)}
.hi-final.on{display:flex}
.hi-card{background:#f4efe3;color:#141414;border:4px solid #141414;box-shadow:8px 8px 0 #141414;padding:22px 26px;max-width:440px;text-align:center}
.hi-card h2{font-family:'Press Start 2P',monospace;font-weight:400;font-size:19px;line-height:1.3;margin:0 0 10px}
.hi-card .big{font-family:'Press Start 2P',monospace;font-weight:400;font-size:30px;margin:14px 0;color:#7a1f1f}
.hi-card p{margin:6px 0;font-size:13px;line-height:1.45}
.hi-controls{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.hi-side{flex:1 1 330px;min-width:0;display:flex;flex-direction:column;gap:14px}
.hi-box{background:var(--panel);border:2px solid var(--line);padding:14px}
.hi-box h3{font-family:'Press Start 2P',monospace;font-size:11px;color:var(--amber);margin:0 0 12px;font-weight:400}
.hi-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.hi-stat small{display:block;font-size:11px;color:var(--muted)}
.hi-stat b{font-family:'Press Start 2P',monospace;font-weight:400;font-size:14px;line-height:1.6}
.hi-steps{display:flex;flex-direction:column;gap:9px;font-size:12px;line-height:1.4;max-height:330px;overflow:auto}
.hi-step{display:flex;gap:10px}
.hi-step i{font-style:normal;font-weight:700;width:16px;flex-shrink:0}
.hi-step code{display:block;color:var(--muted);font-size:11px}
.hi-log{display:flex;flex-direction:column;gap:5px;font-size:11px;line-height:1.45;max-height:220px;overflow:auto}
.hi-log b{font-weight:700}
.hi-empty{color:var(--muted);font-size:12px}
.hi-foot{font-size:11px;color:var(--muted)}
.hi-banner{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;justify-content:center;text-align:center;margin:-18px -22px 0;padding:9px 16px;background:#000;border-bottom:2px solid var(--line);color:var(--text);text-decoration:none;font-size:12px}
.hi-banner b{font-weight:700;font-size:14px;color:#fff}
.hi-banner em{font-style:normal;color:#ff8f80}
.hi-banner u{color:var(--amber);text-underline-offset:3px}
.hi-banner:hover u{color:#fff}
.hi-about{position:fixed;inset:0;z-index:50;display:none;align-items:center;justify-content:center;padding:18px;background:rgba(12,13,18,.82)}
.hi-about.on{display:flex}
.hi-aboutcard{position:relative;width:min(640px,100%);max-height:calc(100vh - 36px);overflow:auto;background:#f4efe3;color:#141414;border:4px solid #141414;box-shadow:8px 8px 0 #141414;padding:22px 26px;font-size:13px;line-height:1.5}
.hi-aboutcard h2{font-family:'Press Start 2P',monospace;font-weight:400;font-size:18px;line-height:1.3;margin:0 0 12px}
.hi-aboutcard h3{font-size:15px;margin:16px 0 6px;color:#7a1f1f}
.hi-aboutcard p{margin:8px 0}
.hi-aboutcard ol{margin:6px 0 0;padding-left:22px}
.hi-aboutcard li{margin:2px 0}
.hi-aboutcard a{color:#7a1f1f;font-weight:700}
.hi-aboutx{position:absolute;top:10px;right:12px;width:34px;height:34px;border:0;background:#141414;color:#f4efe3;font:400 12px 'Press Start 2P',monospace;cursor:pointer}
.hi-links{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:16px}
`;

const ICON = { run: ['▶', '#7fb2ff'], ok: ['✓', '#5ad19a'], fail: ['✕', '#ef5a5a'], wait: ['⏸', '#f5b544'], retry: ['↻', '#f5b544'], skip: ['⊘', '#a3a9bd'] };
const AGENT_COLOR = { pm: '#5ad19a', designer: '#e58cc0', engineer: '#c0c6d6', marketing: '#f6a35c', lawyer: '#8fb0ff', hr: '#ff8a8a', cfo: '#9be3bf', web3: '#b79cff', qa: '#5fd4d3', security: '#c0c6d6', intern: '#f5b544', ceo: '#ffd27a' };

function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

export function mountOffice(root, transport, opts = {}) {
  if (!document.getElementById('hi-style')) {
    const st = document.createElement('style');
    st.id = 'hi-style'; st.textContent = CSS; document.head.appendChild(st);
  }
  root.classList.add('hi-root');
  root.innerHTML = `
  <a class="hi-banner" href="https://inngest.link/12-days-miguel" target="_blank" rel="noopener">
    <span>Built for</span> <b>12 Days of <em>Weird</em> Workflows</b> <span>an Inngest × CodeTV build-a-thon</span> <u>Learn more ↗</u>
  </a>
  <header class="hi-head">
    <div><div class="hi-brand">HELLO, INC.</div><div class="hi-sub">Enterprise-grade hello. Now with SOC 2 and a cooling-off period.</div></div>
    <form class="hi-form" data-form>
      <label>Client order</label>
      <input id="hi-task" type="hidden" value="say hi">
      <span class="hi-order">"say hi"</span>
      <button class="hi-btn" type="submit" data-start>Order a hi</button>
      ${opts.byok ? `<details class="hi-byok"><summary>Real Claude dialogue (optional)</summary>
        <input id="hi-key" class="hi-input" type="password" placeholder="sk-ant-... your own Anthropic key" autocomplete="off" spellcheck="false">
        <small>Optional. Without it the agents use canned lines (free). Your key is encrypted, used only for this run, and never stored in your browser.</small>
      </details>` : ''}
    </form>
    <button class="hi-btn ghost" type="button" data-about>About</button>
    <div class="hi-clock"><b data-clock>DAY 1 · 09:00</b><span>company time</span></div>
  </header>
  <main class="hi-main">
    <section class="hi-stage">
      <div class="hi-stagebar"><span>FLOOR 3 · HQ</span><span class="hi-live" data-conn>● ${esc(opts.mode || 'LIVE')}</span></div>
      <div class="hi-canvaswrap">
        <canvas class="hi-canvas" data-canvas aria-label="Pixel-art office with AI agents"></canvas>
        <div class="hi-final" data-final><div class="hi-card" data-card></div></div>
      </div>
      <div class="hi-controls">
        <button class="hi-btn pulse" type="button" data-act="approve" disabled>Approve as CEO</button>
        <button class="hi-btn ghost" type="button" data-act="pitch" disabled>Pitch blockchain (mash me)</button>
        <button class="hi-btn danger" type="button" data-act="fire" disabled>Fire everyone</button>
      </div>
    </section>
    <aside class="hi-side">
      <div class="hi-box"><div class="hi-stats">
        <div class="hi-stat" style="grid-column:span 2"><small>TASK</small><b data-s="task">—</b></div>
        <div class="hi-stat"><small>MESSAGES</small><b data-s="messages">0</b></div>
        <div class="hi-stat"><small>MINUTES ARCHIVED</small><b data-s="minutes">0</b></div>
        <div class="hi-stat" style="grid-column:span 2"><small>OUTPUT</small><b data-s="output" style="color:#a3a9bd">—</b></div>
      </div></div>
      <div class="hi-box"><h3>WORKFLOW</h3><div class="hi-steps" data-steps><div class="hi-empty">Assign a task to wake the company up.</div></div></div>
      <div class="hi-box"><h3>#general</h3><div class="hi-log" data-log><div class="hi-empty">Quiet. Suspiciously quiet.</div></div></div>
    </aside>
  </main>
  <footer class="hi-foot">${esc(opts.footer || '12 agents · 12 durable workflows · 1 greeting. Built on Inngest.')}</footer>
  <div class="hi-about" data-about-modal role="dialog" aria-modal="true" aria-label="About Hello, Inc.">
    <div class="hi-aboutcard">
      <button class="hi-aboutx" type="button" data-about-close aria-label="Close">X</button>
      <h2>About Hello, Inc.</h2>
      <p>Hello, Inc. is the world's leading company specialized in one product: <b>saying hi</b>. It employs 12 durable AI agents who, given the task "say hi", need 4 company days, a kickoff meeting, a legal retry loop, an HR rejection and a CEO who is at Davos to ship a single word: <b>"Hello."</b></p>
      <p>It is an entry for <b>12 Days of Weird Workflows</b>, the build-a-thon by Inngest and CodeTV: do one simple thing in the most over-engineered way possible, using all 12 Inngest primitives.</p>
      <p>${opts.byok ? 'Every beat on screen is a real Inngest durable workflow step, streamed to your browser with Inngest Realtime.' : 'This is the offline demo: a local simulator plays the same events the real workflows publish.'}</p>
      <h3>The 12 primitives</h3>
      <ol>
        <li><b>Durable steps:</b> every line and every move is a memoized step.</li>
        <li><b>Fail fast:</b> HR rejects the wording with a NonRetriableError.</li>
        <li><b>Invoke:</b> Legal is a separate, flaky function.</li>
        <li><b>Wait for event:</b> the run waits for you, the CEO.</li>
        <li><b>Sleep and cancel:</b> the team sleeps on it; "Fire everyone" cancels the run.</li>
        <li><b>Concurrency keys:</b> one office per visitor.</li>
        <li><b>Throttling:</b> the CFO rate-limits the company.</li>
        <li><b>Debounce:</b> many blockchain ideas, one pitch.</li>
        <li><b>Fan-out:</b> one announcement, 12 reactions.</li>
        <li><b>Priority:</b> the CEO reacts first, the intern last.</li>
        <li><b>Batching:</b> meeting minutes archived in batches of 5.</li>
        <li><b>Agent evals:</b> an experiment A/B tests two judges.</li>
      </ol>
      ${opts.byok ? '<p style="font-size:12px;opacity:.75">Your Anthropic key, if you add one, is encrypted, used only for your run and never stored in your browser.</p>' : ''}
      <div class="hi-links">
        <a href="https://inngest.link/12-days-miguel" target="_blank" rel="noopener">12 Days of Weird Workflows ↗</a>
        <a href="https://github.com/MichaelisTrofficus/hello-inc" target="_blank" rel="noopener">Source on GitHub ↗</a>
        <a href="https://www.inngest.com" target="_blank" rel="noopener">Inngest ↗</a>
      </div>
    </div>
  </div>`;

  const $ = (sel) => root.querySelector(sel);
  const office = createOffice($('[data-canvas]'));
  const steps = new Map();
  let started = 0, running = false, timer = 0, pitches = 0, minutes = 0, tokens = 0, spent = 0;

  const setStat = (k, v) => { $(`[data-s="${k}"]`).textContent = v; };
  const buttons = { approve: $('[data-act="approve"]'), pitch: $('[data-act="pitch"]'), fire: $('[data-act="fire"]') };

  function clock() {
    if (!started) return;
    const companyMin = Math.floor(((Date.now() - started) / 1000) * 20) + 9 * 60;
    const day = Math.floor(companyMin / 1440) + 1;
    const hh = String(Math.floor((companyMin % 1440) / 60)).padStart(2, '0');
    const mm = String(companyMin % 60).padStart(2, '0');
    $('[data-clock]').textContent = `DAY ${day} · ${hh}:${mm}`;
    return { day, hh, mm, companyMin: companyMin - 9 * 60 };
  }

  function renderSteps() {
    const box = $('[data-steps]');
    box.innerHTML = [...steps.values()].map((s) => {
      const [ic, col] = ICON[s.status] || ICON.run;
      return `<div class="hi-step"><i style="color:${col}">${ic}</i><span>${esc(s.label)}<code>${esc(s.code || '')}</code></span></div>`;
    }).join('');
    box.scrollTop = box.scrollHeight;
  }

  function log(agent, text) {
    const box = $('[data-log]');
    if (box.querySelector('.hi-empty')) box.innerHTML = '';
    const name = AGENTS[agent] ? AGENTS[agent].name : agent;
    const div = document.createElement('div');
    div.innerHTML = `<b style="color:${AGENT_COLOR[agent] || '#ece8dd'}">${esc(name)}</b> ${esc(text)}`;
    box.appendChild(div);
    while (box.children.length > 60) box.firstChild.remove();
    box.scrollTop = box.scrollHeight;
  }

  function setRunning(on) {
    running = on;
    buttons.pitch.disabled = !on;
    buttons.fire.disabled = !on;
    if (!on) buttons.approve.disabled = true;
    $('[data-start]').disabled = on;
    if (on) { timer = setInterval(clock, 250); } else { clearInterval(timer); }
  }

  function finalCard(html) {
    $('[data-card]').innerHTML = html;
    $('[data-final]').classList.add('on');
  }

  function handle(ev) {
    office.handle(ev);
    switch (ev.type) {
      case 'say': log(ev.agent, ev.text); break;
      case 'step': steps.set(ev.id, { ...(steps.get(ev.id) || {}), ...ev }); renderSteps(); break;
      case 'stats':
        if (ev.messages != null) setStat('messages', ev.messages);
        break;
      case 'usage': tokens += ev.tokens || 0; spent += ev.cost || 0; break;
      case 'minutes': minutes = ev.archived != null ? ev.archived : minutes + (ev.add || 0); setStat('minutes', minutes); break;
      case 'clock': {
        // step.sleep skips the night: jump the company clock to next 09:00
        const c = clock();
        if (!c) break;
        const nowMin = c.companyMin + 9 * 60;
        const target = (Math.floor(nowMin / 1440) + (ev.days || 1)) * 1440 + 9 * 60;
        started -= ((target - nowMin) / 20) * 1000;
        clock();
        office.handle({ type: 'flash' });
        break;
      }
      case 'phase': buttons.approve.disabled = ev.phase !== 'ceo-wait'; break;
      case 'done': {
        const c = clock() || { day: 1 };
        setRunning(false);
        setStat('output', `"${ev.output}"`);
        $('[data-s="output"]').style.color = '#5ad19a';
        const days = Math.max(1, c.day);
        setTimeout(() => finalCard(`<h2>SHIPPED</h2>
          <p>${days} day${days > 1 ? 's' : ''} · ${esc(ev.messages)} messages</p>
          ${tokens ? `<p>${tokens.toLocaleString('en-US')} tokens burned · $${spent.toFixed(4)}</p>` : ''}
          <div class="big">"${esc(ev.output)}"</div>
          ${ev.score ? `<p><b>Eval:</b> ${esc(ev.score)}</p>` : ''}
          <p style="color:#555">Original request: "${esc(ev.task)}"</p>
          <button class="hi-btn" type="button" data-again>Assign another task</button>`), 3200);
        setTimeout(() => { const b = $('[data-again]'); if (b) b.onclick = () => { $('[data-final]').classList.remove('on'); $('#hi-task').focus(); }; }, 3300);
        break;
      }
      case 'fired':
        setRunning(false);
        setTimeout(() => finalCard(`<h2>EVERYONE FIRED</h2><p>The run was cancelled mid-flight. No "hi" was ever said.</p>
          <p style="color:#555">step.cancelOn("office/task.cancelled")</p>
          <button class="hi-btn" type="button" data-again>Rehire everyone</button>`), 6000);
        setTimeout(() => { const b = $('[data-again]'); if (b) b.onclick = () => { $('[data-final]').classList.remove('on'); office.handle({ type: 'reset' }); }; }, 6100);
        break;
      case 'error':
        setRunning(false);
        log('pm', `Something broke: ${ev.message}`);
        break;
      default: break;
    }
  }

  const unsub = transport.subscribe(handle);

  $('[data-form]').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (running) return;
    const task = $('#hi-task').value.trim() || 'say hi';
    const keyEl = $('#hi-key');
    const apiKey = keyEl ? keyEl.value.trim() : '';
    if (keyEl) keyEl.value = '';
    steps.clear(); renderSteps();
    $('[data-log]').innerHTML = '';
    $('[data-final]').classList.remove('on');
    $('[data-s="output"]').style.color = '#a3a9bd';
    setStat('task', `"${task}"`); setStat('messages', 0); setStat('minutes', 0); setStat('output', '— still aligning —');
    office.handle({ type: 'reset' });
    pitches = 0; minutes = 0; tokens = 0; spent = 0; buttons.pitch.textContent = 'Pitch blockchain (mash me)';
    started = Date.now();
    setRunning(true);
    try { await transport.start(task, apiKey); } catch (err) { handle({ type: 'error', message: err.message || String(err) }); }
  });

  buttons.approve.addEventListener('click', () => { buttons.approve.disabled = true; transport.action('approve'); });
  buttons.pitch.addEventListener('click', () => { pitches++; buttons.pitch.textContent = `Pitch blockchain ×${pitches}`; transport.action('pitch'); });
  buttons.fire.addEventListener('click', () => { transport.action('fire'); });

  const about = $('[data-about-modal]');
  const setAbout = (on) => about.classList.toggle('on', on);
  $('[data-about]').addEventListener('click', () => setAbout(true));
  about.addEventListener('click', (e) => { if (e.target === about || e.target.closest('[data-about-close]')) setAbout(false); });
  const onKey = (e) => { if (e.key === 'Escape') setAbout(false); };
  document.addEventListener('keydown', onKey);

  return { handle, destroy() { unsub && unsub(); office.destroy(); clearInterval(timer); document.removeEventListener('keydown', onKey); } };
}
