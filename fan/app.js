const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const table = document.querySelector('#table');
const slotsBox = document.querySelector('#slots');
const fan = document.querySelector('#fan');
const deckButton = document.querySelector('#deck');
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

// Assembled here so simple scrapers do not pick the address out of the page.
document.querySelector('#mail').href = 'mai' + 'lto:' + ['bryh', 'berkeley.edu'].join('@');

const CARDS = {
  itty: {
    short: 'Itty Cleanimatics', suit: 'Robots', when: 'Dec 2026', title: 'Itty Cleanimatics', toy: wipeToy, hint: 'Draw a line. It gets wiped.',
    back: '<p>A two-armed mobile robot that finds pen strokes on a table and scrubs them away.</p><p>One whole-body controller moves the base and both arms together. EECS 106A final project, team of four.</p><p><a href="https://twistyyb.github.io/itty-cleanimatics/">See the project</a></p>',
  },
  intuition: {
    short: 'Intuition', suit: 'Data', when: 'May 2026 – now', title: 'Teaching robots from a first-person view', art: 'egocentric video → robot data',
    back: '<p><b>Founding engineer, Intuition.</b></p><p>Data infrastructure and deployment: cameras that see what a worker sees, and the pipeline that turns that video into training data for robots.</p>',
  },
  bench: {
    short: 'Test benches', suit: 'Systems', when: 'Fall 2026', title: 'Bench reservation platform', art: 'book · connect · test',
    back: '<p><b>Tech lead</b>, with Stellantis through Web Development @ Berkeley.</p><p>Reservation and access platform for shared lab test benches, built by a team of developers and designers.</p>',
  },
  bms: {
    short: 'Battery states', suit: 'Robots', when: 'Sep 2026', title: 'Battery state machine', art: 'idle → precharge → drive',
    back: '<p>A battery management state machine in Python, driven by plain tables of triggers and states.</p><p>My onboarding project for Formula Electric at Berkeley.</p><p><a href="https://github.com/twistyyb/bms-state-machine">Code</a></p>',
  },
  embers: {
    short: 'Embers', suit: 'Projects', when: 'Mar 2025', title: 'Embers', art: '1st in FinTech<br>LA Hacks 2025',
    back: '<p>Helps wildfire victims document and value what they lost for insurance claims, using computer vision and an LLM.</p><p>Also 4th overall and a Google Gemini winner.</p><p><a href="https://devpost.com/software/insurefire">Devpost</a></p>',
  },
  evosynth: {
    short: 'Evosynth', suit: 'Projects', when: 'Dec 2025', title: 'Evosynth', toy: evolveToy, hint: 'A small browser version of the idea.',
    back: '<p>An evolutionary algorithm that recreates a target sound from a set of component sounds.</p><p>UC Berkeley CNMAT research final project.</p><p><a href="https://github.com/twistyyb/evosynth">Code</a></p>',
  },
  violin: {
    short: 'Violin', suit: 'Life', when: '2015 – now', title: 'Violin', toy: violinToy, hint: 'Sweep or tap the strings. Sound is synthesized.',
    back: '<p>Concertmaster, and founder of Cub Quartet at Cal.</p><p>Fellowship with professional orchestras at UCLA.</p>',
  },
  swimming: {
    short: 'Swimming', suit: 'Life', when: '2015 – now', title: 'Swimming', art: 'lane 4',
    back: '<p>Cal club and high school varsity.</p><p>Team captain, league champion, CIF finalist, Exemplary Leadership Award.</p>',
  },
  teaching: {
    short: 'Teaching circuits', suit: 'Life', when: '2026 – now', title: 'Teaching circuits', art: 'EE 64<br>electric guitar labs',
    back: '<p>Lab TA for EE 64, circuits and devices: electric-guitar based labs and new curriculum.</p><p>Reader for Physics 5C, thermodynamics and quantum.</p>',
  },
};

