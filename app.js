const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const table = document.querySelector('#table');
const deckButton = document.querySelector('#deck');
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

// Assembled here so simple scrapers do not pick the address out of the page.
document.querySelector('#mail').href = 'mai' + 'lto:' + ['bryh', 'berkeley.edu'].join('@');

const CARDS = {
  itty: {
    suit: 'Robots', when: 'Dec 2026', title: 'Itty Cleanimatics', toy: wipeToy, hint: 'Draw a line. It gets wiped.',
    back: '<p>A two-armed mobile robot that finds pen strokes on a table and scrubs them away.</p><p>One whole-body controller moves the base and both arms together. EECS 106A final project, team of four.</p><p><a href="https://twistyyb.github.io/itty-cleanimatics/">See the project</a></p>',
  },
  intuition: {
    suit: 'Data', when: 'May 2026 – now', title: 'Teaching robots from a first-person view', art: 'egocentric video → robot data',
    back: '<p><b>Founding engineer, Intuition.</b></p><p>Data infrastructure and deployment: cameras that see what a worker sees, and the pipeline that turns that video into training data for robots.</p>',
  },
  bench: {
    suit: 'Systems', when: 'Fall 2026', title: 'Bench reservation platform', art: 'book · connect · test',
    back: '<p><b>Tech lead</b>, with Stellantis through Web Development @ Berkeley.</p><p>Reservation and access platform for shared lab test benches, built by a team of developers and designers.</p>',
  },
  bms: {
    suit: 'Robots', when: 'Sep 2026', title: 'Battery state machine', art: 'idle → precharge → drive',
    back: '<p>A battery management state machine in Python, driven by plain tables of triggers and states.</p><p>My onboarding project for Formula Electric at Berkeley.</p><p><a href="https://github.com/twistyyb/bms-state-machine">Code</a></p>',
  },
  embers: {
    suit: 'Projects', when: 'Mar 2025', title: 'Embers', art: '1st in FinTech<br>LA Hacks 2025',
    back: '<p>Helps wildfire victims document and value what they lost for insurance claims, using computer vision and an LLM.</p><p>Also 4th overall and a Google Gemini winner.</p><p><a href="https://devpost.com/software/insurefire">Devpost</a></p>',
  },
  evosynth: {
    suit: 'Projects', when: 'Dec 2025', title: 'Evosynth', toy: evolveToy, hint: 'A small browser version of the idea.',
    back: '<p>An evolutionary algorithm that recreates a target sound from a set of component sounds.</p><p>UC Berkeley CNMAT research final project.</p><p><a href="https://github.com/twistyyb/evosynth">Code</a></p>',
  },
  violin: {
    suit: 'Life', when: '2015 – now', title: 'Violin', toy: violinToy, hint: 'Sweep or tap the strings. Sound is synthesized.',
    back: '<p>Concertmaster, and founder of Cub Quartet at Cal.</p><p>Fellowship with professional orchestras at UCLA.</p>',
  },
  swimming: {
    suit: 'Life', when: '2015 – now', title: 'Swimming', art: 'lane 4',
    back: '<p>Cal club and high school varsity.</p><p>Team captain, league champion, CIF finalist, Exemplary Leadership Award.</p>',
  },
  teaching: {
    suit: 'Life', when: '2026 – now', title: 'Teaching circuits', art: 'EE 64<br>electric guitar labs',
    back: '<p>Lab TA for EE 64, circuits and devices: electric-guitar based labs and new curriculum.</p><p>Reader for Physics 5C, thermodynamics and quantum.</p>',
  },
};

const HANDS = {
  researcher: ['itty', 'intuition', 'evosynth', 'bms'],
  recruiter: ['itty', 'intuition', 'bench', 'embers'],
  curious: ['violin', 'evosynth', 'swimming', 'embers'],
};
const OPENING = ['itty', 'intuition', 'violin', 'bench', 'evosynth', 'swimming', 'embers', 'bms', 'teaching'];
const TILT = [-2.5, 2, 1.5, -2, 2.5, -1.5, 1, -1];

