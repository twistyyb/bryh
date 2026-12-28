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
  researcher: ['itty', 'intuition', 'evosynth', 'teaching'],
  recruiter: ['itty', 'intuition', 'bench', 'embers'],
  curious: ['violin', 'evosynth', 'swimming', 'embers'],
};
const OPENING = ['itty', 'violin', 'intuition', 'evosynth'];
const TILT = [-1, .8, .9, -.7];
const phone = matchMedia('(max-width: 620px) and (orientation: portrait)');
const portrait = document.querySelector('.portrait');
const pileButton = document.querySelector('#pile');
const listBox = document.querySelector('#list');
const say = (text) => { document.querySelector('#say').textContent = text; };

// The table: a fixed number of places. Each holds { id, el, held, at } or nothing.
const places = Array.from({ length: 4 }, (_, i) => {
  const box = document.createElement('div');
  box.className = 'place';
  box.style.gridArea = 'abcd'[i];
  table.append(box);
  return { box, card: null };
});
const size = () => (phone.matches ? 2 : 4);
let deck = Object.keys(CARDS);
let discard = [];
let clock = 0;

const headOf = (c) => `<div class="suit"><span>${c.suit} · ${c.when}</span></div><h2>${c.title}</h2>`;

function makeCard(id, index) {
  const c = CARDS[id];
  const el = document.createElement('article');
  el.className = 'card';
  el.dataset.id = id;
  el.style.setProperty('--r', TILT[index] + 'deg');
  el.setAttribute('aria-label', c.title);
  el.innerHTML = `<button class="hold" aria-pressed="false" aria-label="Hold ${c.title}">Hold</button><div class="inner">
    <div class="face front">${headOf(c)}${c.toy ? '<div class="toy"></div>' : `<div class="art"><span>${c.art}</span></div>`}
      <div class="foot"><span class="hint">${c.hint || ''}</span><button class="flip">More</button></div></div>
    <div class="face back" inert>${headOf(c)}<div class="body">${c.back}</div><div class="foot"><button class="flip">Back</button></div></div>
  </div>`;
  el.querySelectorAll('.flip').forEach((button) => button.addEventListener('click', () => {
    const flipped = el.classList.toggle('flipped');
    el.querySelector('.front').inert = flipped;
    el.querySelector('.back').inert = !flipped;
    el.querySelector(flipped ? '.back .flip' : '.front .flip').focus({ preventScroll: true });
  }));
  return el;
}

// The oldest card that is not held goes first; empty places are filled before that.
function nextPlace() {
  const open = places.slice(0, size());
  return open.find((p) => !p.card)
    || open.filter((p) => !p.card.held).sort((a, b) => a.card.at - b.card.at)[0];
}

function status() {
  const target = nextPlace();
  places.forEach((p) => p.card?.el.classList.toggle('next', p === target && deck.length + discard.length > 0));
  const stuck = !target;
  deckButton.disabled = stuck || !(deck.length + discard.length);
  document.querySelector('#left').textContent = stuck ? 'all held' : deck.length ? `${deck.length} left` : 'reshuffle';
  const last = discard[discard.length - 1];
  pileButton.disabled = stuck || !last;
  document.querySelector('#top').textContent = last ? CARDS[last].title : 'empty';
  document.querySelector('#gone').textContent = last ? 'take back' : '';
  pileButton.setAttribute('aria-label', last ? `Take back ${CARDS[last].title} from the discard pile` : 'Discard pile, empty');
  document.querySelector('#note').textContent = stuck ? 'Every card is held. Let one go to draw.' : 'Hold a card to keep it on the table.';
}

// Animate a card between its place and one of the piles.
function fly(el, pile, out, delay = 0) {
  const from = pile.getBoundingClientRect();
  const to = el.getBoundingClientRect();
  const away = {
    translate: `${from.x + from.width / 2 - to.x - to.width / 2}px ${from.y + from.height / 2 - to.y - to.height / 2}px`,
    scale: Math.min(.4, from.width / to.width), opacity: 0,
  };
  const home = { translate: '0 0', scale: 1, opacity: 1 };
  return el.animate(out ? [home, away] : [away, home], { duration: out ? 450 : 600, delay, easing: 'cubic-bezier(.16,1,.3,1)', fill: out ? 'forwards' : 'backwards' });
}

function clear(place) {
  const { card } = place;
  if (!card) return;
  place.card = null;
  discard.push(card.id);
  const el = card.el;
  if (reduced || document.body.classList.contains('list')) return el.remove();
  const r = { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight };
  const box = place.box.getBoundingClientRect();
  Object.assign(el.style, { position: 'fixed', left: box.left + r.left + 'px', top: box.top + r.top + 'px', width: r.width + 'px', height: r.height + 'px', margin: 0, zIndex: 10 });
  el.classList.add('leaving');
  el.inert = true;
  document.body.append(el);
  fly(el, pileButton, true).finished.then(() => el.remove());
}

