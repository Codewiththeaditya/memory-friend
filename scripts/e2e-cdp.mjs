// End-to-end playthrough of the built patient app, driven through
// Chrome DevTools Protocol (no test framework, no extra deps).
// Usage: 1) `npm run preview` on port 4173
//        2) launch chrome headless with --remote-debugging-port=9222
//        3) `node scripts/e2e-cdp.mjs`
// It clicks through the real UI: home -> each of the 5 games -> finish,
// reminders add/tick/delete, progress view, and checks localStorage
// for the recorded sessions + updated skill scores.
// Exits non-zero and prints FAILED if any step fails.
const PREVIEW = 'http://127.0.0.1:4173/';
const DEBUG = 'http://127.0.0.1:9222/json/list';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getWsUrl() {
  for (let i = 0; i < 20; i++) {
    try {
      const res = await fetch(DEBUG);
      const targets = await res.json();
      const page = targets.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch { /* chrome not up yet */ }
    await sleep(500);
  }
  throw new Error('Could not reach Chrome DevTools on :9222');
}

let msgId = 0;
const pending = new Map();
let ws;

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++msgId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evalJs(expression) {
  const res = await send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (res.exceptionDetails) {
    throw new Error('Page JS error: ' + JSON.stringify(res.exceptionDetails).slice(0, 500));
  }
  return res.result?.value;
}

async function waitFor(expression, timeoutMs = 15000, label = 'condition') {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await evalJs(expression)) return true;
    await sleep(300);
  }
  throw new Error(`Timeout waiting for: ${label}`);
}

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) process.exitCode = 1;
}