// Small pictures for the quiet cards that have a toy.
const GLYPH = {
  itty: '<svg viewBox="0 0 120 50"><path d="M8 30 C22 4 36 4 46 26 S72 48 82 26"/><rect x="86" y="16" width="24" height="17" rx="5"/></svg>',
  violin: '<svg viewBox="0 0 120 50"><path d="M36 4V46" stroke-width="3"/><path d="M52 4V46" stroke-width="2.4"/><path d="M68 4Q76 25 68 46" stroke-width="1.8"/><path d="M84 4V46" stroke-width="1.2"/></svg>',
  evosynth: '<svg viewBox="0 0 120 50"><path class="fill" d="M22 46V14h8v32zM34 46V24h8v22zM46 46V8h8v38zM58 46V30h8v16zM70 46V20h8v26zM82 46V36h8v10zM94 46V29h8v17z"/></svg>',
};

function makeCard(id) {
  const c = CARDS[id];
  const el = document.createElement('article');
  el.className = 'card' + (c.toy ? ' playable' : '') + (seen.has(id) ? ' seen' : '');
  el.dataset.id = id;
  el.setAttribute('aria-labelledby', 't-' + id);
  el.innerHTML = `
    <div class="small">
      <div class="suit"><span>${c.suit}</span><span>${c.when}</span></div>
      <h2>${c.title}</h2>
      <div class="peek">${GLYPH[id] || `<span>${c.art}</span>`}</div>
      <span class="tag">${c.toy ? 'Try it' : ''}</span>
      <button class="open" aria-label="Pick up ${c.title}" aria-expanded="false"></button>
    </div>
    <div class="big">
      <div class="suit"><span>${c.suit}</span><span>${c.when}</span></div>
      <h2 id="t-${id}">${c.title}</h2>
      ${c.toy ? '<div class="toy"></div>' : `<div class="art">${c.art}</div>`}
      ${c.hint ? `<div class="play"><span class="hint">${c.hint}</span></div>` : ''}
      <div class="words">${c.back}</div>
      <div class="foot">
        <button class="mini prev" aria-label="Previous card">&larr;</button>
        <button class="mini next" aria-label="Next card">&rarr;</button>
        <button class="mini close">Put back <kbd>Esc</kbd></button>
      </div>
    </div>`;
  el.querySelector('.open').addEventListener('click', () => open(id));
  el.querySelector('.prev').addEventListener('click', () => step(-1, '.prev'));
  el.querySelector('.next').addEventListener('click', () => step(1, '.next'));
  el.querySelector('.close').addEventListener('click', () => close());
  return el;
}

let dealt = [];
let current = null;
const seen = new Set();
const portrait = document.querySelector('.portrait');
const narrow = matchMedia('(max-width: 979px), (max-height: 579px)');
const cardFor = (id) => table.querySelector(`.card[data-id="${id}"]`);
const isList = () => document.body.classList.contains('list');

function deal(id) {
  const el = makeCard(id);
  table.append(el);
  if (id === 'itty') {
    const peek = el.querySelector('.peek');
    peek.textContent = '';
    peek.classList.add('live');
    wipeToy(peek);
  }
  CARDS[id].toy?.(el.querySelector('.toy'), el.querySelector('.play'));
  dealt.push(id);
  return el;
}

const remaining = () => Object.keys(CARDS).filter((id) => !dealt.includes(id));
function count() {
  const n = remaining().length;
  const unread = dealt.filter((id) => !seen.has(id)).length;
  document.querySelector('#deck b').textContent = n ? 'Draw' : 'Pick';
  document.querySelector('#left').textContent = n ? `${n} left` : unread ? 'one for me' : 'again';
  deckButton.setAttribute('aria-label', n ? `Draw a card, ${n} left` : 'Pick a card for me');
}

