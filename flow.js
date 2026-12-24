(() => {
  const canvas=document.querySelector('#flow'), button=document.querySelector('#motion');
  if (!canvas.transferControlToOffscreen || !window.Worker) return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const worker=new Worker('stream.js');
  const surface=canvas.transferControlToOffscreen();
  let paused=reduced.matches, visible=true, dx=0,dy=0, last=0;
  let ready=false, busy=false, frame, size=0, dirty=true;
  function draw(now) {
    cancelAnimationFrame(frame);
    if(!visible || document.hidden || !ready || busy || (paused&&!dirty)) return;
    if(now-last<31 && !dirty) {frame=requestAnimationFrame(draw);return;}
    const dt=paused?0:Math.min(.065,(now-last)/1000);
    last=now;busy=true;dirty=false;
    worker.postMessage({size,scroll:Math.min(1,scrollY/innerHeight),dx,dy,dt,reduced:reduced.matches});
  }
  function requestDraw(){
    dirty=true;
    draw(performance.now());
  }
  worker.onmessage=({data})=>{
    if(data==='fallback'){
      canvas.parentElement.classList.remove('live');
      button.hidden=true;ready=false;return;
    }
    if(data==='ready'){
      ready=true;button.hidden=false;requestDraw();return;
    }
    canvas.parentElement.classList.add('live');
    busy=false;
    if(!paused||dirty)frame=requestAnimationFrame(draw);
  };
  const label=()=>{
    button.textContent=paused?'▷':'Ⅱ';
    button.setAttribute('aria-label',(paused?'Play':'Pause')+' flow animation');
  };
  canvas.onpointermove=e=>{
    const r=canvas.getBoundingClientRect();
    dx=(e.clientX-r.left)/r.width-.5;dy=(e.clientY-r.top)/r.height-.5;
  };
  canvas.onpointerleave=()=>{dx=dy=0;};
  button.onclick=()=>{paused=!paused;label();if(!paused)requestDraw();};
  reduced.addEventListener('change',()=>{paused=reduced.matches;label();requestDraw();});
  document.addEventListener('visibilitychange',requestDraw);
  new ResizeObserver(([e])=>{
    size=Math.min(1400,Math.round(e.contentRect.width*Math.min(devicePixelRatio,2)));
    requestDraw();
  }).observe(canvas);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)requestDraw();}).observe(canvas);
  label();
  worker.postMessage({canvas:surface},[surface]);
})();
