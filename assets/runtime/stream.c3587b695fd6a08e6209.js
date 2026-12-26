// A ball-and-stick projection of ethyl acetate. Model coordinates are for
// illustration; they are not measured bond lengths or a calculated conformation.
function moleculeRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const atoms = [
    [-2.22,.38,0,'C'],[-1,-.30,0,'C'],[-1,-1.61,0,'O'],[.22,.38,0,'O'],
    [1.39,-.28,0,'C'],[2.57,.55,0,'C']
  ];
  // Use tetrahedral directions on both methyls. For the methylene the two
  // hydrogen directions straddle the plane of the C–O and C–C bonds.
  function methyl(center,neighbor){
    const [x,y]=atoms[center], [a,b]=atoms[neighbor];
    const d=Math.hypot(a-x,b-y), u=(a-x)/d, v=(b-y)/d;
    for(let k=0;k<3;k++){
      const phi=k*2*Math.PI/3, t=(center===0?1:-1)*Math.sqrt(8)/3;
      atoms.push([x+1.08*(-u/3-v*t*Math.cos(phi)),
        y+1.08*(-v/3+u*t*Math.cos(phi)),1.08*t*Math.sin(phi),'H']);
    }
  }
  methyl(0,1);
  for(const sign of [1,-1]) atoms.push([1.43,-.90,sign*.88,'H']);
  methyl(5,4);
  const bonds=[[0,1],[1,2],[1,3],[3,4],[4,5],[0,6],[0,7],[0,8],[4,9],[4,10],[5,11],[5,12],[5,13]];
  const colours={
    C:['#bbebff','#609ecc','#205483','#071a3d','#66afcb'],
    H:['#fff','#fff','#d5e1ec','#63819f','#bbdfef'],
    O:['#fff5cb','#ffd584','#ec8b36','#8f3424','#ffbc68']
  };
  function sphere({x,y,r,kind}){
    const shade=ctx.createRadialGradient(x-r*.37,y-r*.54,0,x,y,r);
    colours[kind].forEach((c,i)=>shade.addColorStop([0,.16,.53,.9,1][i],c));
    ctx.fillStyle=shade;
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#ffffffc2';
    ctx.beginPath();ctx.ellipse(x-r*.35,y-r*.59,.23*r,.08*r,-.48,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#ffffff85';ctx.lineWidth=r*.025;
    ctx.beginPath();ctx.arc(x,y,r*.94,.3,1.4);ctx.stroke();
  }
  function rod(a,b,w,offset,join){
    const length=Math.hypot(b.x-a.x,b.y-a.y);
    ctx.save();
    ctx.translate(a.x,a.y);
    ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x));
    const gloss=ctx.createLinearGradient(0,offset-w,0,offset+w);
    ['#346891','#d4eef2','#91c1d3','#285583','#75a7bb'].forEach((c,i)=>gloss.addColorStop(i/4,c));
    ctx.fillStyle=gloss;
    for(const x of [0,length*(1-join/2)])ctx.fillRect(x,offset-w,length*join/2,w*2);
    ctx.restore();
  }
  return ({time,dx,dy,scroll,intro,reduced})=>{
    const w=canvas.width,h=canvas.height;
    ctx.clearRect(0,0,w,h);
    const flatten=Math.min(1,scroll*1.6);
    const yaw=(.42*Math.sin(time*.58)+.16+dx*1.5)*(1-flatten)+flatten*Math.PI*2;
    const pitch=(-.36+.34*Math.sin(time*.63)+dy*1.19)*(1-flatten);
    const roll=(-.18+.13*Math.sin(time*.41))*(1-flatten);
    const scale=Math.min(w/8.95,h/5.63);
    const points=atoms.map(([x,y,z,kind])=>{
      const expand=1+intro*.33*(1-flatten);
      z*=Math.min(1,Math.max(0,(.66-scroll)*6));
      x=(x-.18)*expand; y*=expand;
      const u=x*Math.cos(yaw)+z*Math.sin(yaw),v=z*Math.cos(yaw)-x*Math.sin(yaw);
      const Y=y*Math.cos(pitch)-v*Math.sin(pitch),Z=y*Math.sin(pitch)+v*Math.cos(pitch);
      const perspective=scale*17/(17-Z);

      return {x:w/2+perspective*(u*Math.cos(roll)-Y*Math.sin(roll)),
        y:h/2+perspective*(Y*Math.cos(roll)+u*Math.sin(roll)),
        z:Z,r:perspective*(kind==='H'?.31:kind==='O'?.48:.51)*(1-.52*flatten),kind};
    });
    // Sort the complete assembly in depth. The endpoints are masked by their atoms.
    const hydrogen=Math.max(0,Math.min(1,(.66-scroll)*6));
    const queue=points.map(p=>({z:p.z,paint:()=>{
      ctx.globalAlpha=p.kind==='H'?hydrogen:1;
      sphere(p);
    }}));
    bonds.forEach(([i,j],k)=>{
      const a=points[i],b=points[j];
      const join=Math.max(0,1-intro*(1-flatten)*(1+k*.055));
      const thickness=scale*(k===1?.047:.082)*(1-.55*flatten);
      queue.push({z:Math.min(a.z,b.z)-.001,paint:()=>{
        ctx.globalAlpha=k>=5?hydrogen:1;
        if(k===1)for(const sign of [-1,1])rod(a,b,thickness,sign*scale*.09,join);
        else rod(a,b,thickness,0,join);
      }});
    });
    queue.sort((a,b)=>a.z-b.z).forEach(item=>item.paint());
    ctx.globalAlpha=1;
  };
}