const HANDS = {
  researcher: ['itty', 'intuition', 'evosynth', 'teaching'],
  recruiter: ['itty', 'intuition', 'bench', 'embers'],
  curious: ['violin', 'evosynth', 'swimming', 'embers'],
};
// The hand holds cards, the table has a fixed number of places, the deck holds the rest.
const PIPS = { Robots: '◆', Data: '●', Systems: '■', Projects: '▲', Life: '♥' };
const phone = matchMedia('(max-width: 700px)');
let held = [], slots = [], played = [], lifted = null;

function makeCard(id) {
  const c = CARDS[id];
  const el = document.createElement('article');
  el.className = 'card';
  el.dataset.id = id;
  el.tabIndex = -1;
  el.setAttribute('aria-label', c.title);
  const head = `<div class="suit"><span>${c.suit}</span><span>${c.when}</span></div><h2>${c.title}</h2>`;
  el.innerHTML = `<div class="inner">
    <div class="face front">${head}${c.toy ? '<div class="toy"></div>' : `<div class="art">${c.art}</div>`}
      <div class="foot"><span class="hint">${c.hint || ''}</span><button class="flip">More</button></div></div>
    <div class="face back" inert>${head}${c.back}<div class="foot"><button class="flip">Back</button></div></div>
  </div><button class="return" aria-label="Return ${c.title} to your hand" title="Return to hand">×</button>`;
  el.querySelectorAll('.flip').forEach((button) => button.addEventListener('click', () => {
    const flipped = el.classList.toggle('flipped');
    el.querySelector('.front').inert = flipped;
    el.querySelector('.back').inert = !flipped;
    el.querySelector(flipped ? '.back .flip' : '.front .flip').focus({ preventScroll: true });
  }));
  el.querySelector('.return').addEventListener('click', () => putBack(id));
  el.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return;
    // Escape turns a flipped card back over before it returns it to the hand.
    if (el.classList.contains('flipped')) el.querySelector('.back .flip').click();
    else putBack(id);
  });
  return el;
}

const say = (text) => { document.querySelector('#say').textContent = text; };
const remaining = () => Object.keys(CARDS).filter((id) => !held.includes(id) && !slots.includes(id));

