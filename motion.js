const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (n, lo=0, hi=1) => Math.min(hi,Math.max(lo,n));
const ramp = (n,start,end) => clamp((n-start)/(end-start));
const ease = t => t*t*(3-2*t);
const hero = document.querySelector('.signal-hero');
const menu = document.querySelector('#mobile-menu');
const folio = document.querySelector('.folio');
const suspended = () => menu?.open || !!folio?.open;

function bindSwipe(surface, move) {
  let start=null;
  surface.addEventListener('touchstart', event => {
    start=event.touches.length===1 && !event.target.closest('a,button')
      ? [event.touches[0].clientX,event.touches[0].clientY] : null;
  },{passive:true});
  surface.addEventListener('touchcancel',()=>{start=null},{passive:true});
  surface.addEventListener('touchend',event=>{
    if (!start) return;
    const dx=event.changedTouches[0].clientX-start[0];
    const dy=event.changedTouches[0].clientY-start[1];
    start=null;
    if (Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.45) move(dx<0?1:-1);
  },{passive:true});
}

if (folio && typeof folio.showModal==='function') {
  const pages=[...folio.querySelectorAll('[data-dossier-page]')];
  const counter=folio.querySelector('.folio-pager>span');
  let current=0,opener;
  function show(number){
    current=(number+pages.length)%pages.length;
    pages.forEach((p,i)=>p.hidden=i!==current);
    counter.textContent=String(current+1).padStart(2,'0')+' / '+String(pages.length).padStart(2,'0');
  }
  document.querySelectorAll('[data-dossier]').forEach(link=>link.addEventListener('click',event=>{
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); opener=link; show(Number(link.dataset.dossier)); folio.showModal();
    document.body.classList.add('folio-open'); document.dispatchEvent(new Event('surfacechange'));
  }));
  folio.querySelector('[data-close]').addEventListener('click',()=>folio.close());
  folio.addEventListener('click',event=>{
    if (event.target!==folio) return;
    const rect=folio.getBoundingClientRect();
    if (event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom) folio.close();
  });
  folio.addEventListener('close',()=>{
    document.body.classList.remove('folio-open');opener?.focus({preventScroll:true});
    document.dispatchEvent(new Event('surfacechange'));
  });
  folio.querySelectorAll('[data-folio-step]').forEach(b=>b.addEventListener('click',()=>show(current+Number(b.dataset.folioStep))));
  folio.addEventListener('keydown',event=>{
    if (['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();show(current+(event.key==='ArrowLeft'?-1:1))}
  });
  bindSwipe(folio,d=>show(current+d));
}

const directionConsole = document.querySelector('.direction-console');
if (directionConsole) {
  const list = directionConsole.querySelector('.direction-list');
  const tabs = [...list.querySelectorAll('.direction-trigger')];
  const pages = tabs.map(tab=>document.getElementById(tab.getAttribute('aria-controls')));
  let activeIndex = -1;

  function selectDirection(index) {
    activeIndex = index;
    tabs.forEach((tab,i)=>{
      const selected = i === index;
      tab.setAttribute('aria-selected',String(selected));
      tab.tabIndex = selected || (index === -1 && i === 0) ? 0 : -1;
      pages[i].inert = !selected;
      pages[i].hidden = !selected;
    });
  }

  function activateDirection(index) {
    selectDirection(index);
    const hash = '#' + pages[index].id;
    if (location.hash !== hash) history.replaceState(history.state, '', hash);
  }

  tabs.forEach((tab,i)=>{
    pages[i].setAttribute('role','tabpanel');
    pages[i].setAttribute('aria-labelledby',tab.id);
    tab.addEventListener('click',()=>{
      activateDirection(i);
      pages[i].scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'nearest'});
    });
  });
  list.addEventListener('keydown',event=>{
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const next = (activeIndex + 1) % tabs.length;
    const previous = activeIndex <= 0 ? tabs.length - 1 : activeIndex - 1;
    const targets = {
      ArrowDown: next,
      ArrowRight: next,
      ArrowUp: previous,
      ArrowLeft: previous,
      Home: 0,
      End: tabs.length - 1,
    };
    const index = targets[event.key];
    if (!Number.isInteger(index)) return;
    event.preventDefault();
    activateDirection(index);
    tabs[index].focus();
  });

  function selectFromHash() {
    const index = pages.findIndex(page=>'#'+page.id === location.hash);
    const focusWasInPanel = pages[activeIndex]?.contains(document.activeElement);
    selectDirection(index);
    if (focusWasInPanel) tabs[Math.max(0,index)].focus({preventScroll:true});
  }
  selectFromHash();
  window.addEventListener('hashchange',selectFromHash);
  directionConsole.classList.add('is-ready');
  list.hidden = false;
  const reveal = new IntersectionObserver(entries=>{
    if (entries.some(entry=>entry.isIntersecting)) {
      list.classList.add('is-visible');
      reveal.disconnect();
    }
  },{threshold:.1});
  reveal.observe(list);
}

