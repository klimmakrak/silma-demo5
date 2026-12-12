const toggle = document.querySelector('.menu-toggle');
const menu = document.querySelector('#mobile-menu');
if (toggle && menu) {
  const notify = () => document.dispatchEvent(new Event('surfacechange'));
  toggle.addEventListener('click', () => {
    menu.showModal();
    toggle.setAttribute('aria-expanded','true');
    notify();
  });
  menu.querySelector('[data-menu-close]').addEventListener('click',()=>menu.close());
  menu.addEventListener('click', event=>{
    if (event.target.closest('a') && !event.ctrlKey && !event.metaKey && !event.shiftKey) menu.close();
  });
  menu.addEventListener('close',()=>{
    toggle.setAttribute('aria-expanded','false');
    notify();
  });
  window.addEventListener('pageshow',event=>{
    if(event.persisted && menu.open) menu.close();
  });
}

document.querySelectorAll('.logo-row').forEach(row=>{
  const rail=row.querySelector('.logo-rail');
  const controls=row.querySelector('.rail-controls');
  const [previous,next]=controls.querySelectorAll('button');
  function update(){
    const end=rail.scrollWidth-rail.clientWidth;
    controls.hidden=end<=1;
    previous.disabled=rail.scrollLeft<=1;
    next.disabled=rail.scrollLeft>=end-1;
  }
  controls.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button || button.disabled) return;
    const itemWidth=rail.firstElementChild.getBoundingClientRect().width;
    const visible=Math.max(1,Math.floor(rail.clientWidth/itemWidth));
    rail.scrollBy({left:Number(button.dataset.shift)*visible*itemWidth,
      behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
  });
  rail.addEventListener('scroll',update,{passive:true});
  new ResizeObserver(update).observe(rail);
  update();
});
const form = document.querySelector('#request-form');
if (form) form.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const subject = `Запрос: ${data.get('direction')}`;
  const body = `Имя: ${data.get('name')}\nЭлектронная почта: ${data.get('email')}\nНаправление: ${data.get('direction')}\n\nЗадача:\n${data.get('message')}`;
  window.location.href = `mailto:info@silmatech.ru?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});