async function main() {
  const wsUrl = await getWsUrl();
  ws = new WebSocket(wsUrl);
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id).resolve(msg.result);
      pending.delete(msg.id);
    }
  };
  await new Promise((resolve) => { ws.onopen = resolve; });
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.navigate', { url: PREVIEW });
  await waitFor(`document.body.innerText.includes('Memory Friend')`, 15000, 'home renders');

  // --- Home ---------------------------------------------------------------
  check('home renders with game cards', await evalJs(
    `['Memory Match','Sequence Recall','Daily Routine Recall','Pattern Recognition','Family Photo Recall'].every(t => document.body.innerText.includes(t))`));
  check('language switcher has 3 languages', await evalJs(
    `document.body.innerText.includes('English') && document.body.innerText.includes('हिन्दी') && document.body.innerText.includes('অসমীয়া')`));
  check('disclaimer visible (non-clinical)', await evalJs(
    `document.body.innerText.toLowerCase().includes('does not diagnose')`));
  check('6 demo reminders seeded', await evalJs(
    `JSON.parse(localStorage.getItem('sih26003-patient-v1')).reminders.length === 6`));

  // Switch to Hindi and back, to prove i18n actually swaps strings.
  await evalJs(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'हिन्दी')?.click()`);
  await sleep(400);
  check('Hindi switch changes home strings', await evalJs(`document.body.innerText.includes('खेल')`));
  await evalJs(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'English')?.click()`);
  await sleep(400);

  const goHome = `[...document.querySelectorAll('button')].find(b => b.textContent.includes('Home'))?.click()`;

  // --- Memory Match: play with a seen-emoji memory strategy ---------------
  await evalJs(`[...document.querySelectorAll('.game-card')].find(b => b.textContent.includes('Memory Match'))?.click()`);
  await waitFor(`document.querySelector('.memory-grid')`, 10000, 'memory grid');
  const memoryDone = await evalJs(`(async () => {
    const seen = new Map(); // emoji -> uid of a card seen face-down again
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    for (let turn = 0; turn < 60; turn++) {
      if (document.body.innerText.includes('Well done')) return true;
      const cards = [...document.querySelectorAll('.memory-card:not(.matched)')];
      if (!cards.length) return document.body.innerText.includes('Well done');
      // If a pair is known, play it.
      let played = false;
      for (const [emoji, uid] of seen) {
        const other = cards.find(c => c.textContent.includes(emoji) && c !== document.querySelectorAll('.memory-card')[uid]);
        if (other) { cards.find(c => c === document.querySelectorAll('.memory-card')[uid])?.click(); await sleep(200); other.click(); await sleep(1400); played = true; break; }
      }
      if (played) continue;
      const first = cards[0];
      first.click(); await sleep(300);
      const emoji = first.textContent.trim();
      const match = cards.find(c => c !== first && c.textContent.includes(emoji));
      if (match) { match.click(); }
      else {
        // flip a second unknown card, remember both
        const second = cards[1]; second.click();
        await sleep(300);
        seen.set(first.textContent.trim(), [...document.querySelectorAll('.memory-card')].indexOf(first));
        seen.set(second.textContent.trim(), [...document.querySelectorAll('.memory-card')].indexOf(second));
      }
      await sleep(1400);
    }
    return document.body.innerText.includes('Well done');
  })()`);
  check('Memory Match completes', memoryDone);
  await evalJs(goHome); await sleep(400);

  // --- Sequence Recall: tap colours until 3 rounds finish ------------------
  await evalJs(`[...document.querySelectorAll('.game-card')].find(b => b.textContent.includes('Sequence Recall'))?.click()`);
  await waitFor(`document.querySelector('.sequence-grid')`, 10000, 'sequence grid');
  const seqDone = await evalJs(`(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    for (let i = 0; i < 40; i++) {
      if (document.body.innerText.includes('Well done')) return true;
      const btns = [...document.querySelectorAll('.sequence-btn:not([disabled])')];
      if (btns.length) { btns[i % 4].click(); }
      await sleep(700);
    }
    return document.body.innerText.includes('Well done');
  })()`);
  check('Sequence Recall completes (3 rounds)', seqDone);
  await evalJs(goHome); await sleep(400);

  // --- Routine Recall: pick all steps, check, repeat up to 3 times --------
  await evalJs(`[...document.querySelectorAll('.game-card')].find(b => b.textContent.includes('Daily Routine Recall'))?.click()`);
  await waitFor(`document.body.innerText.includes('Tap the steps')`, 10000, 'routine screen');
  const routineDone = await evalJs(`(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const clickBtn = (txt) => [...document.querySelectorAll('button')].find(b => b.textContent.includes(txt))?.click();
    for (let round = 0; round < 4; round++) {
      if (document.body.innerText.includes('Well done')) return true;
      // click every remaining option button (they are .btn-big in this screen)
      for (let i = 0; i < 10; i++) {
        const opts = [...document.querySelectorAll('.routine-options .btn')];
        if (!opts.length) break;
        opts[0].click(); await sleep(150);
      }
      clickBtn('Done'); await sleep(600);
    }
    return document.body.innerText.includes('Well done');
  })()`);
  check('Daily Routine Recall completes', routineDone);
  await evalJs(goHome); await sleep(400);

  // --- Pattern Recognition: try options until the odd one is found ---------
  await evalJs(`[...document.querySelectorAll('.game-card')].find(b => b.textContent.includes('Pattern Recognition'))?.click()`);
  await waitFor(`document.querySelector('.pattern-grid')`, 10000, 'pattern grid');
  const patternDone = await evalJs(`(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    for (let i = 0; i < 60; i++) {
      if (document.body.innerText.includes('Well done')) return true;
      const cards = [...document.querySelectorAll('.pattern-card')];
      if (cards.length) cards[i % 4].click();
      await sleep(900);
    }
    return document.body.innerText.includes('Well done');
  })()`);
  check('Pattern Recognition completes (5 rounds)', patternDone);
  await evalJs(goHome); await sleep(400);

  // --- Family Recall: try names until the right one, 5 rounds --------------
  await evalJs(`[...document.querySelectorAll('.game-card')].find(b => b.textContent.includes('Family Photo Recall'))?.click()`);
  await waitFor(`document.querySelector('.family-face')`, 10000, 'family face');
  const familyDone = await evalJs(`(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    for (let i = 0; i < 60; i++) {
      if (document.body.innerText.includes('Well done')) return true;
      const opts = [...document.querySelectorAll('.family-options .btn')];
      if (opts.length) opts[i % opts.length].click();
      await sleep(900);
    }
    return document.body.innerText.includes('Well done');
  })()`);
  check('Family Photo Recall completes (5 rounds)', familyDone);
  // Add a family member with a placeholder (no photo) via the form.
  await evalJs(goHome); await sleep(300);
  await evalJs(`[...document.querySelectorAll('.game-card')].find(b => b.textContent.includes('Family Photo Recall'))?.click()`);
  await sleep(500);
  await evalJs(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('Add a family member'))?.click()`);
  await sleep(300);
  const added = await evalJs(`(() => {
    const inputs = [...document.querySelectorAll('.add-person input')];
    const setVal = (el, v) => { const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
    if (inputs[0]) setVal(inputs[0], 'Test Aunty');
    if (inputs[1]) setVal(inputs[1], 'Aunt');
    return true;
  })()`);
  await sleep(300);
  await evalJs(`[...document.querySelectorAll('.add-person button')].find(b => b.textContent.includes('Add a family member'))?.click()`);
  await sleep(400);
  check('add family member (no photo) works', await evalJs(
    `JSON.parse(localStorage.getItem('sih26003-patient-v1')).family.some(p => p.name === 'Test Aunty')`), added ? '' : 'form not found');
  await evalJs(goHome); await sleep(400);

  // --- Reminders: add, tick done, delete ------------------------------------
  await evalJs(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('Reminders'))?.click()`);
  await waitFor(`document.body.innerText.includes('Add reminder')`, 10000, 'reminders screen');
  await evalJs(`(() => {
    const input = [...document.querySelectorAll('.add-reminder input')].find(i => i.type === 'text');
    const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    s.call(input, 'E2E test reminder'); input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
  await sleep(200);
  await evalJs(`[...document.querySelectorAll('.add-reminder button')].find(b => b.textContent.includes('Add reminder'))?.click()`);
  await sleep(400);
  check('reminder added', await evalJs(
    `JSON.parse(localStorage.getItem('sih26003-patient-v1')).reminders.some(r => r.text === 'E2E test reminder')`));
  await evalJs(`(() => {
    const row = [...document.querySelectorAll('.reminder-row')].find(r => r.textContent.includes('E2E test reminder'));
    [...row.querySelectorAll('button')].find(b => b.textContent.includes('Mark done'))?.click();
    return true;
  })()`);
  await sleep(300);
  check('reminder ticked done', await evalJs(
    `JSON.parse(localStorage.getItem('sih26003-patient-v1')).reminders.find(r => r.text === 'E2E test reminder')?.doneToday === new Date().toISOString().slice(0,10)`));
  await evalJs(`(() => {
    const row = [...document.querySelectorAll('.reminder-row')].find(r => r.textContent.includes('E2E test reminder'));
    [...row.querySelectorAll('button')].find(b => b.textContent.includes('🗑'))?.click();
    return true;
  })()`);
  await sleep(300);
  check('reminder deleted', await evalJs(
    `!JSON.parse(localStorage.getItem('sih26003-patient-v1')).reminders.some(r => r.text === 'E2E test reminder')`));
  await evalJs(goHome); await sleep(400);

  // --- Progress + adaptive state --------------------------------------------
  await evalJs(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('My Progress'))?.click()`);
  await waitFor(`document.body.innerText.includes('games played')`, 10000, 'progress screen');
  const progress = await evalJs(`(() => {
    const st = JSON.parse(localStorage.getItem('sih26003-patient-v1'));
    return { sessions: st.sessions.length, games: [...new Set(st.sessions.map(s => s.game))],
      thetas: Object.fromEntries(Object.entries(st.skills).map(([k, v]) => [k, Math.round(v.theta)])),
      allUnsynced: st.sessions.every(s => s.synced === false) };
  })()`);
  check('5 game sessions recorded in localStorage', progress.sessions === 5, `got ${progress.sessions}`);
  check('all 5 games recorded', progress.games.length === 5, progress.games.join(','));
  check('skill scores moved from 1000 (adaptive update ran)', Object.values(progress.thetas).some((t) => t !== 1000), JSON.stringify(progress.thetas));
  check('sessions flagged synced:false (sync queue for Phase 2)', progress.allUnsynced === true);
  check('progress view shows stars/levels', await evalJs(`document.body.innerText.includes('Level')`));

  // --- Offline assets --------------------------------------------------------
  const sw = await fetch('http://127.0.0.1:4173/sw.js').then((r) => r.status).catch(() => 0);
  const manifest = await fetch('http://127.0.0.1:4173/manifest.webmanifest').then((r) => r.status).catch(() => 0);
  check('service worker served', sw === 200, `HTTP ${sw}`);
  check('PWA manifest served', manifest === 200, `HTTP ${manifest}`);

  console.log('\n' + (results.every((r) => r.ok) ? 'ALL E2E CHECKS PASSED' : 'SOME E2E CHECKS FAILED'));
  ws.close();
  process.exit(process.exitCode || 0);
}

main().catch((e) => { console.error('E2E ERROR:', e.message); process.exit(1); });