// Move an element from where it was (a rectangle) to where it is now.
function fly(el, from, delay = 0) {
  if (reduced || !from) return;
  const to = el.getBoundingClientRect();
  if (!to.width) return;
  el.animate(
    [{ translate: `${from.x + from.width / 2 - to.x - to.width / 2}px ${from.y + from.height / 2 - to.y - to.height / 2}px`, scale: Math.max(.35, from.width / to.width) },
      { translate: '0 0', scale: 1 }],
    { duration: 520, delay, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards', composite: 'add' },
  );
}

// ---- the table ----
const capacity = () => phone.matches ? 1 : innerWidth < 1000 ? 2 : innerWidth < 1210 ? 2 : 3;
function emptySlot() {
  const el = document.createElement('div');
  el.className = 'empty';
  el.textContent = 'Play a card here';
  return el;
}
function buildSlots() {
  slotsBox.replaceChildren(...slots.map(() => emptySlot()));
  slots.forEach((id, i) => { if (id) place(id, i); });
}
function place(id, i) {
  const el = makeCard(id);
  slotsBox.children[i].replaceWith(el);
  CARDS[id].toy?.(el.querySelector('.toy'), el.querySelector('.foot'));
  return el;
}

function play(id, focus) {
  if (slots.includes(id)) return;
  const from = fan.querySelector(`[data-id="${id}"]`)?.getBoundingClientRect();
  const at = held.indexOf(id);
  held.splice(at, 1);
  lifted = null;
  let i = slots.indexOf(null);
  let out, outFrom;
  if (i < 0) {
    out = played.shift();
    i = slots.indexOf(out);
    outFrom = slotsBox.children[i].getBoundingClientRect();
    held.splice(at, 0, out);
  }
  slots[i] = id;
  played.push(id);
  const el = place(id, i);
  renderHand();
  if (out) fly(fan.querySelector(`[data-id="${out}"]`), outFrom);
  if (phone.matches) el.scrollIntoView({ block: 'nearest' });
  fly(el, from);
  if (focus) el.focus({ preventScroll: true });
  say(`${CARDS[id].title} played.${out ? ` ${CARDS[out].title} went back to your hand.` : ''}`);
}

function putBack(id) {
  const i = slots.indexOf(id);
  const from = slotsBox.children[i].getBoundingClientRect();
  slots[i] = null;
  played = played.filter((p) => p !== id);
  held.push(id);
  slotsBox.children[i].replaceWith(emptySlot());
  renderHand();
  const card = fan.querySelector(`[data-id="${id}"]`);
  fly(card, from);
  roving(card);
  card.focus({ preventScroll: true });
  say(`${CARDS[id].title} returned to your hand.`);
}

// ---- the hand ----
function handCard(id) {
  const c = CARDS[id];
  const el = document.createElement('button');
  el.className = 'held';
  el.dataset.id = id;
  el.tabIndex = -1;
  el.setAttribute('aria-label', `Play ${c.title}. ${c.suit}, ${c.when}`);
  el.innerHTML = `<span class="index"><span class="pip">${PIPS[c.suit]}</span><span class="name">${c.short}</span></span>
    <span class="more"><small>${c.suit} · ${c.when}</small><em>Play ↑</em></span>`;
  let touch = false, dragged = false;
  el.addEventListener('pointerdown', (e) => {
    touch = e.pointerType === 'touch';
    dragged = false;
    if (touch || e.button) return;
    // A card can also be flicked or dragged up onto the table.
    const x0 = e.clientX, y0 = e.clientY;
    const move = (m) => {
      if (Math.hypot(m.clientX - x0, m.clientY - y0) > 6) dragged = true;
      if (dragged) { el.classList.add('drag'); el.style.translate = `${m.clientX - x0}px ${m.clientY - y0}px`; }
    };
    const up = (u) => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      if (dragged && y0 - u.clientY > 90) play(id);
      else { el.classList.remove('drag'); el.style.translate = ''; }
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
  });
  el.addEventListener('click', (e) => {
    if (dragged) { dragged = false; return; }
    // On touch the strips are narrow, so the first tap shows the card and the second plays it.
    if (touch && lifted !== id && e.detail) return lift(id);
    play(id, e.detail === 0);
  });
  el.addEventListener('focus', () => roving(el));
  return el;
}
function lift(id) {
  lifted = id;
  fan.querySelectorAll('.held').forEach((el) => el.classList.toggle('lifted', el.dataset.id === id));
}
document.addEventListener('pointerdown', (e) => { if (lifted && !e.target.closest('.held')) lift(null); });
function roving(card) { fan.querySelectorAll('.held').forEach((el) => { el.tabIndex = el === card ? 0 : -1; }); }
fan.addEventListener('keydown', (e) => {
  const cards = [...fan.querySelectorAll('.held')];
  const i = cards.indexOf(document.activeElement);
  const to = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: cards.length - 1 }[e.key];
  if (to === undefined || i < 0) return;
  e.preventDefault();
  cards[(to + cards.length) % cards.length].focus();
});

// Spread the held cards in an arc. Each card's name sits in the strip its neighbour leaves showing.
function layout() {
  const n = held.length;
  const small = phone.matches;
  const width = fan.clientWidth;
  const w = small ? 108 : 176;
  const step = n > 1 ? Math.min(w * (small ? .82 : .8), (width - w - (small ? 14 : 30)) / (n - 1)) : w;
  fan.classList.toggle('narrow', step < 88);
  fan.style.setProperty('--w', w + 'px');
  fan.style.setProperty('--strip', (n > 1 ? Math.min(step, w) : w) + 'px');
  [...fan.querySelectorAll('.held')].forEach((el, i) => {
    const k = i - (n - 1) / 2;
    el.style.left = width / 2 + k * step - w / 2 + 'px';
    el.style.setProperty('--r', k * (small ? 1.6 : 2) + 'deg');
    el.style.setProperty('--y', k * k * (small ? 1.1 : 2) + 'px');
    el.style.zIndex = i + 1;
  });
}
function renderHand() {
  const old = new Map([...fan.querySelectorAll('.held')].map((el) => [el.dataset.id, el]));
  const focused = document.activeElement?.closest('.held')?.dataset.id;
  const at = focused ? [...old.keys()].indexOf(focused) : -1;
  const els = held.map((id) => {
    const el = old.get(id) || handCard(id);
    el.classList.remove('drag', 'lifted');
    el.style.translate = '';
    return el;
  });
  fan.replaceChildren(...els);
  layout();
  if (els.length) {
    const keep = focused && (els.find((el) => el.dataset.id === focused) || els[Math.min(at, els.length - 1)]);
    roving(keep || els[0]);
    keep?.focus({ preventScroll: true });
  }
  const n = remaining().length;
  document.querySelector('#left').textContent = n ? `${n} left` : 'all out';
  deckButton.disabled = !n;
  document.querySelector('#tip').textContent = held.length ? (phone.matches ? 'Your hand. Tap, then tap again to play.' : 'Your hand. Click a card, or drag it up, to play it.') : 'Your hand is empty. Draw a card.';
}

