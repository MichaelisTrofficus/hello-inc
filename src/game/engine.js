// Hello, Inc. — pixel-art office engine (Canvas 2D, zero dependencies).
// Everything is drawn procedurally, so the repo ships no third-party art.
// Logical pixels are scaled by S onto the canvas.

const S = 2;            // screen pixels per logical pixel
const T = 16;           // logical pixels per tile
const COLS = 30;
const ROWS = 19;

export const ROOMS = {
  meeting: { x: 1, y: 1, w: 10, h: 7, name: 'MEETING ROOM', floor: ['#5b7bb5', '#5472aa'] },
  legal: { x: 12, y: 1, w: 8, h: 7, name: 'LEGAL', floor: ['#7a5236', '#6e4a30'] },
  ceo: { x: 21, y: 1, w: 8, h: 7, name: 'CEO', floor: ['#8e3434', '#842f2f'] },
  corridor: { x: 0, y: 9, w: 29, h: 2, name: '', floor: ['#bdb6aa', '#b3ac9f'] },
  hr: { x: 1, y: 12, w: 8, h: 6, name: 'HR', floor: ['#dcc9a4', '#d3bf98'] },
  open: { x: 10, y: 12, w: 12, h: 6, name: 'OPEN SPACE', floor: ['#c49a6c', '#b98f62'] },
  intern: { x: 23, y: 12, w: 6, h: 6, name: 'INTERN DESK', floor: ['#8d8d8d', '#858585'] },
};

const DOORS = [[5, 8], [15, 8], [25, 8], [4, 11], [15, 11], [16, 11], [27, 11]];

// Furniture, in tiles. block = agents can't walk through it.
const FURNITURE = [
  { t: 'whiteboard', x: 6, y: 0, w: 4, h: 1 },
  { t: 'table', x: 3, y: 3, w: 6, h: 2, block: true },
  { t: 'plant', x: 1, y: 1, w: 1, h: 1, block: true },
  { t: 'plant', x: 10, y: 7, w: 1, h: 1, block: true },
  { t: 'shelf', x: 12, y: 1, w: 3, h: 1, block: true },
  { t: 'shelf', x: 17, y: 1, w: 3, h: 1, block: true },
  { t: 'desk', x: 14, y: 4, w: 3, h: 1, block: true, papers: true },
  { t: 'rug', x: 22, y: 4, w: 6, h: 3 },
  { t: 'ceodesk', x: 23, y: 3, w: 4, h: 1, block: true },
  { t: 'bigchair', x: 24, y: 2, w: 2, h: 1, block: true },
  { t: 'plant', x: 21, y: 1, w: 1, h: 1, block: true },
  { t: 'plant', x: 28, y: 1, w: 1, h: 1, block: true },
  { t: 'cabinet', x: 1, y: 12, w: 1, h: 2, block: true },
  { t: 'cabinet', x: 8, y: 12, w: 1, h: 2, block: true },
  { t: 'desk', x: 3, y: 14, w: 3, h: 1, block: true },
  { t: 'desk', x: 11, y: 13, w: 2, h: 1, block: true, pc: true },
  { t: 'desk', x: 15, y: 13, w: 2, h: 1, block: true, pc: true },
  { t: 'desk', x: 19, y: 13, w: 2, h: 1, block: true, pc: true },
  { t: 'desk', x: 11, y: 16, w: 2, h: 1, block: true, pc: true },
  { t: 'desk', x: 15, y: 16, w: 2, h: 1, block: true, pc: true },
  { t: 'coffee', x: 21, y: 12, w: 1, h: 1, block: true },
  { t: 'cooler', x: 10, y: 12, w: 1, h: 1, block: true },
  { t: 'plant', x: 21, y: 17, w: 1, h: 1, block: true },
  { t: 'internDesk', x: 24, y: 14, w: 2, h: 1, block: true },
  { t: 'lamp', x: 28, y: 12, w: 1, h: 1, block: true },
];

// Where agents stand when sent somewhere.
const SPOTS = {
  meeting: [[3, 2], [5, 2], [7, 2], [4, 5], [6, 5], [8, 5], [2, 6], [9, 2], [9, 5], [2, 3], [9, 3], [5, 6]],
  legal: [[15, 6], [14, 6], [16, 6], [13, 5], [18, 5]],
  ceo: [[24, 5], [23, 6], [26, 6], [22, 3], [27, 3]],
  hr: [[4, 16], [3, 16], [6, 16], [7, 15], [2, 15]],
  open: [[13, 15], [14, 14], [17, 15], [18, 14], [12, 15], [14, 17], [18, 17], [20, 15], [17, 12], [13, 12], [19, 16], [20, 17]],
  intern: [[26, 16], [27, 15], [23, 16]],
  corridor: [[8, 9], [12, 10], [18, 9], [22, 10]],
};

