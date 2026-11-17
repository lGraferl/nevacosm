'use strict';
const byId = id => document.getElementById(id);
const page = byId('n45-2561');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width:760px)');
const ease = 'cubic-bezier(.22,1,.36,1)';

function fitFrame() {
  page.style.zoom = mobile.matches ? 1 : document.documentElement.clientWidth / 1440;
  const description = byId('n62-2877');
  if (mobile.matches) byId('n62-2987').before(description);
  else page.insertBefore(description, byId('n45-2813'));
}
fitFrame();
addEventListener('resize', fitFrame);

function anchor(id, target) {
  const node = byId(id);
  const link = document.createElement('a');
  link.id = node.id;
  link.className = node.className;
  link.href = '#' + target;
  link.append(...node.childNodes);
  node.replaceWith(link);
}
anchor('n37-120', 'company-history');
anchor('n37-128', 'n45-2838');
anchor('n45-2771', 'n67-3321');

const initialHistory = byId('n67-3183');
const states = [initialHistory, byId('history-two').content.firstElementChild, byId('history-three').content.firstElementChild];
let active = 0;
const marker = document.createElement('span');
marker.id = 'company-history';
marker.style.cssText = 'position:absolute;top:3299px';
initialHistory.before(marker);
byId('n37-120').onclick = event => {
  event.preventDefault();
  states[active].scrollIntoView({behavior: reduced.matches ? 'instant' : 'smooth'});
};
// The animated line is also the clock for the active history item.
let historyProgress;
let historyVisible = false;
function syncHistoryPlayback() {
  if (!historyProgress) return;
  if (historyVisible && !document.hidden) historyProgress.play();
  else historyProgress.pause();
}
const historyObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.target === states[active]) historyVisible = entry.isIntersecting;
  }
  syncHistoryPlayback();
});
document.addEventListener('visibilitychange', syncHistoryPlayback);

function selectHistory(target, keyboard = false) {
  historyProgress?.cancel();
  if (target !== active) {
    const previous = states[active];
    const focusIndex = [...previous.querySelectorAll('[role=button]')].indexOf(document.activeElement);
    historyObserver.unobserve(previous);
    previous.replaceWith(states[target]);
    active = target;
    historyObserver.observe(states[target]);
    scheduleMotion();
    if (keyboard || focusIndex >= 0) {
      states[target].querySelectorAll('[role=button]')[keyboard ? target : focusIndex].focus({preventScroll:true});
    }
    if (!reduced.matches) states[target].lastElementChild.animate([{opacity:.35},{opacity:1}],{duration:400,easing:ease});
  }
  const fill = states[active].querySelector('.history-progress-fill');
  const animation = fill.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}], {
    duration:5000, easing:'linear', fill:'both'
  });
  historyProgress = animation;
  animation.onfinish = () => {
    if (historyProgress === animation) selectHistory((active + 1) % states.length);
  };
  syncHistoryPlayback();
}
states.forEach((state,index) => {
  if (index) state.classList.add('history-state');
  const rows = [...state.firstElementChild.children].filter(row => /^0[123]$/.test(row.firstElementChild?.textContent.trim()));
  rows.forEach((row, target) => {
    row.setAttribute('role','button');
    row.tabIndex = 0;
    row.setAttribute('aria-pressed',String(index === target));
    if (target === index) {
      const line = row.nextElementSibling;
      const fill = document.createElement('span');
      fill.className = 'history-progress-fill';
      line.classList.add('history-progress');
      line.replaceChildren(fill);
    }
    row.onclick = () => selectHistory(target);
    row.onkeydown = event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectHistory(target, true); }
    };
  });
});

historyObserver.observe(initialHistory);
selectHistory(0);

const brands = byId('n45-2838');
const track = document.createElement('div');
track.className = 'brand-track';
track.append(...brands.children);
const copy = [...track.children].map(logo => {
  const duplicate = logo.cloneNode(true);
  [duplicate,...duplicate.querySelectorAll('[id]')].forEach(el => el.removeAttribute('id'));
  duplicate.setAttribute('aria-hidden','true');
  return duplicate;
});
track.append(...copy);
brands.append(track);