function place(el, x, y, w, h, tilt = 0) {
  Object.assign(el.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', rotate: tilt + 'deg' });
}

// Wide screens: every position is worked out here, and CSS glides between them.
function layout() {
  const flow = narrow.matches || isList();
  document.body.classList.toggle('flow', flow);
  document.body.classList.toggle('focus', !!current);
  const modal = !!current && flow;
  document.body.classList.toggle('modal', modal);
  for (const el of [document.querySelector('.bar'), deckButton, portrait]) el.inert = modal;
  table.querySelectorAll('.card:not(.portrait)').forEach((el) => {
    const on = el.dataset.id === current;
    el.classList.toggle('on', on);
    el.classList.toggle('chip', !!current && !on);
    el.inert = modal && !on;
    el.querySelector('.open').setAttribute('aria-expanded', on);
  });
  if (flow) {
    table.removeAttribute('style');
    [portrait, ...table.querySelectorAll('.card:not(.portrait)')].forEach((el) => el.removeAttribute('style'));    table.querySelectorAll('.big').forEach((el) => el.removeAttribute('style'));
    return;
  }

  const W = document.documentElement.clientWidth;
  const top = document.querySelector('.bar').offsetHeight;
  const H = Math.min(700, innerHeight - top - 24);
  const offset = Math.max(0, (innerHeight - top - 24 - H) / 2);
  table.style.height = H + offset + 'px';
  const room = Math.min(1180, W - 260);
  const gap = 18;

  if (!current) {
    const pw = Math.min(320, Math.round(room * .28));
    const cols = dealt.length <= 4 ? 2 : 3;
    const rows = Math.max(1, Math.ceil(dealt.length / cols));
    const cw = Math.min(cols === 2 ? 320 : 264, (room - pw - 28 - gap * (cols - 1)) / cols);
    const ch = Math.min(rows < 3 ? 260 : 224, (H - gap * (rows - 1)) / rows);
    const gw = cols * cw + gap * (cols - 1), gh = rows * ch + gap * (rows - 1);
    const x0 = (W - pw - 28 - gw) / 2;
    const ph = Math.min(H, Math.max(gh, 470));
    place(portrait, x0, offset + (H - ph) / 2, pw, ph);
    dealt.forEach((id, i) => {
      place(cardFor(id), x0 + pw + 28 + (i % cols) * (cw + gap), offset + (H - gh) / 2 + Math.floor(i / cols) * (ch + gap), cw, ch, TILT[i % TILT.length] * .5);
    });
  } else {
    const pw = Math.min(250, Math.round(room * .22));
    const rail = Math.min(240, Math.round(room * .21));
    const bw = Math.min(660, room - pw - rail - 48);
    const x0 = (W - pw - bw - rail - 48) / 2;
    const ph = Math.min(H, 430);
    place(portrait, x0, offset + (H - ph) / 2, pw, ph);
    const others = dealt.filter((id) => id !== current);
    const ch = Math.min(72, (H - 8 * (others.length - 1)) / others.length);
    const y0 = offset + (H - others.length * ch - 8 * (others.length - 1)) / 2;
    others.forEach((id, i) => place(cardFor(id), x0 + pw + bw + 48, y0 + i * (ch + 8), rail, ch));
    const el = cardFor(current);
    place(el, x0 + pw + 24, offset, bw, H);
    // The contents take their final size at once, so the toys are never measured mid-flight.
    Object.assign(el.querySelector('.big').style, { width: bw - 2 + 'px', height: H - 2 + 'px' });
  }
}

function open(id, focus = '.close') {
  current = id;
  seen.add(id);
  const el = cardFor(id);
  el.classList.add('seen');
  layout();
  count();
  el.querySelector(focus).focus({ preventScroll: true });
  el.querySelector('.big').scrollTop = 0;
  document.querySelector('#say').textContent = CARDS[id].title + ' picked up';
}

function close(refocus = true) {
  if (!current) return;
  const el = cardFor(current);
  current = null;
  layout();
  if (refocus) el.querySelector('.open').focus({ preventScroll: true });
}

function step(by, focus) {
  open(dealt[(dealt.indexOf(current) + by + dealt.length) % dealt.length], focus);
}

addEventListener('keydown', (e) => {
  if (!current) return;
  if (e.key === 'Escape') close();
  else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); step(1, '.next'); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); step(-1, '.prev'); }
});
// A click on bare table puts the card back.
document.addEventListener('click', (e) => {
  if (current && [document.body, document.documentElement, table].includes(e.target)) close(false);
});