function put(place, id, from = deckButton, delay = 0) {
  clear(place);
  const el = makeCard(id, places.indexOf(place));
  const card = { id, el, held: false, at: ++clock };
  place.card = card;
  place.box.append(el);
  CARDS[id].toy?.(el.querySelector('.toy'), el.querySelector('.foot'));
  const hold = el.querySelector('.hold');
  hold.addEventListener('click', () => {
    card.held = !card.held;
    el.classList.toggle('held', card.held);
    hold.setAttribute('aria-pressed', card.held);
    hold.textContent = card.held ? 'Held' : 'Hold';
    status();
  });
  if (!reduced) fly(el, from, false, delay);
}

function draw() {
  const place = nextPlace();
  if (!place) return;
  if (!deck.length) deck = discard.splice(0);
  const id = deck.shift();
  if (!id) return;
  const old = place.card?.id;
  put(place, id);
  say(`Dealt ${CARDS[id].title}.` + (old ? ` ${CARDS[old].title} went to the discard pile.` : ''));
  status();
}
deckButton.addEventListener('click', draw);
pileButton.addEventListener('click', () => {
  const place = nextPlace();
  if (!place || !discard.length) return;
  const id = discard.pop();
  put(place, id, pileButton);
  say(`Took back ${CARDS[id].title}.`);
  status();
});

// Deal a set of cards into every place that is not held.
function show(ids) {
  const held = places.filter((p) => p.card?.held).map((p) => p.card.id);
  const wanted = ids.filter((id) => !held.includes(id));
  const free = places.slice(0, size()).filter((p) => !p.card?.held);
  const dealing = wanted.slice(0, free.length);
  free.forEach(clear);
  const out = new Set([...held, ...dealing]);
  // Whatever of the hand did not fit is drawn next.
  const rest = wanted.slice(free.length);
  discard = discard.filter((id) => !out.has(id) && !rest.includes(id));
  deck = [...rest, ...Object.keys(CARDS).filter((id) => !out.has(id) && !rest.includes(id) && !discard.includes(id))];
  dealing.forEach((id, i) => put(free[i], id, deckButton, i * 90));
  status();
}

const hands = document.querySelectorAll('[data-hand]');
hands.forEach((button) => button.addEventListener('click', () => {
  hands.forEach((b) => b.setAttribute('aria-pressed', b === button));
  setList(false);
  show(HANDS[button.dataset.hand]);
  say(`Dealt the ${button.textContent} hand.`);
}));

const viewButton = document.querySelector('#view');
function setList(on) {
  if (on === document.body.classList.contains('list')) return;
  document.body.classList.toggle('list', on);
  viewButton.setAttribute('aria-pressed', on);
  viewButton.textContent = on ? 'Table view' : 'List view';
  if (on) {
    const me = portrait.cloneNode(true);
    listBox.replaceChildren(me, ...Object.values(CARDS).map((c) => {
      const el = document.createElement('article');
      el.className = 'entry';
      el.innerHTML = headOf(c) + c.back;
      return el;
    }));
  } else listBox.replaceChildren();
}
viewButton.addEventListener('click', () => setList(!document.body.classList.contains('list')));

// Going between phone and wide screens changes how many places there are.
phone.addEventListener('change', () => {
  if (size() === 4) places.slice(2).forEach((p) => { if (!p.card) draw(); });
  else places.slice(2).forEach((p) => {
    if (!p.card) return;
    const spare = places.slice(0, 2).find((q) => !q.card.held);
    if (p.card.held && spare) {
      const id = p.card.id;
      clear(p);
      discard.pop();
      put(spare, id);
      spare.box.querySelector('.hold').click();
    } else clear(p);
  });
  status();
});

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

// Lets a canvas toy be played from the keyboard.
function keys(canvas, label, press) {
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'button');
  canvas.setAttribute('aria-label', label);
  canvas.addEventListener('keydown', (e) => { if (press(e.key)) e.preventDefault(); });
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
  keys(canvas, 'Drawing table. Press Enter to draw a line and watch it get wiped.', (key) => {
    if (key !== 'Enter' && key !== ' ') return false;
    demo = false;
    script();
    return true;
  });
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
  keys(canvas, 'Violin strings. Press 1 to 4 to pluck G, D, A or E.', (key) => {
    if (!strings[key - 1]) return false;
    pluck(strings[key - 1]);
    return true;
  });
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

show(OPENING);
