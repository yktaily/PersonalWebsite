(() => {
  const canvas=document.querySelector('#flow'), button=document.querySelector('#motion');
  if (!canvas?.closest('.sculpture'))return;
  const hero=document.querySelector('#home');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=reduced.matches,visible=false,time=0,stamp=0,frame;
  let x=0,y=0,dx=0,dy=0;
  // Keep the ester drawing visible until a frame has actually been painted.
  let draw;
  function fallback(error){
    draw=null;
    canvas.parentElement.classList.remove('live');
    canvas.tabIndex=-1;
    console.warn('Using the static ester drawing',error);
  }
  try {
    if(typeof moleculeRenderer==='function' && canvas.getContext('2d'))draw=moleculeRenderer(canvas);
    else fallback('Renderer unavailable');
  } catch(error){ fallback(error); }
  function render(now){
    if (!visible || document.hidden || !draw || !canvas.width || !canvas.height)return;
    if (paused || now-stamp>=31){
      if(!paused)time+=Math.min(.05,(now-stamp)/1000);
      stamp=now;
      x+=(dx-x)*(paused?1:.12);y+=(dy-y)*(paused?1:.12);
      try {
        draw({time,dx:x,dy:y,scroll:paused||reduced.matches?0:parseFloat(hero.style.getPropertyValue('--p'))||0,
          intro:paused?0:Math.max(0,1-time/1.3)**2,reduced:paused});
        canvas.parentElement.classList.add('live');
      } catch(error){ fallback(error);return; }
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
  // Pausing stops the clock. An explicit drag still changes the viewing
  // angle, and releasing the pointer leaves that exact orientation in place.
  let grip;
  canvas.onpointerdown=e=>{
    if(!paused || !e.isPrimary || e.button!==0)return;
    grip={id:e.pointerId,x:e.clientX,y:e.clientY,dx,dy};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
    if(grip?.id===e.pointerId)grip=null;
  };
  canvas.onpointermove=e=>{
    if(paused){
      if(grip?.id!==e.pointerId)return;
      dx=clamp(grip.dx+(e.clientX-grip.x)/canvas.clientWidth);
      dy=clamp(grip.dy+(e.clientY-grip.y)/canvas.clientHeight);
      redraw();
      return;
    }
    const r=canvas.getBoundingClientRect();
    dx=clamp((e.clientX-r.left)/r.width-.5);dy=clamp((e.clientY-r.top)/r.height-.5);
  };
  canvas.onpointerleave=()=>{if(!paused)dx=dy=0};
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
  function sync(){
    const {top,bottom}=canvas.getBoundingClientRect();
    visible=bottom>0 && top<innerHeight;
    redraw();
  }
  function resize(){
    const ratio=Math.min(2,devicePixelRatio);
    const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
    if(canvas.width!==w || canvas.height!==h){
      canvas.width=w;canvas.height=h;stamp=-Infinity;
    }
    sync();
  }
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',resize);
  window.addEventListener('resize',resize);
  if(window.ResizeObserver)new ResizeObserver(resize).observe(canvas);
  if(window.IntersectionObserver)new IntersectionObserver(sync).observe(canvas);
  else window.addEventListener('scroll',sync,{passive:true});
  resize();
  state();
})();
