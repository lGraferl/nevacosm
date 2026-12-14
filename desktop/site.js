'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const page = $('#page');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ease = 'cubic-bezier(.22,1,.36,1)';

// One desktop artboard. Keep the 1728 px grid and the proportions of the original site.
function fitFrame(){
  page.style.zoom = document.documentElement.clientWidth / 1728;
}
fitFrame();
addEventListener('resize', fitFrame);
const header = $('header');
const sections = $$('header nav a[href^="#"],header a.btn').map(link=>[link,$(link.hash)]);
function updateHeader(){
  header.classList.toggle('scrolled',scrollY>12);
  for(const [a,section] of sections){
    const box=section.getBoundingClientRect();
    const y=header.offsetHeight * Number(page.style.zoom) + innerHeight * .24;
    a.classList.toggle('active',box.top<=y && box.bottom>y);
  }
}
updateHeader();
addEventListener('scroll',updateHeader,{passive:true});

const tools=$$('header button[aria-controls]');
function closeTools(except){
  for(const button of tools){
    if(button===except) continue;
    button.setAttribute('aria-expanded','false');
    document.getElementById(button.getAttribute('aria-controls')).hidden=true;
  }
}
for(const button of tools){
  const panel=document.getElementById(button.getAttribute('aria-controls'));
  button.addEventListener('click',()=>{
    const opening=panel.hidden;
    closeTools();
    if(opening){
      panel.hidden=false;
      button.setAttribute('aria-expanded','true');
      panel.querySelector('input,button')?.focus({preventScroll:true});
    }
  });
}
document.addEventListener('click',e=>{
  if(!e.target.closest('.popover,header button[aria-controls]'))closeTools();
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    tools.find(b=>b.getAttribute('aria-expanded')==='true')?.focus();
    closeTools();
  }
});
$('#languages button').onclick=()=>{$('.lang').focus();closeTools()};
const field=$('#search input'), results=$('#search ul');
const normalize=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]+/g,' ').trim();
const searchIndex=$$('section:not(#banner),.products>a,.brands>a,footer,details').map(n=>{
  const label=n.querySelector('h1,h2,h3,summary span,.brands span')||n.querySelector('address');
  return {label:label?.innerText.replaceAll('\n',' ')||n.innerText,body:normalize(n.textContent),node:n};
});
function findResults(){
  const q=normalize(field.value);
  results.replaceChildren();
  results.hidden=!q;
  if(!q)return;
  const terms=q.split(' ');
  const hits=searchIndex.filter(item=>terms.every(t=>item.body.includes(t)))
    .sort((a,b)=>a.body.length-b.body.length).slice(0,6);
  for(const {node,label} of hits){
    const li=document.createElement('li'),a=document.createElement('a');
    a.textContent=label;
    a.href=node.href || '#'+(node.id || 'labs');
    if(node.href){a.target='_blank';a.rel='noopener'}
    a.onclick=()=>{if(node.tagName==='DETAILS')node.open=true;closeTools()};
    li.append(a);results.append(li);
  }
  const link=document.createElement('a');
  link.href='https://www.nevcos.ru/search/?q='+encodeURIComponent(field.value);
  link.target='_blank';link.rel='noopener';link.textContent=hits.length?'Искать на всём сайте ↗':'На странице ничего не найдено. Искать на сайте ↗';
  results.append(document.createElement('li'));results.lastChild.append(link);
}
field.oninput=findResults;
$('#search').onsubmit=e=>{e.preventDefault();findResults();results.querySelector('a')?.click()};