function enter(node, offset, delay = 0, scale = 1, blur = 0) {
  if (reduced.matches) return;
  node.animate([
    {opacity:0,transform:'translateY('+offset+'px) scale('+scale+')',filter:'blur('+blur+'px)'},
    {opacity:1,transform:'translateY(0) scale(1)',filter:'blur(0)'}
  ], {duration:1000,delay,easing:ease,fill:'backwards'});
}
function animateWords(title) {
  if (reduced.matches) return;
  const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) texts.push(walker.currentNode);
  let index = 0;
  for (const text of texts) {
    const replacement = document.createDocumentFragment();
    for (const word of text.textContent.split(/(\s+)/)) {
      if (!word.trim()) {replacement.append(word);continue;}
      const span = document.createElement('span');
      span.style.display = 'inline-block';
      span.textContent = word;
      replacement.append(span);
      enter(span,40,100+index++*60,1,8);
    }
    text.replaceWith(replacement);
  }
}
document.fonts.ready.then(() => {
  enter(byId('n45-2767'),-28,200);
  animateWords(byId('n45-2807'));
  enter(byId('n45-2808'),24,700);
  enter(byId('n45-2813'),60,500,.97);
  const entrances = new Map();
  function reveal(node, offset, delay = 0) {
    entrances.set(node, {offset, delay});
  }
  document.querySelectorAll('h2').forEach(node => reveal(node, 40));
  document.querySelectorAll('#n62-2987 > div:not(#n62-2880), #n67-3168 > div, #n67-3325 > div').forEach(card => {
    reveal(card, 40);
    const details = card.lastElementChild;
    [...details.children].forEach((child, i) => reveal(child, 20, 110 + i * 90));
  });
  states.forEach(state => {
    state.querySelectorAll('[role=button]').forEach((row, i) => reveal(row, 30, i * 70));
  });
  ['n62-2877','n67-3324','n67-3350','n67-3352'].forEach(id => reveal(byId(id), 20));
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const node = entry.target;
      observer.unobserve(node);
      const {offset, delay} = entrances.get(node);
      if (node.matches('h2')) animateWords(node);
      else enter(node, offset, delay);
    }
  }, {threshold: .12});
  entrances.forEach((_, node) => observer.observe(node));
});

// Measure each stationary frame once per scroll tick before writing transforms.
const motionGroups = new Map();
function bindMotion(frame, element, property, value) {
  if (!motionGroups.has(frame)) motionGroups.set(frame, []);
  motionGroups.get(frame).push({element, property, value});
}
const photos = [
  byId('n62-2880'), byId('n67-3351'),
  ...states.map(state => state.lastElementChild),
  ...document.querySelectorAll('#n67-3325 > div > div:first-child')
];
photos.forEach(frame => {
  frame.classList.add('motion-photo');
  bindMotion(frame, frame, '--photo-y', progress => (progress * 14 - 7).toFixed(2) + '%');
});
['n62-2987', 'n67-3168', 'n67-3325'].forEach(id => {
  const cards = [...byId(id).children].filter(card => card.id !== 'n62-2880');
  cards.forEach((card, index) => {
    card.classList.add('motion-card');
    // Measure the card's normal layout position by subtracting its previous displacement.
    bindMotion(card, card, '--card-y', progress => {
      const distance = mobile.matches ? 16 : 40;
      const depth = index % 2 ? .45 : 1;
      return ((.5 - progress) * 2 * distance * depth).toFixed(2) + 'px';
    });
  });
});
const section = byId('n67-3347');
const portrait = byId('n67-3351');
bindMotion(portrait, portrait, '--portrait-scale', progress => (.86 + .14 * Math.sin(Math.PI * progress)).toFixed(4));
['n67-3348', 'n67-3349'].forEach((id, index) => {
  const line = byId(id);
  line.classList.add('motion-line');
  bindMotion(section, line, '--line-x', progress => ((progress - .5) * (mobile.matches ? 9 : 20) * (index ? -1 : 1)).toFixed(2) + '%');
});

