(()=>{const root=document.querySelector('[data-slider]');if(!root)return;
const slides=[...root.querySelectorAll('.slide')],dots=[...root.querySelectorAll('[data-dot]')],pause=root.querySelector('[data-pause]');if(slides.length<2)return;
let current=0,timer=null,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,hover=false,focused=false;
const interval=Math.min(15000,Math.max(2000,Number(root.dataset.interval)||4200));
function show(i){current=(i+slides.length)%slides.length;slides.forEach((s,j)=>{const on=j===current;s.classList.toggle('is-active',on);s.inert=!on;s.setAttribute('aria-hidden',String(!on));dots[j]?.classList.toggle('active',on);dots[j]?.setAttribute('aria-pressed',String(on));});}
function schedule(){clearInterval(timer);if(!paused&&!hover&&!focused&&!document.hidden)timer=setInterval(()=>show(current+1),interval);if(pause){pause.textContent=paused?'▶':'Ⅱ';pause.setAttribute('aria-label',paused?'Putar slider':'Jeda slider');pause.setAttribute('aria-pressed',String(paused));}}
dots.forEach((dot,i)=>dot.addEventListener('click',()=>{show(i);schedule();}));pause?.addEventListener('click',()=>{paused=!paused;schedule();});
root.addEventListener('mouseenter',()=>{hover=true;schedule();});root.addEventListener('mouseleave',()=>{hover=false;schedule();});
root.addEventListener('focusin',()=>{focused=true;schedule();});root.addEventListener('focusout',e=>{if(!root.contains(e.relatedTarget)){focused=false;schedule();}});
let touchX=null;root.addEventListener('touchstart',e=>{touchX=e.changedTouches[0].clientX;},{passive:true});root.addEventListener('touchend',e=>{if(touchX===null)return;const d=e.changedTouches[0].clientX-touchX;touchX=null;if(Math.abs(d)>45){show(current+(d<0?1:-1));schedule();}},{passive:true});
document.addEventListener('visibilitychange',schedule);show(0);schedule();})();
