(() => {
  const get = id => document.getElementById(id);
  const canvas = get('mix'), ctx = canvas?.getContext('2d');
  if(!ctx)return;
  const thumb=get('mix-preview');
  const W=246, H=162, size=W*H;
  const layer=document.createElement('canvas');
  layer.width=W;layer.height=H;
  const buffer=layer.getContext('2d'), pixels=buffer.createImageData(W,H);
  const stir=get('stir'), diffusion=get('diffuse'), pause=get('pause');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const a=new Float64Array(size), b=new Float64Array(size);
  const vx=new Float32Array(size), vy=new Float32Array(size), traces=[];
  const explorer=get('playground');
  const preview=thumb?.getContext('2d');
  let thumbVisible=false;
  let x=W*.65,y=H*.38,t=0, visible=false, stopped=reduced.matches, last=0, id, ready=false;

  function inject(){
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const d=(i-x)**2+(j-y)**2;
      if(d<130) a[i+j*W]=Math.max(a[i+j*W],Math.min(1,(130-d)/30));
    }
    paint();
  }

  // Equal unit-area cells with unit depth. The prescribed stream function is
  // sampled on corners. It vanishes around the entire boundary, so no material
  // crosses a wall. Shared face velocities telescope to zero cell divergence.
  const stride=W+1, stream=new Float64Array(stride*(H+1));
  const east=new Float64Array(size), south=new Float64Array(size);
  const windowX=Float64Array.from({length:W+1},(_,i)=>Math.sin(i*Math.PI/W));
  const windowY=Float64Array.from({length:H+1},(_,i)=>Math.sin(i*Math.PI/H));
  function velocity(){
    const speed=stir.value/33;
    const left=W*(.31+.09*Math.sin(t)), right=W*(.69+.06*Math.cos(t));
    const upper=H*(.4+.16*Math.cos(t*1.3)), lower=H*(.6+.14*Math.sin(t*.9));
    for(let j=1;j<H;j++)for(let i=1;i<W;i++){
      const d1=(i-left)**2+(j-upper)**2, d2=(i-right)**2+(j-lower)**2;
      stream[j*stride+i]=speed*windowX[i]*windowY[j]*(70/(1+d1/1150)-83/(1+d2/1700));
    }
    let maxOut=0;
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const p=j*stride+i,q=j*W+i;
      const corner=stream[p+stride+1];
      const u=east[q]=corner-stream[p+1],v=south[q]=stream[p+stride]-corner;
      const west=i?east[q-1]:0,north=j?south[q-W]:0;
      vx[q]=(west+u)*.5;vy[q]=(north+v)*.5;
      maxOut=Math.max(maxOut,Math.max(0,u)+Math.max(0,v)-Math.min(0,west)-Math.min(0,north));
    }
    return Math.ceil(maxOut/.6);
  }
  // Minmod slopes vanish at extrema. With the outgoing Courant sum <= .6,
  // no donor can export more than its contents (the face value is at most
  // 1.5 times its centre value). The same argument applies to 1 - dye.
  function slope(l,r){
    if(l*r<=0)return 0;
    return Math.abs(l)<Math.abs(r)?l:r;
  }
  function advect(src,dst,dt){
    dst.set(src);
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const q=j*W+i;
      if(i<W-1){
        const u=east[q]*dt, donor=u>=0?q:q+1;
        const c=src[donor];
        const dx=i===0||i===W-2?0:slope(c-src[donor-1],src[donor+1]-c);
        const flux=u*(c+.5*((u>=0?1:-1)-u)*dx);
        dst[q]-=flux;dst[q+1]+=flux;
      }
      if(j<H-1){
        const v=south[q]*dt, donor=v>=0?q:q+W;
        const c=src[donor];
        const dy=j===0||j===H-2?0:slope(c-src[donor-W],src[donor+W]-c);
        const flux=v*(c+.5*((v>=0?1:-1)-v)*dy);
        dst[q]-=flux;dst[q+W]+=flux;
      }
    }
  }
  function step(){
    t+=stir.value*.00042;
    const steps=velocity(),k=diffusion.value*.00245;
    let src=a,dst=b;
    for(let n=0;n<steps;n++){
      advect(src,dst,1/steps);
      const swap=src;src=dst;dst=swap;
    }
    // Symmetric exchange with each neighbour. At most 4k=.98 of a
    // cell's contents can leave in this pass. Outside edges have no flux.
    if(k){
      dst.set(src);
      for(let i=0;i<size;i++){
        if(i%W!==W-1){
          const flux=k*(src[i]-src[i+1]);
          dst[i]-=flux;dst[i+1]+=flux;
        }
        if(i<size-W){
          const flux=k*(src[i]-src[i+W]);
          dst[i]-=flux;dst[i+W]+=flux;
        }
      }
      if(dst!==a)a.set(dst);
    }else if(src!==a)a.set(src);
    for(const p of traces){
      const n=Math.floor(p.y)*W+Math.floor(p.x);
      p.x=Math.min(W-1,Math.max(1,p.x+vx[n]));
      p.y=Math.min(H-1,Math.max(1,p.y+vy[n]));
    }
  }
  // Integrate the same velocity field used for dye transport. Short streamlines
  // and moving tracers follow both circulation cells, terminating at the walls.
  function streamline(i,j){
    const sx=i,sy=j;
    ctx.moveTo(i,j);
    for(let k=0;k<70;k++){
      if(i<=1||i>=W-1||j<=1||j>=H-1)break;
      const n=Math.floor(i)+Math.floor(j)*W;
      const v=Math.hypot(vx[n],vy[n]);
      if(v<.015)break;
      i+=1.18*vx[n]/v; j+=1.18*vy[n]/v;
      ctx.lineTo(i,j);
      if(k>12 && (i-sx)**2+(j-sy)**2<2)break;
    }
  }
  function paint(){
    const data=pixels.data;
    for(let i=0;i<size;i++){
      const q=Math.min(1,Math.sqrt(a[i])*1.08);
      data[4*i]=18+228*q;
      data[4*i+1]=56+135*q;
      data[4*i+2]=83+35*q;
      data[4*i+3]=255;
    }
    buffer.putImageData(pixels,0,0);
    ctx.save();
    ctx.scale(canvas.width/W,canvas.height/H);
    ctx.fillStyle='#0b223b';ctx.fillRect(0,0,W,H);
    const outline=()=>{
      ctx.beginPath();
      if(ctx.roundRect)ctx.roundRect(3,4,W-6,H-8,[1,1,10,10]);
      else ctx.rect(3,4,W-6,H-8);
    };
    outline();ctx.clip();
    ctx.drawImage(layer,0,0,W,H);
    ctx.strokeStyle='#d0edec6e';ctx.lineWidth=.34;ctx.lineCap='round';ctx.beginPath();
    for(let i=12;i<W-6;i+=22)for(let j=12;j<H;j+=21)streamline(i,j);
    ctx.stroke();
    ctx.strokeStyle='#f2fbf6c9';ctx.lineWidth=.54;ctx.beginPath();
    for(const p of traces){
      const n=Math.floor(p.y)*W+Math.floor(p.x);
      ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+vx[n]*2.48,p.y+vy[n]*2.48);
    }
    ctx.stroke();
    ctx.strokeStyle='#e5f2ef';ctx.lineWidth=.84;
    outline();ctx.stroke();
    for(let j=20;j<151;j+=10)ctx.fillRect(4,j,j%50?3:7,.45);
    ctx.fillStyle='#bdcfd5';ctx.fillRect(W/2-1.15,0,2.3,H/2);
    ctx.fillRect(W/2-3,H/2-6,6,10);
    const blade=10+9*Math.cos(t*9);
    ctx.fillRect(W/2-blade,H/2-3,blade*2,3);
    ctx.strokeStyle='white';ctx.lineWidth=.7;
    ctx.beginPath();ctx.arc(x,y,5,0,2*Math.PI);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x-2,y);ctx.lineTo(x+2,y);ctx.moveTo(x,y-2);ctx.lineTo(x,y+2);ctx.stroke();
    ctx.restore();
    if(preview && thumbVisible){
      preview.drawImage(canvas,0,0,thumb.width,thumb.height);
      thumb.hidden=false;
    }
  }
  // The preview and tank share a single field and one animation loop.
  // Never run two solvers or leave the preview waiting for the lower tank.
  function running(){
    return !document.hidden && !stopped && (visible ||
      (thumbVisible && !document.documentElement.classList.contains('still')));
  }
  function frame(now){
    if(!running())return;
    if(now-last>32){step();paint();last=now;}
    id=requestAnimationFrame(frame);
  }
  function toggle(){
    cancelAnimationFrame(id);
    pause.textContent=stopped?'Play':'Pause';
    if(running())id=requestAnimationFrame(frame);
  }
  function labels(){
    get('speed').value=stir.value+'%';get('rate').value=diffusion.value+'%';
  }
  function reset(){
    x=W*.65;y=H*.38;t=0;
    stir.value=45;diffusion.value=25;labels();
    traces.length=0;
    for(let n=1;n<=510;n++)traces.push({x:1+n*137.035%(W-2),y:1+n*n*.719%(H-2)});
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const d=j-H*.47-14*Math.sin(i/27);
      a[j*W+i]=i>23&&i<W-25?Math.max(0,Math.min(1,7-Math.abs(d))):0;
    }
    for(let i=0;i<28;i++)step();
    paint();ready=true;
  }
  stir.oninput=()=>{labels();velocity();paint()};
  diffusion.oninput=labels;
  get('reset').onclick=reset;get('dye').onclick=inject;
  pause.onclick=()=>{stopped=!stopped;toggle();};
  reduced.onchange=()=>{stopped=reduced.matches;toggle();};
  canvas.onclick=e=>{
    const r=canvas.getBoundingClientRect();
    x=Math.max(9,Math.min(W-9,(e.clientX-r.left)*W/r.width));
    y=Math.max(10,Math.min(H-10,(e.clientY-r.top)*H/r.height));inject();
  };
  canvas.onkeydown=e=>{
    if(['Enter',' '].includes(e.key)){e.preventDefault();inject();return;}
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();
    x=Math.max(9,Math.min(W-9,x+(e.key==='ArrowRight'?6:e.key==='ArrowLeft'?-6:0)));
    y=Math.max(10,Math.min(H-10,y+(e.key==='ArrowDown'?6:e.key==='ArrowUp'?-6:0)));
    paint();
  };
  function sync(){
    const inView=el=>{
      const box=el.getBoundingClientRect();
      return box.bottom>0 && box.top<innerHeight;
    };
    visible=inView(canvas);
    thumbVisible=!!(preview && explorer && inView(explorer) &&
      thumb.parentElement.style.visibility!=='hidden');
    if(visible || thumbVisible){
      if(!ready)reset();
      else paint();
    }
    toggle();
  }
  if(window.IntersectionObserver){
    const observer=new IntersectionObserver(sync);
    observer.observe(canvas);
    if(explorer)observer.observe(explorer);
  }else addEventListener('scroll',sync,{passive:true});
  explorer?.addEventListener('explorerchange',sync);
  document.addEventListener('visibilitychange',sync);
  for(const event of ['pageshow','resize','blueprintstate'])addEventListener(event,sync);
  sync();
})();