// Slide a card from the deck to its place on the table.
function flyIn(el, delay = 0) {
  if (reduced) return;
  const from = deckButton.getBoundingClientRect();
  const to = el.getBoundingClientRect();
  el.animate(
    [{ translate: `${from.x - to.x}px ${from.y - to.y}px`, scale: .3, opacity: 0 }, { translate: '0 0', scale: 1, opacity: 1 }],
    { duration: 650, delay, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' },
  );
}

function show(ids) {
  current = null;
  table.querySelectorAll('.card:not(.portrait)').forEach((el) => el.remove());
  dealt = [];
  ids.forEach(deal);
  layout();
  ids.forEach((id, i) => flyIn(cardFor(id), i * 60));
  count();
}

deckButton.addEventListener('click', () => {
  const id = remaining()[0];
  if (!id) {
    const pool = dealt.filter((d) => !seen.has(d) && d !== current);
    const from = pool.length ? pool : dealt.filter((d) => d !== current);
    open(from[Math.floor(Math.random() * from.length)]);
    return;
  }
  close(false);
  const el = deal(id);
  layout();
  el.scrollIntoView({ block: 'nearest' });
  flyIn(el);
  count();
});

const hands = document.querySelectorAll('[data-hand]');
hands.forEach((button) => button.addEventListener('click', () => {
  hands.forEach((b) => b.setAttribute('aria-pressed', b === button));
  setList(false);
  show(HANDS[button.dataset.hand] || Object.keys(CARDS));
}));

const viewButton = document.querySelector('#view');
function setList(on) {
  if (on === isList()) return;
  close(false);
  document.body.classList.toggle('list', on);
  viewButton.setAttribute('aria-pressed', on);
  viewButton.textContent = on ? 'Table view' : 'List view';
  if (on) remaining().forEach(deal);
  layout();
  count();
}
viewButton.addEventListener('click', () => setList(!isList()));
addEventListener('resize', layout);
narrow.addEventListener('change', layout);

// A canvas that fills its box at screen resolution.
function surface(box) {
  const canvas = document.createElement('canvas');
  box.append(canvas);
  const g = canvas.getContext('2d');
  const size = { w: 0, h: 0 };
  new ResizeObserver(() => {
    const w = canvas.clientWidth, h = canvas.clientHeight, k = Math.min(devicePixelRatio, 2);
    if (!w || !h) return;
    canvas.width = w * k;
    canvas.height = h * k;
    g.setTransform(k, 0, 0, k, 0, 0);
    Object.assign(size, { w, h });
  }).observe(canvas);
  return { canvas, g, size };
}

// Runs each frame for as long as the canvas is on the page.
function loop(canvas, frame) {
  let last = performance.now();
  const tick = (now) => {
    if (!canvas.isConnected) return;
    frame(now, Math.min(.05, (now - last) / 1000));
    last = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// Draw a line; an eraser follows it in small circles.
function wipeToy(box) {
  const { canvas, g, size } = surface(box);
  canvas.style.cssText = 'touch-action:none;cursor:crosshair';
  let points = [], head = 0, travelled = 0, drawing = false, quiet = 0, demo = true;
  const add = (x, y, jump) => {
    const prev = points[points.length - 1];
    if (prev && !jump) {
      const steps = Math.ceil(Math.hypot(x - prev.x, y - prev.y) / 2);
      for (let i = 1; i <= steps; i++) points.push({ x: prev.x + (x - prev.x) * i / steps, y: prev.y + (y - prev.y) * i / steps });
    } else points.push({ x, y, jump: true });
  };
  const reset = () => { points = []; head = 0; travelled = 0; };
  const script = () => {
    reset();
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      add(size.w * (.12 + .76 * t), size.h * (.5 + .22 * Math.sin(t * Math.PI * 3)), i === 0);
    }
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (demo) { reset(); demo = false; }
    drawing = true;
    canvas.setPointerCapture(e.pointerId);
    add(e.offsetX, e.offsetY, true);
  });
  canvas.addEventListener('pointermove', (e) => { if (drawing) add(e.offsetX, e.offsetY); });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drawing = false; });

  loop(canvas, (now, dt) => {
    if (!size.w) return;
    if (!points.length) { demo = true; script(); }
    if (reduced && demo) head = 0;
    else if (!drawing) head = Math.min(points.length, head + dt * 70);
    travelled = head;
    g.clearRect(0, 0, size.w, size.h);
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = css('--ink');
    g.lineWidth = 4;
    g.beginPath();
    for (let i = Math.floor(head); i < points.length; i++) {
      const p = points[i];
      if (p.jump || i === Math.floor(head)) g.moveTo(p.x, p.y);
      else g.lineTo(p.x, p.y);
    }
    g.stroke();
    if (head > 0 && head < points.length) {
      const p = points[Math.floor(head)];
      const a = travelled * .45;
      const x = p.x + Math.cos(a) * 9, y = p.y + Math.sin(a) * 9;
      g.fillStyle = css('--accent');
      g.beginPath();
      g.roundRect(x - 13, y - 9, 26, 18, 5);
      g.fill();
    }
    if (head >= points.length) {
      quiet += dt;
      if (quiet > (demo ? .35 : 3)) { reset(); quiet = 0; }
    } else quiet = 0;
  });
}

