// Offline transport: plays the same story the Inngest workflows play,
// with the same events, so the game runs with no backend at all.
// Each block is labelled with the Inngest primitive it stands in for.

import { line, REACTION_PRIORITY } from './lines.js';

const MEETING = ['pm', 'designer', 'marketing', 'engineer', 'cfo', 'qa', 'security', 'web3'];
const EVERYONE = ['pm', 'designer', 'marketing', 'engineer', 'lawyer', 'hr', 'cfo', 'web3', 'qa', 'security', 'intern', 'ceo'];

class Cancelled extends Error {}

export function createSimulator({ speed = 1 } = {}) {
  const subs = new Set();
  let run = null;

  const emit = (ev) => { for (const cb of subs) cb(ev); };

  function newRun(task) {
    const r = {
      task, cancelled: false, messages: 0, cost: 0, lines: 0, archived: 0, pendingMinutes: 0,
      ceoWaiter: null, pitchTimer: null, pitchCount: 0, pitchResolve: null,
    };
    return r;
  }

  const wait = (r, ms) => new Promise((res, rej) => {
    const t = setTimeout(() => (r.cancelled ? rej(new Cancelled()) : res()), ms / speed);
    r.timers = r.timers || []; r.timers.push(t);
  });

  // batchEvents: chat lines are archived in batches of up to 20 or every 5s
  function flushMinutes(r) {
    if (!r.pendingMinutes) return;
    r.archived += r.pendingMinutes; r.pendingMinutes = 0;
    emit({ type: 'minutes', archived: r.archived });
    emit({ type: 'step', id: 'minutes', label: 'Meeting minutes archived in batches', code: `batchEvents · maxSize 20 · ${r.archived} lines`, status: 'ok' });
  }

  function say(r, agent, section, ms) {
    if (r.cancelled) return;
    const text = line(section, agent, r.task);
    r.lines++;
    r.messages += 6 + Math.floor(Math.random() * 14); // agents also talk off-screen
    r.cost += 0.06 + Math.random() * 0.08;
    emit({ type: 'say', agent, text, ms });
    emit({ type: 'stats', messages: r.messages, cost: r.cost });
    const tk = 90 + Math.floor(Math.random() * 90); // simulated usage, same shape as the real one
    emit({ type: 'usage', tokens: tk, cost: (tk * 3) / 1_000_000 });
    r.pendingMinutes++;
    if (r.pendingMinutes >= 20) flushMinutes(r);
    clearTimeout(r.minutesTimer);
    r.minutesTimer = setTimeout(() => flushMinutes(r), 5000 / speed);
  }

  const step = (id, label, code, status) => emit({ type: 'step', id, label, code, status });

  // debounce: mashing "pitch" restarts a 4s timer; only the last one runs
  function pitch(r) {
    r.pitchCount++;
    step('web3', 'Web3 advisor wants to pitch', `debounce · ${r.pitchCount} pitches waiting`, 'wait');
    clearTimeout(r.pitchTimer);
    r.pitchTimer = setTimeout(() => {
      if (r.cancelled || r.done) return;
      const n = r.pitchCount; r.pitchCount = 0;
      say(r, 'web3', 'web3');
      emit({ type: 'emote', agent: 'web3', ch: '!' });
      setTimeout(() => say(r, 'cfo', 'web3'), 1800 / speed);
      step('web3', 'Blockchain pitches collapsed into one', `debounce · ${n} → 1`, 'skip');
    }, 4000 / speed);
  }

  async function story(r) {
    const T = r.task;
    step('receive', `Task received: "${T}"`, 'inngest.send("office/task.assigned")', 'ok');
    say(r, 'pm', 'received');
    await wait(r, 1600);
    say(r, 'intern', 'received');
    emit({ type: 'coffee' });
    await wait(r, 1400);

    // durable steps: the kickoff is a chain of step.run calls
    step('kickoff', 'Kickoff meeting', 'step.run("kickoff") × 7', 'run');
    emit({ type: 'moveMany', agents: MEETING, to: 'meeting' });
    emit({ type: 'chip', room: 'meeting', text: 'step.run · kickoff' });
    emit({ type: 'chip', room: 'intern', text: 'priority: lowest', color: '#a3a9bd' });
    await wait(r, 4200);
    for (const a of ['pm', 'designer', 'marketing', 'engineer', 'cfo', 'qa', 'security']) {
      say(r, a, 'kickoff');
      if (a === 'marketing') { pitch(r); pitch(r); pitch(r); }
      await wait(r, 1900);
    }
    step('kickoff', 'Kickoff meeting', 'step.run("kickoff") × 7 · memoized', 'ok');

    // sleep: the whole team sleeps on it
    say(r, 'pm', 'sleep');
    await wait(r, 1800);
    step('sleep', 'Sleeping on it until tomorrow 09:00', 'step.sleep("sleep-on-it", "1d")', 'wait');
    emit({ type: 'sleep', agents: MEETING, on: true });
    emit({ type: 'chip', room: 'meeting', text: 'step.sleep · until 09:00' });
    await wait(r, 5000);
    emit({ type: 'clock', to: 'next-morning' });
    emit({ type: 'sleep', agents: MEETING, on: false });
    emit({ type: 'chip', room: 'meeting', text: '' });
    step('sleep', 'Woke up. Nothing happened overnight.', 'step.sleep("sleep-on-it", "1d") · resumed', 'ok');
    await wait(r, 600);

    // invoke + retries: legal is a separate, flaky function
    step('legal', 'Legal review', 'step.invoke("legal-review")', 'run');
    emit({ type: 'move', agent: 'pm', to: 'legal' });
    emit({ type: 'chip', room: 'legal', text: 'step.invoke · legal-review' });
    await wait(r, 3200);
    for (let attempt = 1; attempt <= 2; attempt++) {
      emit({ type: 'retry', agent: 'lawyer', on: true, label: `RETRY ${attempt}/3` });
      say(r, 'lawyer', 'legalFail');
      step('legal', 'Legal review failed, retrying', `step.invoke("legal-review") · attempt ${attempt + 1}/3`, 'retry');
      await wait(r, 3000);
    }
    emit({ type: 'retry', agent: 'lawyer', on: false });
    say(r, 'lawyer', 'legalOk');
    step('legal', 'Legal approved (eventually)', 'step.invoke("legal-review") · ok on attempt 3', 'ok');
    await wait(r, 2200);
    emit({ type: 'say', agent: 'lawyer', text: 'Mandatory 48-hour cooling-off period. Nobody move.' });
    step('cooling', 'Legal cooling-off period', 'step.sleep("cooling-off", "48h")', 'wait');
    emit({ type: 'chip', room: 'legal', text: 'step.sleep · 48h' });
    emit({ type: 'sleep', agents: ['lawyer', 'pm'], on: true });
    await wait(r, 4000);
    emit({ type: 'clock', to: 'next-morning', days: 2 });
    emit({ type: 'sleep', agents: ['lawyer', 'pm'], on: false });
    step('cooling', 'Cooled off. Two days later.', 'step.sleep("cooling-off", "48h") · resumed', 'ok');
    emit({ type: 'chip', room: 'legal', text: '' });
    await wait(r, 1200);

    // fail fast: HR throws a NonRetriableError, no retries wasted
    step('hr', 'HR review', 'step.invoke("hr-review")', 'run');
    emit({ type: 'move', agent: 'pm', to: 'hr' });
    await wait(r, 4200);
    say(r, 'hr', 'hr');
    await wait(r, 900);
    emit({ type: 'stamp', room: 'hr', text: 'BLOCKED' });
    emit({ type: 'chip', room: 'hr', text: 'NonRetriableError', color: '#ef5a5a' });
    step('hr', 'HR: wording "not inclusive"', 'NonRetriableError · 0 retries wasted', 'fail');
    await wait(r, 2600);
    emit({ type: 'move', agent: 'designer', to: 'hr' });
    await wait(r, 3000);
    say(r, 'designer', 'rewrite');
    step('rewrite', 'Rewritten as "Hello."', 'step.run("rewrite-copy")', 'ok');
    await wait(r, 1800);
    say(r, 'intern', 'rewrite');
    emit({ type: 'coffee' });
    emit({ type: 'chip', room: 'hr', text: '' });
    await wait(r, 1800);

    // waitForEvent: a human (you) is the CEO. Or the timeout is.
    step('ceo', 'Waiting for CEO sign-off', 'step.waitForEvent("office/ceo.approved", { timeout: "2d" })', 'wait');
    emit({ type: 'chip', room: 'ceo', text: 'waitForEvent · ceo.approved' });
    emit({ type: 'phase', phase: 'ceo-wait' });
    emit({ type: 'moveMany', agents: ['pm', 'designer'], to: 'ceo' });
    await wait(r, 3000);
    say(r, 'pm', 'ceoWait');
    const approved = await new Promise((res) => {
      r.ceoWaiter = res;
      const cof = setInterval(() => { if (r.cancelled || !r.ceoWaiter) return clearInterval(cof); emit({ type: 'coffee' }); }, 3500 / speed);
      setTimeout(() => { if (r.ceoWaiter) { r.ceoWaiter = null; res(false); } }, 22000 / speed);
      setTimeout(() => { if (r.ceoWaiter) say(r, 'intern', 'ceoWait'); }, 6000 / speed);
    });
    if (r.cancelled) throw new Cancelled();
    emit({ type: 'phase', phase: 'running' });
    emit({ type: 'sign', room: 'ceo', text: approved ? 'BACK!' : 'STILL AT DAVOS' });
    emit({ type: 'move', agent: 'ceo', to: 'enter' });
    await wait(r, 4200);
    say(r, 'ceo', approved ? 'ceoApproved' : 'ceoTimeout');
    step('ceo', approved ? 'CEO approved (it was you)' : 'CEO auto-approved from Davos', approved ? 'waitForEvent → event received' : 'waitForEvent → timeout (null)', 'ok');
    emit({ type: 'chip', room: 'ceo', text: '' });
    await wait(r, 2600);

    // fan-out + throttle + priority: one announcement, 12 reactions
    step('announce', 'Launch announcement to all 12 agents', 'step.sendEvent("announce", 12 events)', 'ok');
    emit({ type: 'moveMany', agents: EVERYONE, to: 'open' });
    emit({ type: 'chip', room: 'open', text: 'throttle 1/s · priority' });
    await wait(r, 5200);
    const order = EVERYONE.slice().sort((a, b) => REACTION_PRIORITY[b] - REACTION_PRIORITY[a]);
    step('reactions', 'Reactions, highest priority first', 'throttle: 1 per 1.2s · priority: ceo 600 … intern -600', 'run');
    for (const a of order) {
      say(r, a, 'react', 2600);
      await wait(r, 1200);
    }
    step('reactions', 'Everyone reacted (the intern last)', 'throttle · priority', 'ok');
    flushMinutes(r);

    // agent evals: grade the output
    step('eval', 'Grading the output', 'step.invoke("grade-output")', 'run');
    await wait(r, 1800);
    const score = 'Bureaucracy 10/10 · Said hi: technically';
    step('eval', `Eval: ${score}`, 'LLM-as-judge · 2 criteria', 'ok');
    emit({ type: 'chip', room: 'open', text: '' });
    emit({ type: 'confetti' });
    r.done = true;
    emit({ type: 'done', output: 'Hello.', task: T, messages: r.messages, cost: r.cost, score });
    await wait(r, 1500);
    say(r, 'intern', 'react');
  }

  return {
    subscribe(cb) { subs.add(cb); return () => subs.delete(cb); },
    async start(task) {
      run = newRun(task);
      const r = run;
      try { await story(r); } catch (e) { if (!(e instanceof Cancelled)) throw e; }
    },
    action(name) {
      const r = run;
      if (!r || r.done) return;
      if (name === 'approve' && r.ceoWaiter) { const w = r.ceoWaiter; r.ceoWaiter = null; w(true); }
      if (name === 'pitch') pitch(r);
      if (name === 'fire' && !r.cancelled) {
        // cancelOn: the run stops wherever it is, sleeping or not
        r.cancelled = true;
        if (r.ceoWaiter) { const w = r.ceoWaiter; r.ceoWaiter = null; w(false); }
        (r.timers || []).forEach(clearTimeout);
        clearTimeout(r.pitchTimer);
        emit({ type: 'sleep', agents: EVERYONE, on: false });
        emit({ type: 'retry', agent: 'lawyer', on: false });
        emit({ type: 'step', id: 'cancel', label: 'Everyone fired. Run cancelled.', code: 'cancelOn: "office/task.cancelled"', status: 'fail' });
        emit({ type: 'say', agent: 'pm', text: 'Wait, what?' });
        emit({ type: 'say', agent: 'intern', text: 'Finally.' });
        emit({ type: 'moveMany', agents: EVERYONE.filter((a) => a !== 'ceo'), to: 'exit' });
        emit({ type: 'fired' });
      }
    },
  };
}