if (hero) {
  // Show a counter on a cold load only while the two opening assets resolve.
  const count=hero.querySelector('.intro-count');
  hero.classList.add('intro-loading');
  const artwork=new Image();
  artwork.src='/silma-demo5/assets/scenes/field.webp';
  const revealTimer=setTimeout(()=>{
    if(!reduced.matches && scrollY<10) count.hidden=false;
  },140);
  let complete=0;
  const advance=()=>{count.querySelector('[data-percent]').textContent=String(++complete*50)};
  const ready=Promise.allSettled([artwork.decode(),document.fonts.load('600 24px InterSilma')].map(task=>task.finally(advance)));
  function reveal(){
    clearTimeout(revealTimer);count.hidden=true;hero.classList.remove('intro-loading');
  }
  const limit=setTimeout(reveal,1800);
  ready.then(()=>{clearTimeout(limit);reveal()});
  import('./field.js').then(module=>module.animateField(hero,reduced,suspended)).catch(()=>{});
}

const reel=document.querySelector('.case-reel');
const stage=reel?.querySelector('.case-stage');
const scenes=[...(reel?.querySelectorAll('.case-scene') || [])].map(el=>({
  el, image:el.querySelector('.case-image img'), strip:el.querySelector('.case-strip')
}));
const arrows=reel?.querySelector('.reel-arrows');
const previous=arrows?.querySelector('[data-step="-1"]'), next=arrows?.querySelector('[data-step="1"]');
const studio=document.querySelector('.studio-sheet');
const statement=studio?.querySelector('.studio-statement');
const words=[...(statement?.querySelectorAll('span') || [])];
let lastReadProgress=-1;
const bounds=new Map();
let active=-1, sceneHeight=0, frame=0, measureFrame=0;
function measure(){
  measureFrame=0;
  for (const el of [reel,studio,statement]) if(el) {
    const rect=el.getBoundingClientRect();
    bounds.set(el,{top:rect.top+window.scrollY,height:rect.height});
  }
  sceneHeight=scenes[0]?.el.offsetHeight || 0;
  paint();
}
function requestMeasure(){if(!measureFrame) measureFrame=requestAnimationFrame(measure)}
function moveCase(delta){
  if (!reel?.classList.contains('is-live') || suspended()) return;
  const target=clamp(active+delta,0,scenes.length-1);
  if (target===active) return;
  window.scrollTo({top:bounds.get(reel).top+sceneHeight*target,behavior:'smooth'});
}
if (reel) {
  const readMode=new IntersectionObserver(entries=>{
    if (!reduced.matches) return;
    entries.forEach(entry=>{if(entry.isIntersecting) loadFrames(entry.target)});
  },{rootMargin:'100px 0px'});
  for (const {el} of scenes) {
    el.querySelectorAll('.case-heading i').forEach((letter,index)=>letter.style.setProperty('--i',index));
    readMode.observe(el);
  }
  arrows.addEventListener('click',e=>{const button=e.target.closest('[data-step]'); if(button) moveCase(Number(button.dataset.step))});
  document.addEventListener('keydown',e=>{
    if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || suspended() || active<0) return;
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    if (e.target.closest('input,textarea,select,[contenteditable=true]')) return;
    const start=bounds.get(reel)?.top;
    if(scrollY>=start-2 && scrollY<=start+sceneHeight*(scenes.length-1)+2) {
      e.preventDefault();moveCase(e.key==='ArrowLeft'?-1:1);
    }
  });
  // A horizontal drag scrubs the same timeline as vertical scrolling. With
  // pan-y on the stage, vertical gestures remain native to the browser.
  let drag=null;
  stage.addEventListener('dragstart',e=>e.preventDefault());
  stage.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0 || reduced.matches || e.target.closest('a,button')) return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,origin:scrollY,chapter:active,tracking:false};
  });
  stage.addEventListener('pointermove',e=>{
    if (!drag || drag.id!==e.pointerId) return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if (!drag.tracking){
      if (Math.abs(dy)>12 && Math.abs(dy)>Math.abs(dx)){drag=null;return}
      if (Math.abs(dx)<9 || Math.abs(dx)<Math.abs(dy)*1.35) return;
      drag.tracking=true;stage.setPointerCapture(e.pointerId);stage.classList.add('scrubbing');
    }
    const begin=bounds.get(reel).top;
    const end=begin+sceneHeight*(scenes.length-1);
    window.scrollTo({top:clamp(drag.origin-dx/stage.clientWidth*sceneHeight,begin,end),behavior:'instant'});
  });
  function finishDrag(e){
    if (!drag || drag.id!==e.pointerId) return;
    const gesture=drag;drag=null;stage.classList.remove('scrubbing');
    if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId);
    if (!gesture.tracking || e.type==='pointercancel') return;
    const dx=e.clientX-gesture.x;
    if (Math.abs(dx)<Math.min(68,stage.clientWidth*.13)) return;
    const target=clamp(gesture.chapter+(dx<0?1:-1),0,scenes.length-1);
    window.scrollTo({top:bounds.get(reel).top+sceneHeight*target,behavior:'smooth'});
  }
  stage.addEventListener('pointerup',finishDrag);stage.addEventListener('pointercancel',finishDrag);
  stage.addEventListener('pointerleave',()=>{if (!drag?.tracking) drag=null});
}
function loadFrames(el) {
  el.querySelectorAll('img[data-full]').forEach(img=>{
    img.loading='eager';img.src=img.dataset.full;delete img.dataset.full;
  });
}
function drawReel(y){
  const firstTop=bounds.get(reel).top-y;
  const current=clamp(Math.round(-firstTop/sceneHeight),0,scenes.length-1);
  if(current!==active){
    scenes.forEach(({el},i)=>el.toggleAttribute('data-current',i===current));
    previous.setAttribute('aria-disabled',String(current===0));
    next.setAttribute('aria-disabled',String(current===scenes.length-1));
    active=current;
  }
  scenes.forEach(({el,image,strip},i)=>{
    const top=firstTop+i*sceneHeight;
    if(top>innerHeight+sceneHeight*.15 || top < -sceneHeight) return;
    loadFrames(el);
    image.style.transform='translateY('+(-top*.20).toFixed(2)+'px)';
    strip.style.transform='translate(-50%,calc(-50% + '+(top*.18).toFixed(2)+'px))';
    if(top < innerHeight*.90) el.classList.add('title-visible');
  });
}
function inView(el,y,h){
  const b=bounds.get(el);
  return b && y+h>=b.top && y<=b.top+b.height;
}
function paint(){
  frame=0;
  if(reduced.matches) return;
  const y=window.scrollY,h=window.innerHeight;
  if(hero && y<2*h){
    const sheet=bounds.get(studio);
    const t=clamp(y/sheet.top);
    hero.style.setProperty('--word-y',(-t*sheet.top*.18).toFixed(1)+'px');
    hero.style.setProperty('--word-opacity',(1-ease(ramp(t,.10,.52))).toFixed(3));
    hero.style.setProperty('--art-scale',(1+ease(t)*.15).toFixed(3));
    // Once sticky positioning releases, the hero itself carries the footer upward.
    const pinnedTravel=Math.min(y,sheet.height);
    hero.style.setProperty('--hero-foot-y',-pinnedTravel+'px');
  }
  if(statement){
    const paragraph=bounds.get(statement);
    const start=paragraph.top-h*.88;
    const end=paragraph.top+paragraph.height-h*.52;
    const progress=ramp(y,start,end);
    if(progress!==lastReadProgress){
      lastReadProgress=progress;
      const cursor=progress*(words.length+1);
      words.forEach((word,i)=>{
        const brightness=Math.round(136+109*ease(ramp(cursor,i,i+2)));
        word.style.setProperty('--word-level',brightness);
      });
    }
  }
  if(reel && (inView(reel,y,h)||active===-1)) drawReel(y);

}
function configure(){
  if(reel){
    const animate=!reduced.matches;
    reel.classList.toggle('is-live',animate);arrows.hidden=!animate;active=-1;
    for(const {el,image,strip} of scenes){
      el.removeAttribute('data-current');el.classList.remove('title-visible');
      [image,strip].forEach(item=>item.removeAttribute('style'));
    }
  }
  if(reduced.matches){
    lastReadProgress=-1;
    for(const property of ['--word-opacity','--word-y','--hero-foot-y','--art-scale']) {
      hero?.style.removeProperty(property);
    }
    words.forEach(w=>w.style.removeProperty('--word-level'));

  }
  measure();
}
reduced.addEventListener('change',configure);
window.addEventListener('scroll',()=>{if(!frame) frame=requestAnimationFrame(paint)},{passive:true});
window.addEventListener('resize',requestMeasure);
window.addEventListener('pageshow',requestMeasure);
document.fonts.ready.then(requestMeasure);
new ResizeObserver(requestMeasure).observe(document.body);
configure();