let audio;
const context = () => {
  audio ||= new AudioContext();
  audio.resume();
  return audio;
};
function play(samples) {
  const ac = context();
  const buffer = ac.createBuffer(1, samples.length, ac.sampleRate);
  buffer.copyToChannel(samples, 0);
  const source = ac.createBufferSource();
  source.buffer = buffer;
  source.connect(ac.destination);
  source.start();
}

// Four strings, tuned G D A E, using a plucked-string model (Karplus-Strong).
function violinToy(box) {
  const { canvas, g, size } = surface(box);
  canvas.style.cssText = 'touch-action:pan-y;cursor:pointer';
  const strings = [['G', 196], ['D', 293.66], ['A', 440], ['E', 659.25]].map(([name, f]) => ({ name, f, hit: -1e9 }));
  const pluck = (s) => {
    s.hit = performance.now();
    const rate = context().sampleRate;
    const out = new Float32Array(rate * 1.6);
    const period = Math.round(rate / s.f);
    const ring = Float32Array.from({ length: period }, () => Math.random() * .5 - .25);
    for (let i = 0; i < out.length; i++) {
      const j = i % period;
      out[i] = ring[j];
      ring[j] = (ring[j] + ring[(j + 1) % period]) * .498;
    }
    play(out);
  };
  const x = (i) => size.w * (i + .7) / 4.4;
  let last = null;
  canvas.addEventListener('pointerdown', (e) => {
    last = e.offsetX;
    const i = strings.reduce((best, _, k) => Math.abs(x(k) - e.offsetX) < Math.abs(x(best) - e.offsetX) ? k : best, 0);
    pluck(strings[i]);
  });
  canvas.addEventListener('pointermove', (e) => {
    // Sound is only allowed after a first click, so sweeping is silent until then.
    if (last !== null && audio) strings.forEach((s, i) => { if ((last - x(i)) * (e.offsetX - x(i)) < 0) pluck(s); });
    last = e.offsetX;
  });
  canvas.addEventListener('pointerleave', () => { last = null; });
  loop(canvas, (now) => {
    g.clearRect(0, 0, size.w, size.h);
    strings.forEach((s, i) => {
      const age = (now - s.hit) / 1000;
      const bend = reduced ? 0 : Math.exp(-age * 3) * Math.sin(age * (40 + i * 12)) * 9;
      g.strokeStyle = age < .6 ? css('--accent') : css('--muted');
      g.lineWidth = 3.2 - i * .6;
      g.beginPath();
      g.moveTo(x(i), 6);
      g.quadraticCurveTo(x(i) + bend * 2, size.h / 2, x(i), size.h - 20);
      g.stroke();
      g.fillStyle = css('--muted');
      g.textAlign = 'center';
      g.font = '12px Geist, sans-serif';
      g.fillText(s.name, x(i), size.h - 4);
    });
  });
}

