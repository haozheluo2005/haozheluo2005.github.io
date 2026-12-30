'use strict';

const select = (query) => document.querySelector(query);
const all = (query) => Array.from(document.querySelectorAll(query));
const prompts = [
  ['Does the flat trunk meet its length limit?', true, 'The trunk is 3 m below its 75 m limit.'],
  ['Do both measurements meet their limits?', true, 'The longest branch is 0.2 m below its limit. The trunk still passes.'],
  ['Do all three measurements meet their limits?', false, 'The combined length exceeds 39 m by 2 m. The trunk and longest branch still pass.']
];
const turns = all('button[data-turn]');
const panel = select('.case');
const advance = select('#advance');
const answers = select('#answers');
const question = select('#question');
const feedback = select('#feedback');
let turn = 1;

function showTurn(number) {
  turn = number;
  panel.dataset.turn = String(turn);
  for (const button of turns) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.turn) === turn));
  }
  select('#longest').textContent = turn > 1 ? '5.8 m' : '—';
  select('#combined').textContent = turn > 2 ? '41 m' : '—';
  question.textContent = prompts[turn - 1][0];
  question.hidden = answers.hidden = false;
  advance.hidden = feedback.hidden = true;
}
for (const button of turns) {
  button.addEventListener('click', () => showTurn(Number(button.dataset.turn)));
}
for (const choice of all('[data-choice]')) {
  choice.addEventListener('click', () => {
    const [, expected, reason] = prompts[turn - 1];
    const correct = expected === (choice.dataset.choice === 'yes');
    const verdict = document.createElement('strong');
    verdict.textContent = correct ? 'Correct. ' : 'Not quite. ';
    feedback.classList.toggle('wrong', !correct);
    feedback.replaceChildren(verdict, reason);
    advance.querySelector('span').textContent = turn === 3 ? 'Start over' : 'Next turn';
    answers.hidden = question.hidden = true;
    feedback.hidden = advance.hidden = false;
    advance.focus({preventScroll:true});
  });
}
advance.addEventListener('click', () => {
  showTurn(turn % 3 + 1);
  turns[turn - 1].focus({preventScroll:true});
});

// Integer counts from Table 5. Calculate gains from counts, before rounding.
const results = [
  {model:'GLM-5.3-Flash', multi:[44,67], single:[214,217]},
  {model:'DeepSeek V4.1 Flash', multi:[48,55], single:[232,240]},
  {model:'Qwen3.7-Flash', multi:[20,23], single:[167,169]}
];
const metrics = all('button[data-metric]');
function renderResults(metric) {
  const count = metric === 'single' ? 279 : 94;
  select('#multi-finding').hidden = metric !== 'multi';
  select('#single-finding').hidden = metric !== 'single';
  const pct = n => (100 * n / count).toFixed(2);
  for (const button of metrics) button.setAttribute('aria-pressed', String(button.dataset.metric === metric));
  const rows = results.map(entry => {
    const [initial, evolved] = entry[metric];
    const row = document.createElement('div');
    row.className = 'score';
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = entry.model;
    const bars = document.createElement('div');
    bars.className = 'bars';
    for (const [index, n] of [initial, evolved].entries()) {
      const track = document.createElement('div');
      track.className = 'track';
      const bar = document.createElement('b');
      bar.style.setProperty('--score', n / count);
      const label = document.createElement('span');
      label.className = 'sr-only';
      label.textContent = index ? 'Evolved harness ' : 'Initial harness ';
      track.append(bar, label, pct(n) + '%');
      bars.append(track);
    }
    const gain = document.createElement('span');
    gain.className = 'gain';
    gain.textContent = '+' + pct(evolved-initial) + ' pp';
    row.append(name, bars, gain);
    return row;
  });
  select('#scores').replaceChildren(...rows);
  select('#sample').textContent = 'Table 5 · ' + count + (metric === 'multi' ? ' multi-turn' : ' single-turn') +
    ' test questions. One run per setting. Gains are in percentage points (pp).';
}
metrics.forEach(button => button.addEventListener('click', () => renderResults(button.dataset.metric)));
renderResults('multi');

const figure = select('#figure');
const viewport = figure.querySelector('.scroll-figure');
const zoom = select('#resize-figure');
function setZoom(magnified) {
  viewport.classList.toggle('magnified', magnified);
  zoom.textContent = magnified ? 'Fit to width' : 'Zoom in';
  viewport.scrollTo(0, 0);
}
zoom.addEventListener('click', () => setZoom(!viewport.classList.contains('magnified')));
for (const opener of all('[data-open]')) {
  opener.addEventListener('click', () => {
    const dialog = select('#' + opener.dataset.open);
    if (dialog === figure) {
      const image = opener.querySelector('img').cloneNode();
      image.loading = 'eager';
      select('#figure-title').textContent = opener.dataset.title;
      viewport.style.setProperty('--full-width', image.getAttribute('width') + 'px');
      viewport.replaceChildren(image);
      setZoom(matchMedia('(max-width:940px)').matches);
    }
    dialog.showModal();
    if (dialog === figure) viewport.scrollTo(0, 0);
  });
}
for (const dialog of all('dialog')) {
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
}
const links = all('.links a');
const destinations = links.map(a => select(a.hash));
function markSection() {
  let index = -1;
  destinations.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= 125) index = i;
  });
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 5) index = links.length - 1;
  links.forEach((a, i) => {
    if (i === index) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', markSection, {passive:true});
window.addEventListener('resize', markSection);
markSection();