export const AGENTS = {
  pm: { name: 'PM', hair: '#3b2a1e', skin: '#f1c9a5', shirt: '#3fae7f', pants: '#2b3247', home: [5, 2], acc: 'lanyard' },
  designer: { name: 'Designer', hair: '#d96fa8', skin: '#c98d62', shirt: '#1d1d24', pants: '#1d1d24', home: [12, 14], acc: 'glasses' },
  engineer: { name: 'Engineer', hair: '#141414', skin: '#e8b48a', shirt: '#6b7280', pants: '#2b3247', home: [11, 14], acc: 'headphones' },
  marketing: { name: 'Marketing', hair: '#f2c94c', skin: '#f1c9a5', shirt: '#ef8a3a', pants: '#f4f0e6', home: [15, 14] },
  lawyer: { name: 'Lawyer', hair: '#9ca3af', skin: '#f1c9a5', shirt: '#2d3a5c', pants: '#2d3a5c', home: [15, 3], acc: 'tie', tie: '#b91c1c' },
  hr: { name: 'HR', hair: '#7a3b1e', skin: '#8d5a3b', shirt: '#e05a5a', pants: '#3b3346', home: [4, 13] },
  cfo: { name: 'CFO', hair: '#141414', skin: '#f1c9a5', shirt: '#f4f0e6', pants: '#1f2937', home: [16, 14], acc: 'tie', tie: '#1f6f50' },
  web3: { name: 'Web3 Advisor', hair: '#7fb2ff', skin: '#e8b48a', shirt: '#7c3aed', pants: '#1d1d24', home: [15, 17], acc: 'cap', cap: '#111827' },
  qa: { name: 'QA', hair: '#3b2a1e', skin: '#c98d62', shirt: '#0ea5a4', pants: '#2b3247', home: [19, 14], acc: 'glasses' },
  security: { name: 'Security', hair: '#141414', skin: '#f1c9a5', shirt: '#111827', pants: '#111827', home: [11, 17], acc: 'shades' },
  intern: { name: 'Intern', hair: '#b45309', skin: '#f1c9a5', shirt: '#f5b544', pants: '#2b3247', home: [24, 15], acc: 'glasses' },
  ceo: { name: 'CEO', hair: '#e5e7eb', skin: '#f1c9a5', shirt: '#1f2937', pants: '#1f2937', home: [24, 5], acc: 'tie', tie: '#f5b544', hidden: true },
};

// ---------- sprite templates (10 x 15 logical px) ----------
// H hair, S skin, E eye, T shirt, X tie/accent, P pants, B shoes
const FRONT = [
  '..HHHHHH..', '.HHHHHHHH.', '.HSSSSSSH.', '.SSESSESS.', '.SSSSSSSS.', '..SSSSSS..',
  '.TTTXXTTT.', 'STTTXXTTTS', 'STTTXTTTTS', 'STTTTTTTTS', 'S.TTTTTT.S',
  '..PPPPPP..', '..PP..PP..', '..PP..PP..', '..BB..BB..'];
const BACK = [
  '..HHHHHH..', '.HHHHHHHH.', '.HHHHHHHH.', '.HHHHHHHH.', '.SHHHHHHS.', '..SSSSSS..',
  '.TTTTTTTT.', 'STTTTTTTTS', 'STTTTTTTTS', 'STTTTTTTTS', 'S.TTTTTT.S',
  '..PPPPPP..', '..PP..PP..', '..PP..PP..', '..BB..BB..'];
const SIDE = [
  '...HHHHH..', '..HHHHHHH.', '..HHSSSSS.', '..HSSSSES.', '..SSSSSSS.', '...SSSSS..',
  '...TTTTT..', '...TTTTT..', '...TTSTT..', '...TTSTT..', '...TTTTT..',
  '...PPPPP..', '...PP.PP..', '...PP.PP..', '...BB.BB..'];