// Evolve eight harmonic strengths towards a target tone.
function evolveToy(box, foot) {
  const { canvas, g, size } = surface(box);
  const N = 8;
  const random = () => Array.from({ length: N }, () => Math.random());
  let target, population, generation, running;
  const error = (a) => a.reduce((sum, v, i) => sum + (v - target[i]) ** 2, 0);
  const restart = () => {
    target = random().map((v, i) => v / (1 + i * .25));
    population = Array.from({ length: 30 }, random);
    population.sort((a, b) => error(a) - error(b));
    generation = 0;
    running = false;
  };
  const step = () => {
    const parents = population.slice(0, 8);
    const pick = () => parents[Math.floor(Math.random() * parents.length)];
    population = [population[0], ...Array.from({ length: 29 }, () => {
      const a = pick(), b = pick();
      return a.map((v, i) => Math.min(1, Math.max(0, (Math.random() < .5 ? v : b[i]) + (Math.random() < .2 ? (Math.random() - .5) * .3 : 0))));
    })];
    population.sort((p, q) => error(p) - error(q));
    generation++;
  };
  const tone = (weights) => {
    const rate = context().sampleRate;
    const out = new Float32Array(rate);
    const total = weights.reduce((a, b) => a + b, 0) || 1;
    for (let n = 0; n < out.length; n++) {
      const t = n / rate;
      const fade = Math.min(1, t * 40, (1 - t) * 5);
      out[n] = weights.reduce((sum, w, i) => sum + w * Math.sin(2 * Math.PI * 220 * (i + 1) * t), 0) / total * .3 * fade;
    }
    play(out);
  };
  restart();

  const controls = document.createElement('span');
  for (const [label, action] of [
    ['Evolve', () => { if (generation >= 60) restart(); running = true; }],
    ['Target', () => tone(target)],
    ['Evolved', () => tone(population[0])],
  ]) {
    const button = document.createElement('button');
    button.className = 'mini';
    button.textContent = label;
    button.addEventListener('click', action);
    controls.append(button, ' ');
  }
  foot.querySelector('.hint').after(controls);

  let wait = 0;
  loop(canvas, (now, dt) => {
    wait += dt;
    if (running && wait > .09) {
      step();
      wait = 0;
      running = generation < 60;
    }
    g.clearRect(0, 0, size.w, size.h);
    const w = size.w / N, h = size.h - 18;
    for (let i = 0; i < N; i++) {
      g.fillStyle = css('--accent');
      g.fillRect(i * w + 5, h - population[0][i] * h, w - 10, population[0][i] * h);
      g.strokeStyle = css('--ink');
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(i * w + 2, h - target[i] * h);
      g.lineTo((i + 1) * w - 2, h - target[i] * h);
      g.stroke();
    }
    g.fillStyle = css('--muted');
    g.font = '12px Geist, sans-serif';
    g.textAlign = 'left';
    g.fillText(`Generation ${generation} · lines are the target`, 2, size.h - 4);
  });
}

show(OPENING);
