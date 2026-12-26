// One drawing vocabulary from bond to pipe to plant. The equipment and signal
// paths are illustrative, not employer facilities or operating specifications.
(() => {
  const q=s=>document.querySelector(s);
  if(!q('.hero-draft'))return;
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const path=(d,c='')=>'<path class="'+c+'" d="'+d+'"/>';
  const group=(x,y,g,s=1,c='')=>'<g class="'+c+'" transform="translate('+x+' '+y+') scale('+s+')">'+g+'</g>';
  const text=(x,y,t,c='')=>'<text class="'+c+'" x="'+x+'" y="'+y+'">'+t+'</text>';
  const rect=(x,y,w,h,r=0,c='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" class="'+c+'"/>';
  const circle=(x,y,r,c='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" class="'+c+'"/>';
  const mount=(selector,w,h,body,fit='meet')=>{
    q(selector).innerHTML='<svg aria-hidden="true" focusable="false" class="draft" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="xMidYMid '+fit+'">'+body+'</svg>';
  };
  const hatch='<defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0V7" stroke="#80adc7" stroke-width="2"/></pattern><linearGradient id="steel"><stop stop-color="#426d8b"/><stop offset=".18" stop-color="#c2d7e2"/><stop offset=".33" stop-color="#81a3b6"/><stop offset=".72" stop-color="#375e81"/><stop offset="1" stop-color="#173453"/></linearGradient><marker id="arrow" markerWidth="5" markerHeight="5" refX="5" refY="2.5" orient="auto"><path d="M0 0L5 2.5L0 5Z" fill="#a64d1f" stroke="none"/></marker></defs>';
  const cross=(x,y)=>group(x,y,path('M-9 0H9M0 -9V9','fine'));
  const dial=(x,y,r)=>group(x,y,circle(0,0,r,'fine')+circle(0,0,r*.93,'guide')+
    repeat(60,i=>'<g transform="rotate('+i*6+')">'+path('M0 '+(-r)+'v'+(i%5?5:13),'fine')+'</g>'));
  const line=d=>path(d,'outline')+path(d,'bore')+path(d,'fluid');
  function flange(x,y,rotate=0){
    return group(x,y,'<g transform="rotate('+rotate+')">'+rect(-10,-22,8,44,1,'plate')+rect(2,-22,8,44,1,'plate')+
      path('M-14 -16H14M-14 16H14','bold')+'</g>');
  }
  function valve(x,y){
    return group(x,y,path('M-28 -18L28 18V-18L-28 18Z','plate')+circle(0,0,7,'highlight')+
      path('M0 -7V-54M-19 -52H19M-11 -25H11M-12 -30H12','bold')+
      rect(-22,-58,44,7,3,'plate')+flange(-42,0)+flange(42,0));
  }
  function gauge(x,y,label){
    return group(x,y,path('M0 0V-54M-8 -26H8M-8 -32H8','bold')+
      circle(0,-92,39,'plate')+circle(0,-92,33,'fine')+
      repeat(17,i=>'<g transform="translate(0 -92) rotate('+(i*15-120)+')">'+path('M0 -32v'+(i%4?4:8))+'</g>')+
      group(0,-92,path('M-6 7L16 -20','needle'))+circle(0,-92,3,'highlight')+text(0,-73,label,'small'));
  }
  function vessel(x,y,s,trays=0){
    const h=trays?340:208;
    const wall=rect(-63,0,126,h,53,'shell');
    const ribs=repeat(trays||6,i=>path('M-61 '+(46+i*(h-84)/((trays||6)-1))+'h122','fine'));
    const feet=path('M-44 '+(h-13)+'v44h-7h18M44 '+(h-13)+'v44h-7h18','bold');
    const detail=trays?
      repeat(trays,i=>group(-58,44+i*(h-84)/(trays-1),path(i%2?'M10 0h104v16M6 0v-12':'M0 0h106v16M111 0v-12','bold')))+
      path('M-12 307V33','fluid')+path('M13 33V307','liquid'):
      rect(-18,-53,36,42,5,'shell')+rect(-23,-15,46,8,1,'plate')+path('M0 -7V158M-46 100v67M46 100v67','bold')+
      repeat(2,i=>group(0,102+i*51,path('M-33 -6Q-28 7 0 0T33 6L30 -4Q24 -10 0 0T-33 -6Z','highlight'),1,'rotor'))+
      path('M-49 87q25 -5 48 0t51 0M-70 47V157Q-70 214 0 214T70 157V47','bold');
    return group(x,y,wall+ribs+feet+detail+
      path('M-71 43H71M-71 48H71M-71 '+(h-44)+'H71M-71 '+(h-49)+'H71','bold')+
      rect(-21,h*.58,42,16,2,'plate')+text(0,h*.58+12,trays?'T':'R','small'),s);
  }
  function exchanger(x,y,s,backwards=false){
    return group(x,y,rect(0,0,208,69,30,'shell')+
      repeat(6,i=>path('M23 '+(14+i*8)+'H185','fine'))+
      repeat(5,i=>path('M'+(48+i*28)+' '+(i%2?0:69)+'v'+(i%2?48:-48),'bold'))+
      path(backwards?'M207 35H0':'M0 35H207','fluid')+
      path('M35 69V88H21M174 69V88H188M65 0V-22M144 69V92','bold')+
      group(25,34,flange(0,0),1.7)+group(183,34,flange(0,0),1.7),s);
  }
  function pump(x,y,s){
    return group(x,y,path('M-20 21L-38 40H38L20 21Z','plate')+circle(0,0,32,'plate')+
      group(0,0,repeat(6,i=>'<g transform="rotate('+i*60+')">'+path('M0 -5Q-13 -13 0 -25','bold')+'</g>'),1,'turning')+
      circle(0,0,6,'highlight'),s);
  }

  // Construction marks frame the same carbonyl centre used in the next sketch.
  mount('.hero-draft',1440,900,hatch+
    group(720,461,group(0,0,dial(0,0,210)+circle(0,0,240,'guide')+path('M-345 0H345M0 -236V236','guide'),1,'orbit'))+
    path('M63 450H378L521 382M1377 450H1110L956 511','fine')+
    cross(378,450)+cross(1110,450)+text(186,430,'C₄H₈O₂','formula')+text(1235,431,'ETHYL ACETATE')+
    path('M62 256V613M1378 256V613','fine')+
    repeat(26,i=>path('M62 '+(263+i*14)+'h'+(i%5?6:16)+'M1378 '+(263+i*14)+'h-'+(i%5?6:16),'fine')));
  // The ethyl acetate projection registers at the acyl carbon (237,193).
  // Keep one Lewis structure on screen. Interpolate geometry, never bond
  // order, charge or pair count. Each electron transfer switches as a unit.
  const track=q('.mechanism-track'), panel=q('.why'), caption=q('.reaction figcaption');
  const controls=q('.reaction-steps'), buttons=[...controls.querySelectorAll('button')];
  const descriptions=[
    ['Hydroxide attacks the carbonyl carbon. R and R′ are the variable groups of a generic ester.',
      'A hydroxide lone pair forms a bond to carbon. The carbonyl pi pair moves to oxygen.'],
    ['The tetrahedral intermediate collapses. The carbonyl reforms as the alkoxide leaves.',
      'A lone pair on the former carbonyl oxygen, now negative, goes into the carbon–oxygen bond. The bond to O–R′ breaks toward that oxygen.'],
    ['The carboxylic acid gives its proton to the alkoxide.',
      'A lone pair on the negative oxygen of R′O⁻ goes to the acid hydrogen. The acid O–H bond pair returns to the acid oxygen.'],
    ['Carboxylate and alcohol remain. The two carboxylate oxygens share the negative charge.',
      'One resonance contributor is shown. The oxygen that entered as hydroxide bears the formal minus sign. R′OH retains the original ester alkoxy oxygen.']
  ];
  mount('.sketch',560,400,
    '<defs><linearGradient id="seam" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="400"><stop stop-color="#fff3da"/><stop stop-color="#164679"/></linearGradient>'+
    '<marker id="pair-tip" markerUnits="userSpaceOnUse" markerWidth="19" markerHeight="18" refX="18" refY="9" orient="auto"><path d="M0 0L18 9L0 18L4 9Z" fill="#a64d1f" stroke="none"/></marker></defs>'+
    '<g class="register">'+dial(237,193,174)+cross(22,193)+cross(539,302)+
    path('M22 193H88M373 302H539','guide')+'</g><g class="lewis"></g>');
  const sketch=q('.sketch'), ink=q('.sketch svg'), drawing=ink.querySelector('.lewis');
  const C=[237,193], A=[237,68]; // A carbonyl, B alkoxy, X hydroxide-derived oxygen
  const between=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const offset=([x,y],u,v)=>[x+u,y+v];
  const from=(a,b,d)=>between(a,b,d/Math.hypot(a[0]-b[0],a[1]-b[1]));
  const atom=(at,label)=>text(at[0],at[1]+16,label,'chem');
  const charge=(at,x,y)=>text(at[0]+x,at[1]+y+12,'−','chem minus');
  function pair([x,y],vertical=false){
    const dx=vertical?0:6,dy=vertical?6:0;
    return circle(x-dx,y-dy,3.8,'electron')+circle(x+dx,y+dy,3.8,'electron');
  }
  function bond(a,b,id,kind=''){
    const u=from(a,b,24),v=from(b,a,id==='BR'?29:24);
    const d='M'+u+'L'+v;
    return '<path class="bond '+kind+'" data-bond="'+id+'" d="'+d+'"/>';
  }
  // Cubics start at the midpoint of a dot pair or an actual bond stroke.
  // The tip meets the edge of the receiving glyph, or the C–O bond itself.
  function arrow(tail,u,v,tip){
    const d='M'+tail+'C'+u+' '+v+' '+tip;
    return path(d,'pair-arrow')+'<path d="'+d+'" pathLength="1" class="shift"/>';
  }
  function structure(stage,t,proton){
    const tetra=stage===1, acid=stage===2, products=stage===3;
    const joined=stage<2;
    const R=[94,274];
    const B=joined?between([374,258],[390,208],t):between([390,208],[477,112],t);
    const end=joined?between([503,185],[510,143],t):between([510,143],[530,202],t);
    const X=joined?between([228,338],[261,326],t):between([261,326],[334,272],t);
    // Interpolate the direction about X, not the absolute H position.
    // This keeps the O–H stroke legible as the acid swings into place.
    const axis=between(offset(X,87,-16),B,t);
    const distance=Math.hypot(B[0]-X[0],B[1]-X[1]);
    const H=joined?between([316,338],[348,310],t):from(X,axis,88*(1-t)+distance*proton*t);
    const top=offset(A,0,-32),right=offset(A,34,0);
    const donor=offset(X,0,-33),leaver=offset(B,-34,0);
    let body=atom(C,'C')+atom(A,'O')+atom(R,'R')+atom(B,'O')+atom(end,'R′')+
      bond(C,R,'CR')+bond(B,end,'BR')+pair(top)+pair(offset(A,-34,0),true);
    if(tetra){
      body+=bond(C,A,'CA')+pair(right,true)+charge(A,38,-31);
    }else{
      body+=bond(offset(C,-7,0),offset(A,-7,0),'CA')+
        bond(offset(C,7,0),offset(A,7,0),'pi',acid?'formed':products?'':'change');
    }
    if(joined){
      body+=bond(C,B,'CB',tetra?'change':'')+pair(offset(B,0,-33))+pair(offset(B,0,33));
    }else{
      // Turn the free alkoxide's pairs with the departing O–R′ group.
      const angle=(t-1)*Math.PI/2;
      const turn=(x,y)=>offset(B,x*Math.cos(angle)-y*Math.sin(angle),x*Math.sin(angle)+y*Math.cos(angle));
      body+='<g transform="rotate('+((t-1)*90)+' '+B.join(' ')+')">'+
        pair(offset(B,0,-33))+pair(offset(B,34,0),true)+(acid?pair(leaver,true):'')+'</g>';
      if(acid)body+=charge(turn(39,-32),0,0);
    }
    let incoming=atom(X,'O')+atom(H,'H')+pair(offset(X,-34,0),true)+pair(offset(X,0,33));
    if(stage===0)incoming+=pair(donor)+charge(X,-38,-31);
    else incoming+=bond(C,X,'CX',tetra?'formed':'');
    if(products)incoming+=pair(offset(X,34,0),true)+charge(X,38,32)+bond(B,H,'BH','formed');
    else incoming+=bond(X,H,'XH',acid?'change':'');
    body+='<g class="incoming">'+incoming+'</g>';
    let arrows='';
    if(stage===0){
      arrows=arrow(donor,[202,273],[199,242],[234,213])+
        arrow([244,130],[301,128],[302,72],[257,69]);
    }else if(tetra){
      arrows=arrow(right,[316,72],[308,128],[237,130])+
        arrow(between(C,B,.5),offset(B,-81,71),offset(B,-44,75),offset(B,-13,17));
    }else if(acid){
      arrows=arrow(leaver,offset(B,-85,-7),offset(H,-36,-65),offset(H,-10,-19))+
        arrow(between(X,H,.5),offset(H,42,43),offset(X,68,27),offset(X,21,5));
    }
    return body+'<g class="arrows">'+arrows+'</g>';
  }
  // Each unit is a scroll interval. Keep a longer hold at the end so the
  // products can be read before the sticky panel clears the mobile header.
  const duration=3.85;
  const readingPosition=i=>i===0?0:(i+(i===3?0:.2))/duration;
  let manual=0, lastStage=-1, lastGeometry, lastProton;
  // Long stationary reading intervals alternate with short coordinated
  // movements. Both directions sample the same state at the same offset.
  function reactionAt(progress,still){
    const stage=still?manual:Math.min(3,Math.floor(progress*duration+.3));
    const phase=still ? .5 : progress*duration+.3-stage;
    const geometry=stage===0?0:stage===3?1:ease(clamp(phase/.26));
    // The proton approaches and recedes with exactly one O–H bond.
    const proton=stage===3 ? .53+.07*ease(clamp(phase/.22)) :
      .4+(stage===2 ? .07*ease(clamp((phase-.83)/.17)) : 0);
    if(lastStage!==stage||geometry!==lastGeometry||lastProton!==proton){
      drawing.innerHTML=structure(stage,geometry,proton);
      lastProton=proton;
      lastGeometry=geometry;
    }
    if(lastStage!==stage){
      lastStage=stage;
      buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(stage===i)));
      caption.innerHTML=descriptions[stage][0]+'<span class="sr-only"> '+descriptions[stage][1]+'</span>';
    }
    const reveal=stage===0?1:ease(clamp((phase-.26)/.14));
    ink.style.setProperty('--arrows',reveal);
    const exchange=clamp((phase-.54)/.34);
    ink.style.setProperty('--exchange',exchange);
    ink.style.setProperty('--glint',exchange>0&&exchange<1?1:0);
    const settle=1-clamp(phase/.22);
    const release=stage===3?0:clamp((phase-.77)/.21);
    ink.style.setProperty('--change',release);
    ink.style.setProperty('--settle',settle);
    ink.style.setProperty('--charge',Math.max(release,settle));
  }
  controls.hidden=false;
  track.classList.add('ready');
  buttons.forEach((button,i)=>button.addEventListener('click',()=>{
    manual=i;
    const span=track.offsetHeight-panel.offsetHeight;
    if(span>0){
      const top=track.getBoundingClientRect().top+scrollY;
      window.scrollTo({top:top+span*readingPosition(i),behavior:'instant'});
    }
    render();
  }));
  // Hand-lettered sensible heat balance for a constant specific heat.
  mount('.balance',490,135,
    '<g transform="translate(55 21) rotate(-4 160 50)" class="hand">'+
    path('M37 15C12 0 -9 62 14 73S67 24 42 14L36 14M24 56Q44 87 59 79M84 40L122 38M81 55L119 53M152 36L144 70Q169 12 165 55L163 70Q191 9 187 57L186 68Q191 72 197 65M241 39Q232 24 216 46T232 66L244 55M253 63L245 103M251 77Q276 48 269 72Q265 90 250 87M294 68L326 10L337 66L294 68M346 13L403 9M377 12L362 75')+
    path('M124 93Q281 86 412 90','fine')+'</g>');

  // An orthogonal process line grows from the sketch. Pipe casing, fluid,
  // centre lines and instrument signals have distinct line weights.
  const rack=repeat(9,i=>group(92+i*182,228,
    path('M0 0V451M12 0V451M0 7H182M0 137H182M0 290H182M0 445H182M12 275L182 145M12 146L182 275','fine')+
    rect(-8,445,30,10,1,'shade')));
  const section='M1690 506H1000Q963 506 963 467V398Q963 361 926 361H510Q474 361 474 398V447Q474 483 438 483H-90';
  mount('.instrument',1600,930,
    group(0,0,rack,1,'far')+
    path('M-20 405H1610M-20 565H1610M-20 579H1610M360 155V718M1200 155V718','guide')+
    group(0,0,line('M-60 556H1070Q1111 556 1111 515V335H1690')+valve(1278,335)+flange(262,556),1,'rear')+
    line(section)+valve(349,483)+gauge(595,361,'PI')+group(817,361,valve(0,0),1.42)+gauge(1163,506,'TI')+pump(1290,506,1.4)+
    flange(717,361)+flange(1070,506)+flange(474,423,90)+flange(963,435,90)+
    path('M325 603H1310M325 594V612M1310 594V612M817 446V611M817 192V257','fine')+
    text(570,627,'PRESSURE')+text(1060,627,'TEMPERATURE')+
    repeat(6,i=>cross(170+i*252,190)) );
  mount('.control',1600,930,
    group(0,0,rack,1,'far')+
    path('M208 192V712M1458 192V712M30 413H1580','guide')+
    line('M-40 428H549V284H762V353M807 580V606H1102V410H1650')+
    vessel(807,335,1.18)+valve(400,428)+gauge(605,284,'FI')+
    line('M1225 290V375')+group(1225,330,'<g transform="rotate(90)">'+valve(0,0)+'</g>',.54)+exchanger(1160,375,1)+pump(1020,606,1)+valve(1460,410)+
    path('M880 454H952V249H1255V330','signal')+
    group(952,249,circle(0,0,44,'plate')+path('M-43 0H43')+text(0,-9,'TIC')+text(0,24,'01'))+
    gauge(1102,410,'TI')+flange(143,428)+flange(546,352,90));

  mount('.equipment',1440,930,
    path('M153 0V960M1280 10V970M50 85H1390M50 895H1390','guide')+
    line('M-10 145H113V272M151 434V562H243V690H39V856H1410V690H1160V542H1290V451M1290 190V145H1460')+
    vessel(151,257,.85)+group(151,512,'<g transform="rotate(90)">'+valve(0,0)+'</g>',.74)+pump(39,764,.89)+exchanger(65,664,.76,true)+
    vessel(1290,190,.77,10)+exchanger(1190,657,.96,true)+gauge(1290,856,'PI')+
    text(258,230,'REACTOR')+text(121,632,'HEAT EXCHANGE')+text(1166,492,'DISTILLATION')+
    repeat(4,i=>cross(i%2?1388:52,i<2?85:895)));
  q('.equipment svg').setAttribute('preserveAspectRatio','none');
  mount('.train',740,340,
    line('M0 99H92V113M118 235V254H286V188H542M581 40V17H695V60H742')+
    vessel(118,98,.66)+pump(219,254,.84)+exchanger(309,160,.8)+
    vessel(581,40,.67,9)+text(117,318,'MIXING')+text(390,318,'HEAT EXCHANGE')+text(587,318,'DISTILLATION'));
  function turbine(x,y,s) {
    const blade=path('M-3 0L-10 -82L0 -161L6 -68L3 0Z','blade');
    return group(x,y,path('M-2 0L-9 274H9L2 0Z','shell')+
      group(0,0,repeat(3,i=>'<g transform="rotate('+120*i+')">'+blade+'</g>'),1,'blades')+
      circle(0,0,9,'highlight'),s);
  }
  const plant=repeat(22,i=>{
    const h=90+(i*73)%164;
    return group(i*83,785-h,rect(0,0,64,h,11,'plate')+
      rect(5,-18,9,19,0,'plate')+repeat(4,j=>path('M0 '+(16+j*15)+'H64','fine')));
  });
  const gantry=repeat(18,i=>group(i*100,702,path('M0 0H101V30H0V0L50 30L100 0M5 30V96M11 30V96','bold')+rect(6,49,6,4,0,'highlight')));
  const solar=repeat(6,i=>group(116+i*79,724,
    path('M0 0H65L43 45H-22Z M-11 23H54M22 0L0 45M44 0L22 45M15 45V61','panel')));
  mount('.plant',1800,980,
    group(0,0,turbine(153,455,1.1)+turbine(442,509,.77)+turbine(608,570,.55)+turbine(1584,478,.94),1,'wind')+
    group(0,0,plant,1,'distant')+
    group(0,0,line('M-24 661H635V602H822V445H999V671H1182V390H1391V601H1824')+
      vessel(635,474,.67)+vessel(822,430,.8,8)+vessel(998,528,.8)+vessel(1182,360,1.02,10)+
      vessel(1391,467,.78,8)+exchanger(1480,566,1)+valve(401,661)+
      gantry+solar+path('M0 783H1800M0 798H1800','bold'),1,'works'));

  // The moving drawing is the actual About SVG. The model's C=O projects
  // to (-1.18, -.30) once planar. Transfer that origin to (237,193) here.
  const main=q('main'), thread=q('#thread'), home=q('#home'), canvas=q('#flow');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>x*x*(3-2*x);
  const mix=(a,b,t)=>a+(b-a)*t;
  const box=selector=>{
    const b=q(selector).getBoundingClientRect();
    return {x:b.left,y:b.top+scrollY,w:b.width,h:b.height};
  };
  let map,queued=false;
  function register(){
    const s=box('.sketch'), model=q('.sculpture');
    const top=box('.mechanism-track').y, span=track.offsetHeight-panel.offsetHeight;
    // Reduced motion removes both the hero approach and this sticky hold.
    // Keep the last readable state in view across either layout change.
    if(map?.reading && (Boolean(span)!==Boolean(map.span) || Math.abs(top-map.top)>1)){
      manual=map.reading.stage;
      window.scrollTo({top:top+span*readingPosition(manual)+map.reading.offset,behavior:'instant'});
    }
    // Register the resting box even when resizing in the middle of a sticky hold.
    s.y-=panel.getBoundingClientRect().top+scrollY-top;
    const w=main.clientWidth, h=main.offsetHeight, narrow=w<=850;
    const edge=box('.hero .frame').x;
    const scale=Math.min(canvas.clientWidth/8.95,canvas.clientHeight/5.63)*(narrow?1.1:1.8);
    const pin=home.offsetHeight-q('.hero').offsetHeight;
    const targetX=s.x+s.w*237/560,targetY=s.y+s.w*193/560;
    const startX=w/2-1.18*scale,startY=pin+edge+model.offsetTop+model.clientHeight/2-(model.clientHeight-canvas.clientHeight)*(narrow?1.1:1.8)/2-.3*scale;
    const jobs=box('#experience'), block=box('#lab');
    // The calculator is now a project destination. Bypass its ports when closed.
    const lab=block.h ? box('#mix') : {x:0,y:block.y,h:0};
    const process=box(narrow?'.train':'.equipment');
    const margin=narrow?Math.max(6,w*.019):w*.014;
    const left=margin,right=w-margin;
    const inlet=process.y+process.h*(narrow?99/340:145/930);
    const outlet=process.y+process.h*(narrow?60/340:145/930);
    const heat=box('.balance');
    const shaft=targetY+s.w*109/560;
    const instrument=q('.instrument svg');
    const factor=Math.min(instrument.clientWidth/1600,instrument.clientHeight/930)*(narrow?1:1.1);
    // A fixed riser at each side meets the sliding, sticky pipe rack. The
    // moving couplers live with the rack, including on backward navigation.
    const a=jobs.y+edge+instrument.clientHeight/2-(narrow?q('.hero').offsetHeight*(innerHeight<=710?.02:.09):0);
    const inletY=a+41*factor,exitY=a+18*factor;
    const entryX=narrow?process.x:0, exitX=narrow?process.x+process.w:w;
    const r=Math.min(26,margin*.8);
    const bend=(x,y,dx,dy)=>'Q'+x+' '+y+' '+(x+dx)+' '+(y+dy);
    const pipe=(d,from,to)=>'<g class="run" data-from="'+from+'" data-to="'+to+'">'+
      path(d,'casing')+path(d,'core')+path(d,'through')+path(d,'pulse')+'</g>';
    const tee=(x,y)=>group(x,y,circle(0,0,narrow?4:7,'plate')+circle(0,0,narrow?2:3,'highlight'));
    const start=s.x+s.w*539/560;
    const feed=level=>'M'+start+' '+level+'H'+(right-r)+bend(right,level,0,r)+'V'+(inletY-r)+bend(right,inletY,-r,0)+'h-'+(r+edge);
    const rackOut='M'+(left+r+edge)+' '+exitY+'H'+(left+r)+bend(left,exitY,0,r)+'V'+(inlet-r)+bend(left,inlet,r,0)+'H'+entryX;
    const labIn=lab.y+lab.h*.28, labOut=lab.y+lab.h*.79;
    const product='M'+exitX+' '+outlet+'H'+(right-r)+bend(right,outlet,0,r)+'V'+(block.y-r)+bend(right,block.y,-r,0)+
      'H'+(left+r)+bend(left,block.y,0,r)+'V'+(labIn-r)+bend(left,labIn,r,0)+'H'+lab.x;
    const returnLine='M'+lab.x+' '+labOut+'H'+(left+r)+bend(left,labOut,0,r)+'V'+h;
    const balance=heat.y+heat.h*.84;
    mount('#thread',w,h,pipe(feed(shaft),shaft,inletY)+pipe(rackOut,exitY,inlet)+(block.h ? pipe(product,outlet,labIn)+pipe(returnLine,labOut,h)
        : pipe('M'+exitX+' '+outlet+'H'+(right-r)+bend(right,outlet,0,r)+'V'+(box('#make').y-r)+bend(right,box('#make').y,-r,0)+'H'+(left+r)+bend(left,box('#make').y,0,r)+'V'+h,outlet,h))+
      path('M'+(heat.x+heat.w*.92)+' '+balance+'H'+right,'signal')+tee(right,balance)+'<g class="reaction-tap">'+tee(start,shaft)+'</g>'+
      tee(left,inlet)+tee(right,outlet)+(block.h ? tee(left,block.y)+tee(right,block.y)+tee(lab.x,labIn)+tee(lab.x,labOut) : ''));
    // The same outlet terminates at the moving plant's supply manifold.
    mount('.intake',w,q('#contact').offsetHeight,pipe('M0 0',0,0));
    const tap=[...q('.intake').querySelectorAll('path')];
    const field=q('.plant');
    const closing=q('.closing'),links=q('.social');
    field.style.setProperty('--clear-top',Math.max(0,closing.offsetHeight-field.offsetTop+4)+'px');
    field.style.setProperty('--clear-bottom',(links.offsetTop-field.offsetTop)+'px');
    const runs=[...thread.querySelectorAll('.run')].map(g=>{
      const trace=g.querySelector('.pulse');
      return {trace,length:trace.getTotalLength(),from:+g.dataset.from,to:+g.dataset.to};
    });
    const connector=thread.querySelector('.run');
    const coupling=thread.querySelector('.reaction-tap');
    map={top,span,feed,connector,coupling,pin,targetX,targetY,startX,startY,scale:scale*560/(s.w*105),runs,shaft,tap,left,w,edge,h};
    render();
  }
  function render(){
    queued=false;
    // A resize can take the plant out of view and back within a single
    // frame. In that case an observer sees no crossing to report.
    syncMotion();
    if(!map)return;
    const {pin,startX,startY,targetX,targetY,scale,runs,shaft}=map;
    const y=scrollY,h=innerHeight;
    const still=reduced.matches||document.documentElement.classList.contains('still')||h<=530;
    const p=still||pin<1?1:clamp(y/pin);
    const convert=still?0:ease(clamp((p-.61)/.32));
    const t=still?1:clamp((y-pin)/Math.max(1,home.offsetHeight-pin));
    const travel=ease(clamp(t/.89));
    // Keep the carbonyl moving with its atoms until they become the drawing.
    const factor=(1+(innerWidth<=850?.1:.8)*p)/(innerWidth<=850?1.1:1.8);
    const x=mix(innerWidth/2+(startX-innerWidth/2)*factor,targetX,ease(clamp(t/.63)));
    const cy=mix(startY+Math.min(0,y-pin),targetY,travel);
    ink.style.transform=still||t>=.89?'none':'translate('+(x-targetX)+'px,'+(cy-targetY)+'px) scale('+mix(scale*factor,1,travel)+')';
    ink.style.opacity=still?1:convert;
    canvas.style.opacity=1-convert;
    q('.atom-key').style.opacity=still?1:1-clamp(p*4);
    q('.hero-draft .formula').parentNode.style.opacity=1-convert;
    // The colour boundary follows the paper, including while a single bond
    // straddles both surfaces. No frame of pale ink on pale paper.
    const split=clamp(.4825+(home.offsetHeight-map.edge-cy)/(sketch.offsetHeight*mix(scale*factor,1,travel)));
    ink.querySelectorAll('#seam stop').forEach(stop=>stop.setAttribute('offset',split));
    ink.classList.toggle('crossing',!still&&t<.89);
    ink.style.setProperty('--attack',still?1:ease(clamp((t-.67)/.20)));
    ink.style.setProperty('--detail',still?1:clamp((t-.29)*2));
    // Sample only after the new CSS geometry is registered. A media change
    // can fire a scroll event before the ResizeObserver notification.
    if(map.span!==track.offsetHeight-panel.offsetHeight || Math.abs(map.top-box('.mechanism-track').y)>1){
      register();
      return;
    }
    const hold=clamp((y-map.top)/Math.max(1,map.span));
    reactionAt(hold,still||map.span===0);
    const slide=map.span*hold;
    const offsetY=y-map.top-slide;
    map.reading=offsetY>=-h*.12&&offsetY<=h*.15 ?
      {stage:lastStage,offset:Math.max(0,offsetY)} : null;
    if(map.slide!==slide){
      map.slide=slide;
      const d=map.feed(shaft+slide);
      for(const line of map.connector.children)line.setAttribute('d',d);
      map.coupling.setAttribute('transform','translate(0 '+slide+')');
    }
    thread.style.setProperty('--connection',still?1:clamp((t-.78)*7));
    if(y+h>map.h-20||!map.tap[0].dataset.ready){
      const matrix=q('.plant svg').getScreenCTM();
      if(matrix){
        const end=matrix.f+661*matrix.d+y-map.h;
        const dock=Math.max(map.left+10,matrix.e+matrix.a*80);
        const d='M'+map.left+' 0V'+(end-9)+'q0 9 9 9H'+dock;
        map.tap.forEach(el=>el.setAttribute('d',d));
        map.tap[0].dataset.ready='true';
      }
    }
    const focus=y+.48*h;
    for(const {trace,length,from,to} of runs){
      const amount=clamp((focus-from)/(to-from));
      trace.style.strokeDasharray=still?'none':length*.035+' '+length;
      trace.style.strokeDashoffset=still?0:-amount*length;
      trace.style.opacity=still?0:1;
    }
  }
  const schedule=()=>{if(!queued){queued=true;requestAnimationFrame(render)}};
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('blueprintstate',schedule);
  reduced.addEventListener('change',schedule);
  // Keep animation state independent of the construction-line layout.
  // Only pause drawings positively known to be outside the viewport. The
  // thread and its intake are rebuilt on resize and never need observing.
  const drawings=[...document.querySelectorAll('.scene .draft,.plant .draft,.train .draft,.equipment .draft')];
  function syncMotion(){
    for(const svg of drawings){
      const rect=svg.getBoundingClientRect();
      const active=!document.hidden && rect.bottom>0 && rect.top<innerHeight && rect.width>0;
      svg.classList.toggle('in-view',active); // also supports the unversioned stylesheet
      svg.classList.toggle('off-screen',!active);
    }
  }
  if(window.IntersectionObserver){
    const observer=new IntersectionObserver(syncMotion);
    drawings.forEach(svg=>observer.observe(svg));
  }
  document.addEventListener('visibilitychange',syncMotion);
  addEventListener('pageshow',()=>{syncMotion();register()});
  addEventListener('resize',schedule);
  syncMotion();
  if(window.ResizeObserver){
    const layout=new ResizeObserver(register);
    for(const node of [main,track,sketch,canvas,q('#lab'),q('.equipment'),q('.train')])layout.observe(node);
  }else addEventListener('resize',register);
  register();
})();