// Banner and full-size playback use the same local video.
const slides=$$('.slide'), markers=$$('.counter button'), hero=$('.hero'), film=$('.slide video');
const player=$('#player'), full=$('#player video');
let current=0,timer,visible=true,paused=false;
function playLoop(){
  clearTimeout(timer);
  const running=visible && !document.hidden && !reduced.matches && !player.open && !paused;
  if(running && !current)film.play().catch(()=>{});
  else film.pause();
  if(running && !hero.matches(':focus-within') && !hero.querySelector('.slider-controls:hover')){
    timer=setTimeout(()=>showSlide(current+1),5000);
  }
}
function showSlide(index){
  current=(index+slides.length)%slides.length;
  slides.forEach((s,i)=>{
    s.inert=i!==current;
    s.classList.toggle('active',i===current);
    markers[i].setAttribute('aria-pressed',String(i===current));
  });
  $('.counter span').textContent=String(current+1).padStart(2,'0');
  playLoop();
}
markers.forEach((b,i)=>b.onclick=()=>showSlide(i));
$$('.arrows button').forEach((b,i)=>b.onclick=()=>showSlide(current+(i?1:-1)));
hero.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();showSlide(current+(e.key==='ArrowRight'?1:-1));markers[current].focus();
  }
};
hero.addEventListener('focusin',playLoop);
hero.addEventListener('focusout',()=>requestAnimationFrame(playLoop));
$('.slider-controls').onpointerenter=()=>clearTimeout(timer);
$('.slider-controls').onpointerleave=()=>{if(hero.contains(document.activeElement))document.activeElement.blur();requestAnimationFrame(playLoop)};
document.addEventListener('visibilitychange',playLoop);
reduced.addEventListener('change',playLoop);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;playLoop()}).observe(hero);
slides[0].onclick=()=>{
  player.showModal();playLoop();
  full.currentTime=0;
  full.play().catch(()=>{});
};
player.onclose=()=>{full.pause();playLoop()};
for(const d of $$('dialog')){
  d.querySelector('.close').onclick=()=>d.close();
  d.onclick=e=>{
    const rect=d.getBoundingClientRect();
    if(e.target===d&&(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom))d.close();
  };
}
const pauseBanner=$('#pause-banner');
pauseBanner.onclick=()=>{
  paused=!paused;
  pauseBanner.setAttribute('aria-pressed',String(paused));
  pauseBanner.setAttribute('aria-label',paused?'Возобновить смену слайдов':'Приостановить смену слайдов');
  playLoop();
};
const bar=$('.video-bar'),seek=bar.querySelector('input'),play=$('#playback'),sound=$('#sound');
full.controls=false;
bar.hidden=false;
function clock(t){
  if(!Number.isFinite(t))return '00:00';
  return [Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':');
}
function progress(){
  seek.max=full.duration||1;
  seek.value=full.currentTime;
  seek.style.setProperty('--time',(100*seek.value/seek.max)+'%');
  $('#elapsed').textContent=clock(full.currentTime)+'  /  '+clock(full.duration);
}
seek.oninput=()=>{full.currentTime=Number(seek.value);progress()};
full.ontimeupdate=full.onloadedmetadata=progress;
play.onclick=full.onclick=()=>full.paused?full.play().catch(()=>{full.controls=true;bar.hidden=true}):full.pause();
function playback(){
  play.dataset.paused=String(full.paused);
  play.setAttribute('aria-label',full.paused?'Смотреть':'Пауза');
}
full.onplay=full.onpause=playback;
playback();
sound.onclick=()=>{
  full.muted=!full.muted;
  sound.setAttribute('aria-pressed',String(!full.muted));
  sound.setAttribute('aria-label',full.muted?'Включить звук':'Выключить звук');
};
$('#expand').onclick=async()=>{
  if(document.fullscreenElement)return document.exitFullscreen();
  try{await full.requestFullscreen()}catch{full.webkitEnterFullscreen?.()}
};
const journal=$('.viewport');
journal.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();
    journal.scrollBy({left:e.key==='ArrowRight'?104:-104,behavior:reduced.matches?'instant':'smooth'});
  }
};
let drag;
journal.onpointerdown=e=>{
  if(e.button===0 && e.pointerType==='mouse')drag={id:e.pointerId,x:e.clientX,from:journal.scrollLeft};
};
journal.onpointermove=e=>{
  if(drag?.id!==e.pointerId||!e.buttons)return;
  const dx=(e.clientX-drag.x)/Number(page.style.zoom);
  if(Math.abs(dx)>4){journal.setPointerCapture(e.pointerId);journal.scrollLeft=drag.from-dx}
};
addEventListener('pointerup',()=>drag=null);
addEventListener('pointercancel',()=>drag=null);

