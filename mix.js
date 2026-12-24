(() => {
  const get = id => document.getElementById(id);
  const canvas = get('mix'), ctx = canvas.getContext('2d');
  const W=246, H=162, size=W*H;
  const layer=document.createElement('canvas');
  layer.width=W;layer.height=H;
  const buffer=layer.getContext('2d'), pixels=buffer.createImageData(W,H);
  const stir=get('stir'), diffusion=get('diffuse'), pause=get('pause');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const a=new Float32Array(size), b=new Float32Array(size);
  const vx=new Float32Array(size), vy=new Float32Array(size), traces=[];
  let x=W/2,y=H/2,t=0, visible=false, stopped=reduced.matches, last=0, id, ready=false;

  function inject(){
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const d=(i-x)**2+(j-y)**2;
      if(d<130) a[i+j*W]=Math.max(a[i+j*W],Math.min(1,(130-d)/30));
    }
    paint();
  }

  // A pair of offset vortices. Window the stream function at the walls.
  const windowX=Float32Array.from({length:W},(_,i)=>Math.sin(i*Math.PI/(W-1)));
  const windowY=Float32Array.from({length:H},(_,i)=>Math.sin(i*Math.PI/(H-1)));
  const stream=new Float32Array(size);
  function velocity(){
    const speed=stir.value/33;
    const left=W*(.31+.09*Math.sin(t)), right=W*(.69+.06*Math.cos(t));
    const upper=H*(.4+.16*Math.cos(t*1.3)), lower=H*(.6+.14*Math.sin(t*.9));
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const d1=(i-left)**2+(j-upper)**2, d2=(i-right)**2+(j-lower)**2;
      stream[j*W+i]=speed*windowX[i]*windowY[j]*(70/(1+d1/1150)-83/(1+d2/1700));
    }
    for(let n=W+1;n<size-W-1;n++){
      if(n%W===0 || n%W===W-1) continue;
      vx[n]=(stream[n+W]-stream[n-W])*.5;
      vy[n]=(stream[n-1]-stream[n+1])*.5;
    }
  }
  function step(){
    t+=stir.value*.00042;
    velocity();
    const k=diffusion.value*.00245;
    // Semi-Lagrangian advection followed by a five-point diffusion stencil.
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const q=j*W+i;
      const px=Math.max(0,Math.min(W-1.001,i-vx[q])),py=Math.max(0,Math.min(H-1.001,j-vy[q]));
      const l=Math.floor(px),m=Math.floor(py),rx=px-l,ry=py-m,n=m*W+l;
      b[q]=(a[n]*(1-rx)+a[n+1]*rx)*(1-ry)+(a[n+W]*(1-rx)+a[n+W+1]*rx)*ry;
    }
    for(let i=0;i<size;i++){
      const v=b[i];
      a[i]=v+k*((i%W?b[i-1]:v)+(i%W===W-1?v:b[i+1])+(i>=W?b[i-W]:v)+(i<size-W?b[i+W]:v)-4*v);
    }
    for(const p of traces){
      const n=Math.floor(p.y)*W+Math.floor(p.x);
      p.x=Math.min(W-1,Math.max(1,p.x+vx[n]));
      p.y=Math.min(H-1,Math.max(1,p.y+vy[n]));
    }
  }
  function paint(){
    const data=pixels.data;
    for(let i=0;i<size;i++){
      const q=Math.sqrt(a[i]),g=Math.min(1,q*3),f=Math.max(0,(q-.24)/.76);
      data[4*i]=9+137*f*f;
      data[4*i+1]=25+57*g+173*f;
      data[4*i+2]=59+191*g-34*f;
      data[4*i+3]=255;
    }
    buffer.putImageData(pixels,0,0);
    ctx.drawImage(layer,0,0,canvas.width,canvas.height);
    ctx.save();
    ctx.scale(canvas.width/W,canvas.height/H);
    ctx.strokeStyle='rgba(224,252,255,.63)';ctx.lineWidth=.48;
    ctx.lineCap='round';ctx.beginPath();
    for(const p of traces){
      const n=Math.floor(p.y)*W+Math.floor(p.x);
      ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+.2+vx[n]*2.35,p.y+vy[n]*2.35);
    }
    ctx.stroke();
    ctx.strokeStyle='white';ctx.lineWidth=.7;
    ctx.beginPath();ctx.arc(x,y,5,0,2*Math.PI);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x-2,y);ctx.lineTo(x+2,y);ctx.moveTo(x,y-2);ctx.lineTo(x,y+2);ctx.stroke();
    ctx.restore();
  }
  function frame(now){
    if(visible && !stopped && !document.hidden && now-last>32){
      step();paint();last=now;
    }
    if(visible&&!stopped) id=requestAnimationFrame(frame);
  }
  function toggle(){
    cancelAnimationFrame(id);
    pause.textContent=stopped?'Play':'Pause';
    if(visible&&!stopped) id=requestAnimationFrame(frame);
  }
  function labels(){
    get('speed').value=stir.value+'%';get('rate').value=diffusion.value+'%';
  }
  function reset(){
    x=W/2;y=H/2;t=0;
    stir.value=45;diffusion.value=25;labels();
    traces.length=0;
    for(let n=1;n<=850;n++)traces.push({x:1+n*137.035%(W-2),y:1+n*n*.719%(H-2)});
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const d=j-H*.47-14*Math.sin(i/27);
      a[j*W+i]=i>23&&i<W-25?Math.max(0,Math.min(1,7-Math.abs(d))):0;
    }
    for(let i=0;i<38;i++)step();
    paint();ready=true;
  }
  stir.oninput=diffusion.oninput=labels;
  get('reset').onclick=reset;get('dye').onclick=inject;
  pause.onclick=()=>{stopped=!stopped;toggle();};
  reduced.onchange=()=>{stopped=reduced.matches;toggle();};
  canvas.onclick=e=>{
    const r=canvas.getBoundingClientRect();
    x=(e.clientX-r.left)*W/r.width;y=(e.clientY-r.top)*H/r.height;inject();
  };
  canvas.onkeydown=e=>{
    if(['Enter',' '].includes(e.key)){e.preventDefault();inject();return;}
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();
    x=Math.max(5,Math.min(W-5,x+(e.key==='ArrowRight'?6:e.key==='ArrowLeft'?-6:0)));
    y=Math.max(5,Math.min(H-5,y+(e.key==='ArrowDown'?6:e.key==='ArrowUp'?-6:0)));
    paint();
  };
  new IntersectionObserver(([entry])=>{
    if(entry.isIntersecting&&!ready)reset();
  },{rootMargin:'350px'}).observe(canvas);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible&&!ready)reset();
    toggle();
  }).observe(canvas);
  toggle();
})();