let motionFrame = 0;
function scheduleMotion() {
  if (!motionFrame && !reduced.matches) motionFrame = requestAnimationFrame(updateMotion);
}
function updateMotion() {
  motionFrame = 0;
  const viewport = window.innerHeight;
  const zoom = Number(page.style.zoom) || 1;
  const writes = [];
  for (const [frame, effects] of motionGroups) {
    if (!frame.isConnected) continue;
    const bounds = (frame === section && mobile.matches ? section.parentElement : frame).getBoundingClientRect();
    const displacement = parseFloat(frame.style.getPropertyValue('--card-y')) || 0;
    const top = bounds.top - displacement * zoom;
    if (top > viewport + 100 || top + bounds.height < -100) continue;
    const progress = Math.min(1, Math.max(0, (viewport - top) / (viewport + bounds.height)));
    for (const effect of effects) writes.push([effect, effect.value(progress)]);
  }
  for (const [effect, value] of writes) effect.element.style.setProperty(effect.property, value);
}
addEventListener('scroll', scheduleMotion, {passive: true});
addEventListener('resize', scheduleMotion);
reduced.addEventListener('change', scheduleMotion);
document.fonts.ready.then(scheduleMotion);
scheduleMotion();

// Lumora applies its magnetic override to both hero actions.
const hoverPointer = matchMedia('(any-hover: hover) and (any-pointer: fine)');
function enableMagnet(button) {
  const stiffness = 260, damping = 18, mass = .4;
  let x = 0, y = 0, vx = 0, vy = 0, targetX = 0, targetY = 0;
  let frame = 0, previousTime = 0;
  function reset() {
    cancelAnimationFrame(frame);
    frame = x = y = vx = vy = targetX = targetY = 0;
    button.style.removeProperty('translate');
  }
  function tick(now) {
    const dt = Math.min(.032, (now - previousTime) / 1000);
    previousTime = now;
    const steps = Math.max(1, Math.ceil(dt * 240));
    const step = dt / steps;
    for (let i = 0; i < steps; i++) {
      vx += (stiffness * (targetX - x) - damping * vx) / mass * step;
      vy += (stiffness * (targetY - y) - damping * vy) / mass * step;
      x += vx * step;
      y += vy * step;
    }
    if (Math.max(Math.abs(targetX-x), Math.abs(targetY-y), Math.abs(vx), Math.abs(vy)) < .025) {
      x = targetX; y = targetY; vx = vy = frame = 0;
    } else frame = requestAnimationFrame(tick);
    button.style.translate = x || y ? x + 'px ' + y + 'px' : '';
  }
  function move(nextX, nextY) {
    targetX = nextX;
    targetY = nextY;
    if (!frame) {
      previousTime = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  button.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reduced.matches || !hoverPointer.matches) return;
    const rect = button.getBoundingClientRect();
    const zoom = Number(page.style.zoom) || 1;
    move((event.clientX - rect.left - rect.width/2) * .22 / zoom,
         (event.clientY - rect.top - rect.height/2) * .30 / zoom);
  });
  button.addEventListener('pointerleave', () => { if (frame || x || y) move(0, 0); });
  button.addEventListener('pointercancel', reset);
  window.addEventListener('blur', reset);
  reduced.addEventListener('change', reset);
  hoverPointer.addEventListener('change', reset);
}

for (const id of ['n37-120','n37-128','n45-2803','n67-3243']) {
  const button = byId(id);
  button.classList.add('roll-button');
  const label = button.firstElementChild;
  const text = label.textContent;
  const track = document.createElement('span');
  track.className = 'roll-track';
  const first = document.createElement('span');
  first.textContent = text;
  const second = first.cloneNode(true);
  second.setAttribute('aria-hidden','true');
  track.append(first, second);
  label.classList.add('roll-window');
  label.replaceChildren(track);
}
enableMagnet(byId('n37-120'));
enableMagnet(byId('n37-128'));

const heroVideo = document.querySelector('.hero-video');
const heroLoader = document.querySelector('.hero-loader');
async function startHeroVideo() {
  try {
    await heroVideo.play();
  } catch {
    // Browsers with autoplay disabled can start playback with native controls.
    heroVideo.controls = true;
    heroVideo.poster = 'frame0-imgImage53.png';
  }
  heroVideo.classList.add('ready');
  heroLoader.hidden = true;
}
setTimeout(startHeroVideo, 3000);