// Set window.nevcosConfig before this file to enable a real backend.
// The endpoint must validate consent and verify the captcha token server-side.
const config=window.nevcosConfig||{};
const formModal=$('#contact'), form=$('#contact form'), alertText=$('#contact [role=alert]');
const mail=form.elements.email, submit=form.querySelector('button');
let mode,live,widget;
function error(message,input){
  alertText.textContent=message;
  if(input){input.classList.add('invalid');input.focus()}
}
function mountCaptcha(){
  const render=()=>{
    if(!live||!formModal.open)return;
    if(widget!=null)window.smartCaptcha.reset(widget);
    else widget=window.smartCaptcha.render('captcha',{sitekey:config.sitekey,hl:'ru'});
  };
  if(window.smartCaptcha){render();return}
  if($('#captcha-script'))return;
  const script=document.createElement('script');
  script.id='captcha-script';
  script.src='https://smartcaptcha.yandexcloud.net/captcha.js?render=onload';
  script.onload=render;
  script.onerror=()=>{script.remove();error('Не удалось загрузить проверку. Попробуйте позже.')};
  document.head.append(script);
}
function showForm(type){
  mode=type;
  const feedback=type==='feedback';
  live=Boolean(config[type] && config.sitekey);
  form.reset();form.hidden=false;alertText.textContent='';
  $('#modal-title').classList.remove('success');
  $('#modal-title').textContent=feedback?'Задать вопрос':'Подписка на новости';
  $('#intro').textContent=feedback?'Оставьте адрес электронной почты, и мы пришлём на него ответ.':'Будем присылать новости о продуктах и советы по уходу за собой и домом.';
  $$('.feedback').forEach(el=>{el.hidden=!feedback;el.firstElementChild.disabled=!feedback});
  $$('#contact .invalid').forEach(el=>el.classList.remove('invalid'));
  $('#captcha').hidden=!live;
  $('#demo').textContent=live?'':'Деморежим. Проверка SmartCaptcha и отправка данных отключены.';
  formModal.showModal();
  if(live)mountCaptcha();
  if(feedback)form.elements.name.focus();
  else{
    mail.value=$('#email').value.trim();mail.focus();
    if(mail.value && !validMail())error('Проверьте адрес. Например, name@example.ru',mail);
  }
}
function validMail(){return /^\S+@[^\s@]+\.[^\s@]+$/.test(mail.value.trim()) && mail.validity.valid}
$('#newsletter form').onsubmit=e=>{e.preventDefault();showForm('subscribe')};
$('#ask').onclick=()=>showForm('feedback');
form.oninput=e=>{e.target.classList.remove('invalid');alertText.textContent=''};
form.onsubmit=async e=>{
  e.preventDefault();
  if(mode==='feedback'&&!form.elements.name.value.trim())return error('Укажите имя.',form.elements.name);
  if(!validMail())return error('Проверьте адрес. Например, name@example.ru',mail);
  if(mode==='feedback'&&!form.elements.question.value.trim())return error('Напишите ваш вопрос.',form.elements.question);
  if(!form.elements.agree.checked)return error('Подтвердите согласие на обработку персональных данных.',form.elements.agree);
  if(live){
    const token=window.smartCaptcha?.getResponse(widget);
    if(!token)return error('Пройдите проверку SmartCaptcha.');
    submit.disabled=true;
    try{
      const data=new FormData(form);data.set('smart-token',token);
      const response=await fetch(config[mode],{method:'POST',body:data});
      if(!response.ok)throw Error();
    }catch{
      window.smartCaptcha?.reset(widget);
      return error('Не удалось отправить данные. Попробуйте ещё раз.');
    }finally{submit.disabled=false}
  }
  form.hidden=true;$('#modal-title').classList.add('success');
  $('#modal-title').textContent=!live?'Форма проверена':mode==='subscribe'?'Проверьте почту':'Спасибо за вопрос';
  $('#intro').textContent=!live?'Деморежим. Данные не отправлены.':mode==='subscribe'?'Мы отправили письмо со ссылкой для подтверждения подписки.':'Мы ответим на указанную электронную почту.';
  if(mode==='subscribe')$('#email').value='';
  form.reset();
};

// Entrance, scroll depth, label rolls and damped springs adapted from nevacosm/site.js.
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


for(const button of $$('.btn')){
  const text=[...button.childNodes].find(n=>n.nodeType===3&&n.data.trim());
  if(!text)continue;
  const label=document.createElement('span');
  label.className='roll-window';
  const track=document.createElement('span');
  track.className='roll-track';
  const first=document.createElement('span');
  first.textContent=text.textContent;
  const second=first.cloneNode(true);
  second.setAttribute('aria-hidden','true');
  track.append(first,second);
  label.append(track);
  text.replaceWith(label);
}
$$('.magnet').forEach(enableMagnet);
const cards=$$('.products>a,.reviews>a,.plants>article,.awards>a');
const photos=$$('.photo');
cards.forEach(card=>card.classList.add('motion-card'));
let pending=0;
function scheduleMotion(){
  if(!pending&&!reduced.matches)pending=requestAnimationFrame(updateMotion);
}
function updateMotion(){
  pending=0;
  const viewport=innerHeight,zoom=Number(page.style.zoom)||1;
  const writes=[];
  for(const [index,el] of [...cards,...photos].entries()){
    const b=el.getBoundingClientRect();
    const card=index<cards.length;
    const top=b.top-(parseFloat(el.style.getPropertyValue('--card-y'))||0)*zoom;
    if(top>viewport+100||top+b.height< -100)continue;
    const progress=Math.min(1,Math.max(0,(viewport-top)/(viewport+b.height)));
    const value=card?((.5-progress)*80*(index%2 ? .45 : 1)).toFixed(2)+'px':(progress*14-7).toFixed(2)+'%';
    writes.push([el,card?'--card-y':'--photo-y',value]);
  }
  for(const [el,key,v] of writes)el.style.setProperty(key,v);
}
addEventListener('resize',scheduleMotion);
addEventListener('scroll',scheduleMotion,{passive:true});
reduced.addEventListener('change',scheduleMotion);
document.fonts.ready.then(()=>{
  scheduleMotion();
  if(reduced.matches)return;
  enter(header,-28,200);
  enter(hero,60,500,.97);
  const reveals=new Map();
  for(const node of $$('main h1,main h2,.tag,.brands a,.timeline li,#facts li,.accordion details,#benefits li,#journal .track>a,.stack>a')){
    const stagger=node.matches('.brands a,.timeline li,#facts li,details,#benefits li');
    reveals.set(node,[stagger?30:20,stagger?70*[...node.parentElement.children].indexOf(node):0]);
  }
  cards.forEach(card=>{
    reveals.set(card,[40,0]);
    if(card.matches('.products>a'))[...card.lastElementChild.children].forEach((el,i)=>reveals.set(el,[20,110+i*90]));
  });
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      const node=entry.target;
      observer.unobserve(node);
      if(node.matches('h1,h2'))animateWords(node);
      else enter(node,...reveals.get(node));
    }
  },{threshold:.12});
  reveals.forEach((v,node)=>observer.observe(node));
});