function legsFor(tpl, frame) {
  if (frame === 0) return tpl;
  const t = tpl.slice();
  if (tpl === SIDE) {
    t[12] = frame === 1 ? '..PP..PP..' : '...PPPP...';
    t[13] = frame === 1 ? '..PP...PP.' : '...PPPP...';
    t[14] = frame === 1 ? '..BB...BB.' : '...BBBB...';
  } else {
    t[13] = frame === 1 ? '..PP..BB..' : '..BB..PP..';
    t[14] = frame === 1 ? '..BB......' : '......BB..';
  }
  return t;
}

// ---------- engine ----------
export function createOffice(canvas, opts = {}) {
  canvas.width = COLS * T * S;
  canvas.height = ROWS * T * S;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  // Monospace on purpose: Pixelify Sans renders "C" like "O" at small sizes ("CEO" read as "OEO").
  const font = opts.font || "'JetBrains Mono', 'Courier New', monospace";
  const theme = { void: '#2a2433', wall: '#4a4058', wallTop: '#6b5f7d', label: '#2a2433', ...(opts.theme || {}) };

  // walkable grid
  const walk = [];
  for (let y = 0; y < ROWS; y++) {
    walk.push([]);
    for (let x = 0; x < COLS; x++) walk[y].push(false);
  }
  for (const r of Object.values(ROOMS)) {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) walk[y][x] = true;
  }
  for (const [x, y] of DOORS) walk[y][x] = true;
  for (const f of FURNITURE) {
    if (!f.block) continue;
    for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) walk[y][x] = false;
  }

  const roomOf = (x, y) => {
    for (const [k, r] of Object.entries(ROOMS)) if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return k;
    return null;
  };

  // agents
  const agents = {};
  for (const [id, a] of Object.entries(AGENTS)) {
    const [hx, hy] = a.hidden ? [0, 9] : a.home;
    agents[id] = {
      id, ...a, tx: hx, ty: hy, px: hx * T, py: hy * T, path: [], dir: 'down', frame: 0, ft: 0,
      visible: !a.hidden, bubble: null, sleeping: false, retry: null, emote: null, bob: Math.random() * 6,
    };
  }

  const state = {
    chips: {},       // room -> {text, color}
    signs: { ceo: 'AT DAVOS' },
    stamp: null,     // {room, text, t}
    coffee: 2,
    confetti: [],
    flash: 0,
    paused: false,
  };

  // ---------- pathfinding (BFS) ----------
  function findPath(sx, sy, gx, gy) {
    if (sx === gx && sy === gy) return [];
    const key = (x, y) => y * COLS + x;
    const prev = new Map([[key(sx, sy), null]]);
    const q = [[sx, sy]];
    while (q.length) {
      const [x, y] = q.shift();
      if (x === gx && y === gy) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
        if (!walk[ny][nx] && !(nx === gx && ny === gy)) continue;
        const k = key(nx, ny);
        if (prev.has(k)) continue;
        prev.set(k, [x, y]);
        q.push([nx, ny]);
      }
    }
    if (!prev.has(key(gx, gy))) return [];
    const path = [];
    let cur = [gx, gy];
    while (cur && !(cur[0] === sx && cur[1] === sy)) {
      path.unshift(cur);
      cur = prev.get(key(cur[0], cur[1]));
    }
    return path;
  }

  function targetOf(a) {
    if (a.path.length) return a.path[a.path.length - 1];
    return [a.tx, a.ty];
  }

  function pickSpot(room, agentId) {
    const taken = new Set(Object.values(agents).filter((a) => a.id !== agentId && a.visible).map((a) => targetOf(a).join(',')));
    const spots = SPOTS[room] || [];
    for (const s of spots) if (!taken.has(s.join(','))) return s;
    return spots[Math.floor(Math.random() * spots.length)] || [agents[agentId].tx, agents[agentId].ty];
  }

  function moveTo(id, where) {
    const a = agents[id];
    if (!a) return;
    let goal;
    if (where === 'home') goal = a.home;
    else if (where === 'exit') goal = [0, 9];
    else if (Array.isArray(where)) goal = where;
    else goal = pickSpot(where, id);
    if (where === 'enter' || !a.visible) {
      a.visible = true;
      a.tx = 0; a.ty = 9; a.px = 0; a.py = 9 * T;
      if (where === 'enter') goal = pickSpot('ceo', id);
    }
    a.sleeping = false;
    a.path = findPath(a.tx, a.ty, goal[0], goal[1]);
    a.leaving = where === 'exit';
  }

  function say(id, text, ms) {
    const a = agents[id];
    if (!a) return;
    a.visible = true;
    // keep the floor readable: older bubbles wrap up quickly when someone new talks
    for (const o of Object.values(agents)) if (o.bubble && o !== a && o.bubble.t > 900) o.bubble.ttl = Math.min(o.bubble.ttl, o.bubble.t + 700);
    a.bubble = { text: String(text), shown: 0, t: 0, ttl: ms || 2600 + text.length * 45 };
  }

  // ---------- public event handler ----------
  function handle(ev) {
    switch (ev.type) {
      case 'move': moveTo(ev.agent, ev.to); break;
      case 'moveMany': for (const id of ev.agents) moveTo(id, ev.to); break;
      case 'say': say(ev.agent, ev.text, ev.ms); break;
      case 'sleep': for (const id of ev.agents) { agents[id].sleeping = ev.on; if (ev.on) agents[id].bubble = null; } break;
      case 'retry': agents[ev.agent].retry = ev.on ? { label: ev.label || 'RETRY', t: 0 } : null; break;
      case 'emote': agents[ev.agent].emote = { ch: ev.ch, t: 0 }; break;
      case 'chip': if (ev.text) state.chips[ev.room] = { text: ev.text, color: ev.color || '#f5b544' }; else delete state.chips[ev.room]; break;
      case 'sign': state.signs[ev.room] = ev.text; break;
      case 'stamp': state.stamp = { room: ev.room, text: ev.text || 'BLOCKED', t: 0, color: ev.color || '#e23b3b' }; break;
      case 'coffee': state.coffee = Math.min(state.coffee + (ev.n || 1), 14); break;
      case 'confetti': spawnConfetti(); break;
      case 'flash': state.flash = 1; break;
      case 'reset': reset(); break;
      default: break;
    }
  }

  function reset() {
    for (const a of Object.values(agents)) {
      const [hx, hy] = a.hidden ? [0, 9] : a.home;
      Object.assign(a, { tx: hx, ty: hy, px: hx * T, py: hy * T, path: [], bubble: null, sleeping: false, retry: null, emote: null, visible: !a.hidden, dir: 'down' });
    }
    state.chips = {}; state.signs = { ceo: 'AT DAVOS' }; state.stamp = null; state.coffee = 2; state.confetti = [];
  }

  function spawnConfetti() {
    const cols = ['#f5b544', '#ef5a5a', '#5ad19a', '#7fb2ff', '#d96fa8'];
    for (let i = 0; i < 160; i++) {
      state.confetti.push({ x: Math.random() * COLS * T, y: -Math.random() * 80, vx: (Math.random() - 0.5) * 30, vy: 30 + Math.random() * 50, c: cols[i % cols.length], life: 4 + Math.random() * 2 });
    }
  }

  // ---------- update ----------
  const SPEED = 3.6 * T; // logical px / s
  function update(dt) {
    for (const a of Object.values(agents)) {
      if (!a.visible) continue;
      if (a.path.length) {
        const [nx, ny] = a.path[0];
        const gx = nx * T, gy = ny * T;
        const dx = gx - a.px, dy = gy - a.py;
        const dist = Math.hypot(dx, dy);
        if (Math.abs(dx) > Math.abs(dy)) a.dir = dx > 0 ? 'right' : 'left';
        else if (dy !== 0) a.dir = dy > 0 ? 'down' : 'up';
        const step = SPEED * dt;
        if (dist <= step) {
          a.px = gx; a.py = gy; a.tx = nx; a.ty = ny; a.path.shift();
          if (!a.path.length) {
            a.dir = 'down';
            if (a.leaving) { a.visible = false; a.leaving = false; }
          }
        } else {
          a.px += (dx / dist) * step; a.py += (dy / dist) * step;
        }
        a.ft += dt;
        if (a.ft > 0.14) { a.ft = 0; a.frame = (a.frame + 1) % 4; }
      } else {
        a.frame = 0;
      }
      a.bob += dt;
      if (a.bubble) {
        a.bubble.t += dt * 1000;
        a.bubble.shown = Math.min(a.bubble.text.length, Math.floor(a.bubble.t / 28));
        if (a.bubble.t > a.bubble.ttl) a.bubble = null;
      }
      if (a.retry) a.retry.t += dt;
      if (a.emote) { a.emote.t += dt; if (a.emote.t > 1.6) a.emote = null; }
    }
    if (state.stamp) { state.stamp.t += dt; if (state.stamp.t > 4.5) state.stamp = null; }
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 2);
    for (const c of state.confetti) { c.x += c.vx * dt; c.y += c.vy * dt; c.life -= dt; }
    state.confetti = state.confetti.filter((c) => c.life > 0);
  }

  // ---------- drawing helpers ----------
  const px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x * S), Math.round(y * S), Math.round(w * S), Math.round(h * S)); };
  const tile = (tx, ty, w, h, c) => px(tx * T, ty * T, w * T, h * T, c);

  function drawFloors() {
    ctx.fillStyle = theme.void;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (const r of Object.values(ROOMS)) {
      for (let y = r.y; y < r.y + r.h; y++) {
        for (let x = r.x; x < r.x + r.w; x++) {
          tile(x, y, 1, 1, r.floor[(x + y) % 2]);
        }
      }
    }
    // wood plank lines
    for (const k of ['legal', 'open']) {
      const r = ROOMS[k];
      for (let y = r.y; y < r.y + r.h; y++) px(r.x * T, y * T + 7, r.w * T, 1, 'rgba(0,0,0,0.12)');
    }
    // intern concrete cracks
    px(26 * T + 3, 16 * T + 5, 6, 1, '#6f6f6f'); px(26 * T + 8, 16 * T + 6, 1, 4, '#6f6f6f');
    px(23 * T + 9, 13 * T + 2, 5, 1, '#6f6f6f');
    for (const [x, y] of DOORS) tile(x, y, 1, 1, '#9e968a');
  }

  function drawWalls() {
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (walk[y][x] || roomOf(x, y)) continue;
        if (DOORS.some(([dx, dy]) => dx === x && dy === y)) continue;
        tile(x, y, 1, 1, theme.wall);
        px(x * T, y * T, T, 3, theme.wallTop);
        const below = y + 1 < ROWS && roomOf(x, y + 1);
        if (below) { px(x * T, y * T + 10, T, 6, '#cfc4b0'); px(x * T, y * T + 15, T, 1, '#a89c86'); }
      }
    }
    // room labels on the wall above each room
    ctx.font = `bold ${7 * S}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const r of Object.values(ROOMS)) {
      if (!r.name) continue;
      const w = ctx.measureText(r.name).width + 10 * S;
      const cx = (r.x * T + 2) * S + w / 2;
      const cy = ((r.y - 1) * T + 6) * S;
      ctx.fillStyle = theme.label;
      ctx.fillRect(cx - w / 2, cy - 5 * S, w, 10 * S);
      ctx.fillStyle = '#f4efe3';
      ctx.fillText(r.name, cx, cy + S * 0.5);
    }
  }

  function drawFurniture() {
    for (const f of FURNITURE) {
      const X = f.x * T, Y = f.y * T, W = f.w * T, H = f.h * T;
      switch (f.t) {
        case 'table':
          px(X + 2, Y + 4, W - 4, H - 4, '#5c3a25'); px(X, Y, W, H - 4, '#8a5a3b'); px(X, Y, W, 2, '#a5714c');
          for (let i = 0; i < 4; i++) { px(X + 10 + i * 22, Y + 8, 8, 10, '#f4f0e6'); px(X + 11 + i * 22, Y + 10, 6, 1, '#9ca3af'); }
          break;
        case 'whiteboard':
          px(X, Y + 2, W, 12, '#e5e7eb'); px(X, Y + 2, W, 1, '#9ca3af'); px(X, Y + 13, W, 1, '#9ca3af');
          px(X + 6, Y + 5, 20, 1, '#2563eb'); px(X + 6, Y + 8, 14, 1, '#dc2626'); px(X + 36, Y + 4, 1, 7, '#16a34a'); px(X + 36, Y + 10, 16, 1, '#16a34a');
          px(X + 40, Y + 6, 3, 3, '#16a34a'); px(X + 46, Y + 4, 3, 5, '#16a34a');
          break;
        case 'shelf':
          px(X, Y, W, H, '#5c3a25');
          for (let i = 0; i < W / 3 - 1; i++) px(X + 2 + i * 3, Y + 2 + (i % 2), 2, 11 - (i % 3), ['#b91c1c', '#1d4ed8', '#15803d', '#a16207', '#6d28d9'][i % 5]);
          break;
        case 'desk':
          px(X, Y + 2, W, H - 2, '#8a5a3b'); px(X, Y + 2, W, 2, '#a5714c'); px(X + 1, Y + H - 2, W - 2, 2, '#5c3a25');
          if (f.pc) { px(X + W / 2 - 6, Y - 6, 12, 9, '#1f2937'); px(X + W / 2 - 5, Y - 5, 10, 6, '#60a5fa'); px(X + W / 2 - 1, Y + 3, 2, 2, '#1f2937'); }
          if (f.papers) { px(X + 6, Y + 3, 9, 7, '#f4f0e6'); px(X + 30, Y + 1, 9, 9, '#f4f0e6'); px(X + 31, Y + 3, 7, 1, '#9ca3af'); px(X + 31, Y + 5, 5, 1, '#9ca3af'); }
          break;
        case 'ceodesk':
          px(X, Y + 1, W, H - 1, '#3b2418'); px(X, Y + 1, W, 2, '#5c3a25');
          px(X + 6, Y - 4, 10, 7, '#111827'); px(X + 7, Y - 3, 8, 4, '#334155');
          px(X + 44, Y + 3, 6, 5, '#f5b544');
          break;
        case 'bigchair':
          px(X + 6, Y - 2, 20, 16, '#111827'); px(X + 8, Y, 16, 12, '#1f2937');
          break;
        case 'rug':
          px(X, Y, W, H, '#b08d2c'); px(X + 2, Y + 2, W - 4, H - 4, '#7a1f1f');
          break;
        case 'plant':
          px(X + 4, Y + 9, 8, 7, '#9a5b34'); px(X + 2, Y + 1, 12, 9, '#2f7d3a'); px(X + 5, Y - 2, 6, 5, '#3f9b4a'); px(X + 3, Y + 3, 3, 3, '#4fb85b');
          break;
        case 'cabinet':
          px(X + 1, Y, 14, H, '#6b7280'); for (let i = 0; i < f.h * 2; i++) { px(X + 2, Y + 2 + i * 8, 12, 6, '#9ca3af'); px(X + 6, Y + 4 + i * 8, 4, 1, '#374151'); }
          break;
        case 'coffee':
          px(X + 2, Y, 12, 15, '#374151'); px(X + 4, Y + 2, 8, 4, '#ef4444'); px(X + 5, Y + 9, 6, 5, '#111827'); px(X + 6, Y + 11, 4, 3, '#f4f0e6');
          break;
        case 'cooler':
          px(X + 4, Y, 8, 7, '#93c5fd'); px(X + 3, Y + 7, 10, 9, '#e5e7eb');
          break;
        case 'internDesk':
          px(X, Y + 3, W, H - 3, '#9ca3af'); px(X, Y + 3, W, 1, '#d1d5db');
          px(X + 2, Y - 3, 9, 7, '#1f2937'); px(X + 3, Y - 2, 7, 4, '#a3e635');
          for (let i = 0; i < state.coffee; i++) {
            const cx = X + 13 + (i % 6) * 3, cy = Y + 1 - Math.floor(i / 6) * 4;
            px(cx, cy, 3, 4, '#f4f0e6'); px(cx, cy, 3, 1, '#7c4a1e');
          }
          break;
        case 'lamp':
          px(X + 7, Y + 4, 2, 11, '#4b5563'); px(X + 3, Y + 1, 10, 4, '#fbbf24'); px(X + 4, Y + 14, 8, 2, '#4b5563');
          break;
        default: break;
      }
    }
    // CEO desk sign
    const sign = state.signs.ceo;
    if (sign) {
      ctx.font = `bold ${6 * S}px ${font}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const w = ctx.measureText(sign).width + 8 * S;
      const cx = 25 * T * S, cy = (3 * T + 8) * S;
      ctx.fillStyle = '#f4efe3'; ctx.fillRect(cx - w / 2, cy - 5 * S, w, 10 * S);
      ctx.fillStyle = '#7a1f1f'; ctx.fillText(sign, cx, cy + S * 0.5);
    }
  }

  function drawAgent(a) {
    const tpl0 = a.dir === 'up' ? BACK : (a.dir === 'down' ? FRONT : SIDE);
    const walking = a.path.length > 0;
    const legFrame = walking ? [0, 1, 0, 2][a.frame] : 0;
    const tpl = legsFor(tpl0, legFrame);
    const flip = a.dir === 'left';
    const bob = walking ? (a.frame % 2) : (a.sleeping ? 0 : (Math.sin(a.bob * 2) > 0.85 ? 1 : 0));
    const ox = a.px + 3, oy = a.py - 1 - bob;
    // shadow
    px(a.px + 3, a.py + 14, 10, 2, 'rgba(0,0,0,0.25)');
    const colors = { H: a.hair, S: a.skin, E: '#141414', T: a.shirt, X: a.tie || a.shirt, P: a.pants, B: '#111111' };
    for (let r = 0; r < tpl.length; r++) {
      const row = tpl[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === '.') continue;
        let col = colors[ch];
        if (ch === 'X' && a.acc !== 'tie') col = a.shirt;
        if (ch === 'E' && a.sleeping) col = a.skin;
        const cx = flip ? 9 - c : c;
        px(ox + cx, oy + r, 1, 1, col);
      }
    }
    // accessories
    const front = a.dir === 'down', side = a.dir === 'left' || a.dir === 'right';
    if (a.sleeping && front) { px(ox + 2, oy + 3, 2, 1, '#141414'); px(ox + 6, oy + 3, 2, 1, '#141414'); }
    if ((a.acc === 'glasses' || a.acc === 'shades') && (front || side)) {
      const g = a.acc === 'shades' ? '#000' : '#141414';
      if (front) { px(ox + 1, oy + 3, 3, a.acc === 'shades' ? 2 : 1, g); px(ox + 5, oy + 3, 3, a.acc === 'shades' ? 2 : 1, g); px(ox + 4, oy + 3, 1, 1, g); }
      else { const sx = flip ? 1 : 5; px(ox + sx, oy + 3, 4, 1, g); }
    }
    if (a.acc === 'cap') { px(ox + 1, oy - 1, 8, 2, a.cap); if (front) px(ox + 1, oy + 1, 8, 1, a.cap); if (side) px(ox + (flip ? 0 : 6), oy + 1, 4, 1, a.cap); }
    if (a.acc === 'headphones') { px(ox, oy + 2, 1, 3, '#ef4444'); px(ox + 9, oy + 2, 1, 3, '#ef4444'); px(ox + 1, oy - 1, 8, 1, '#ef4444'); }
    if (a.acc === 'lanyard' && front) { px(ox + 3, oy + 6, 1, 3, '#2563eb'); px(ox + 6, oy + 6, 1, 3, '#2563eb'); px(ox + 4, oy + 8, 2, 2, '#f4f0e6'); }
  }

  function drawNameTag(a) {
    ctx.font = `${4.5 * S}px ${font}`; // monospace is wider than the old pixel font: smaller so clustered names overlap less
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const label = a.name;
    const w = ctx.measureText(label).width + 4 * S;
    const cx = (a.px + 8) * S, cy = (a.py + 19) * S;
    ctx.fillStyle = 'rgba(20,20,20,0.78)';
    ctx.fillRect(cx - w / 2, cy - 3.5 * S, w, 7 * S);
    ctx.fillStyle = '#f4efe3';
    ctx.fillText(label, cx, cy + S * 0.3);
  }

  function wrap(text, maxW) {
    const words = text.split(' ');
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function drawBubble(a) {
    const b = a.bubble;
    ctx.font = `${5.5 * S}px ${font}`;
    const maxW = 64 * S;
    const full = wrap(b.text, maxW);
    // reveal typewriter-style over the wrapped lines
    let left = b.shown;
    const lines = full.map((l) => { const s = l.slice(0, Math.max(0, left)); left -= l.length + 1; return s; });
    const lh = 7 * S;
    const w = Math.max(...full.map((l) => ctx.measureText(l).width)) + 8 * S;
    const h = full.length * lh + 6 * S;
    let x = (a.px + 8) * S - w / 2;
    const y = Math.max(2 * S, (a.py - 6) * S - h);
    x = Math.max(4, Math.min(canvas.width - w - 4, x));
    const tailX = Math.max(x + 6 * S, Math.min(x + w - 6 * S, (a.px + 8) * S));
    ctx.fillStyle = '#141414';
    ctx.fillRect(x - S, y - S, w + 2 * S, h + 2 * S);
    ctx.fillRect(x + 2 * S, y + h + S, w, S); // drop shadow
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#141414';
    ctx.fillRect(tailX - 2 * S, y + h, 4 * S, 2 * S);
    ctx.fillRect(tailX - S, y + h + 2 * S, 2 * S, 2 * S);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(tailX - S, y + h - S, 2 * S, 2 * S);
    ctx.fillStyle = '#141414';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    lines.forEach((l, i) => ctx.fillText(l, x + 4 * S, y + 3.5 * S + i * lh));
  }

  function drawOverlays(a, time) {
    const cx = (a.px + 8) * S, top = (a.py - 4) * S;
    if (a.sleeping) {
      ctx.font = `bold ${6 * S}px ${font}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      for (let i = 0; i < 3; i++) {
        const p = ((time * 0.6 + i / 3) % 1);
        ctx.globalAlpha = 1 - p;
        ctx.fillStyle = '#e0f2fe';
        ctx.fillText('z', cx + (4 + p * 10) * S, top - p * 16 * S);
      }
      ctx.globalAlpha = 1;
    }
    if (a.retry) {
      const ang = a.retry.t * 6;
      ctx.save(); ctx.translate(cx, top - 8 * S); ctx.rotate(ang);
      ctx.strokeStyle = '#f5b544'; ctx.lineWidth = 2 * S;
      ctx.beginPath(); ctx.arc(0, 0, 5 * S, 0, Math.PI * 1.5); ctx.stroke();
      ctx.restore();
      ctx.font = `bold ${5 * S}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#141414'; const w = ctx.measureText(a.retry.label).width + 4 * S;
      ctx.fillRect(cx - w / 2, top - 22 * S, w, 7 * S);
      ctx.fillStyle = '#f5b544'; ctx.fillText(a.retry.label, cx, top - 18.4 * S);
    }
    if (a.emote) {
      const lift = Math.min(1, a.emote.t * 4) * 4;
      ctx.font = `bold ${10 * S}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillStyle = '#141414'; ctx.fillText(a.emote.ch, cx + S, top - lift * S + S);
      ctx.fillStyle = '#f5b544'; ctx.fillText(a.emote.ch, cx, top - lift * S);
    }
  }

  function drawChips() {
    ctx.font = `${5.5 * S}px ${font}`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    for (const [room, chip] of Object.entries(state.chips)) {
      const r = ROOMS[room];
      if (!r) continue;
      const x = (r.x * T + 3) * S, y = ((r.y + r.h) * T - 7) * S;
      const w = ctx.measureText(chip.text).width + 6 * S;
      ctx.fillStyle = 'rgba(20,20,20,0.88)';
      ctx.fillRect(x, y - 4 * S, w, 8 * S);
      ctx.fillStyle = chip.color;
      ctx.fillText(chip.text, x + 3 * S, y + 0.4 * S);
    }
  }

  function drawStamp() {
    const st = state.stamp;
    const r = ROOMS[st.room];
    const k = Math.max(1, 2.6 - st.t * 8);
    const cx = (r.x + r.w / 2) * T * S, cy = (r.y + r.h / 2 - 0.6) * T * S;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.22); ctx.scale(k, k);
    ctx.globalAlpha = st.t > 3.8 ? Math.max(0, 1 - (st.t - 3.8) / 0.7) : 1;
    ctx.font = `bold ${14 * S}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText(st.text).width + 10 * S;
    ctx.strokeStyle = st.color; ctx.lineWidth = 2.5 * S;
    ctx.strokeRect(-w / 2, -10 * S, w, 20 * S);
    ctx.fillStyle = st.color; ctx.fillText(st.text, 0, S);
    ctx.restore(); ctx.globalAlpha = 1;
  }

  // ---------- main loop ----------
  let last = performance.now();
  let time = 0;
  let raf = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now; time += dt;
    if (!state.paused) update(dt);
    drawFloors();
    drawWalls();
    drawFurniture();
    const list = Object.values(agents).filter((a) => a.visible).sort((p, q) => p.py - q.py);
    for (const a of list) drawAgent(a);
    for (const a of list) drawNameTag(a);
    drawChips();
    for (const a of list) drawOverlays(a, time);
    for (const a of list) if (a.bubble) drawBubble(a);
    if (state.stamp) drawStamp();
    for (const c of state.confetti) px(c.x, c.y, 2, 3, c.c);
    if (state.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${state.flash * 0.5})`; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return {
    handle,
    agents,
    destroy() { cancelAnimationFrame(raf); },
  };
}