// Start over with these cards: the first few go on the table, the rest into the hand.
function show(ids, places = capacity()) {
  const from = deckButton.getBoundingClientRect();
  slots = Array.from({ length: capacity() }, (_, i) => (i < places && ids[i]) || null);
  played = slots.filter(Boolean);
  held = ids.filter((id) => !slots.includes(id));
  fan.replaceChildren();
  buildSlots();
  renderHand();
  [...slotsBox.querySelectorAll('.card'), ...fan.children].forEach((el, i) => fly(el, from, i * 60));
}

deckButton.addEventListener('click', () => {
  const id = remaining()[0];
  if (!id) return;
  const from = deckButton.getBoundingClientRect();
  held.push(id);
  renderHand();
  fly(fan.querySelector(`[data-id="${id}"]`), from);
  say(`Drew ${CARDS[id].title}.`);
  // The deck disables when empty; keep keyboard users in the hand.
  if (deckButton.disabled) fan.querySelector(`[data-id="${id}"]`).focus({ preventScroll: true });
});

const hands = document.querySelectorAll('[data-hand]');
hands.forEach((button) => button.addEventListener('click', () => {
  hands.forEach((b) => b.setAttribute('aria-pressed', b === button));
  setList(false);
  show(HANDS[button.dataset.hand]);
}));

// ---- list view ----
const viewButton = document.querySelector('#view');
const list = document.querySelector('#list');
const portrait = document.querySelector('.portrait');
function setList(on) {
  if (on === document.body.classList.contains('list')) return;
  document.body.classList.toggle('list', on);
  viewButton.setAttribute('aria-pressed', on);
  viewButton.textContent = on ? 'Table view' : 'List view';
  if (on) {
    list.replaceChildren(portrait, ...Object.keys(CARDS).map((id) => {
      const el = makeCard(id);
      el.querySelector('.back').inert = false;
      return el;
    }));
    slotsBox.replaceChildren();
  } else {
    list.replaceChildren();
    table.prepend(portrait);
    buildSlots();
    layout();
  }
}
viewButton.addEventListener('click', () => setList(!document.body.classList.contains('list')));

function resize() {
  const n = capacity();
  if (n !== slots.length) {
    const keep = played.slice(-n);
    held.push(...played.filter((id) => !keep.includes(id)));
    played = keep;
    slots = Array.from({ length: n }, (_, i) => keep[i] || null);
    if (!document.body.classList.contains('list')) buildSlots();
    renderHand();
  } else layout();
}
addEventListener('resize', resize);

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
      if (quiet > (demo ? 1.2 : 3)) { reset(); quiet = 0; }
    } else quiet = 0;
  });
}

let audio;
const context = () => {
  audio ||= new AudioContext();
  audio.resume();
  return audio;
};
function sound(samples) {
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
    sound(out);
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
    sound(out);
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
  foot.querySelector('.hint').replaceWith(controls);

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

show(['itty', 'violin', 'intuition', 'evosynth', 'embers', 'bench', 'swimming'], 2);
