(() => {
  const canvas=document.querySelector('#flow'), button=document.querySelector('#motion');
  const hero=document.querySelector('#home');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=reduced.matches,visible=false,time=0,stamp=0,frame;
  let x=0,y=0,dx=0,dy=0;
  const draw=moleculeRenderer(canvas);
  canvas.parentElement.classList.add('live');
  function render(now){
    if (!visible || document.hidden)return;
    if (paused || now-stamp>=31){
      if(!paused)time+=Math.min(.05,(now-stamp)/1000);
      stamp=now;
      x+=(dx-x)*(paused?1:.12);y+=(dy-y)*(paused?1:.12);
      draw({time,dx:x,dy:y,scroll:paused||reduced.matches?0:parseFloat(hero.style.getPropertyValue('--p'))||0,
        intro:paused?0:Math.max(0,1-time/1.3)**2,reduced:paused});
    }
    if(!paused)frame=requestAnimationFrame(render);
  }
  function redraw(){cancelAnimationFrame(frame);render(performance.now())}
  function state(){
    document.documentElement.classList.toggle('still',paused);
    window.dispatchEvent(new Event('blueprintstate'));
    button.hidden=false;
    button.textContent=paused?'▷':'Ⅱ';
    button.setAttribute('aria-label',(paused?'Play':'Pause')+' blueprint animation');
    redraw();
  }
  const clamp=n=>Math.max(-.72,Math.min(n,.72));
  canvas.onpointermove=e=>{
    if(paused)return;
    const r=canvas.getBoundingClientRect();
    dx=clamp((e.clientX-r.left)/r.width-.5);dy=clamp((e.clientY-r.top)/r.height-.5);
  };
  canvas.onpointerleave=()=>{dx=dy=0};
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Home'].includes(e.key))return;
    e.preventDefault();
    if(e.key==='Home')dx=dy=0;
    dx=clamp(dx+(e.key==='ArrowLeft'?-.15:e.key==='ArrowRight'?.15:0));
    dy=clamp(dy+(e.key==='ArrowUp'?-.15:e.key==='ArrowDown'?.15:0));
    redraw();
  };
  button.onclick=()=>{paused=!paused;state()};
  reduced.addEventListener('change',()=>{paused=reduced.matches;state()});
  document.addEventListener('visibilitychange',redraw);
  new ResizeObserver(([e])=>{
    const ratio=Math.min(2,devicePixelRatio);
    canvas.width=Math.round(e.contentRect.width*ratio);
    canvas.height=Math.round(e.contentRect.height*ratio);
    redraw();
  }).observe(canvas);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;redraw()}).observe(canvas);
  state();
})();
