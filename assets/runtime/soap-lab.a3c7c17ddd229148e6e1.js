// CHE 180 · Soap Calculator Group 2. The row order is Soap Calculator A2:A5.
// Each entry uses M2:M5, then Oil Dataset C and D:K (rows 12, 144, 110, 66).
// The separate KOH and cost columns are deliberately not calculation inputs.
(() => {
  const oils = [
    {name:'Coconut', colour:'#7deadf', share:.24615189887229738, sap:.183, acids:[48,2,0,19,8,9,0,3]},
    {name:'Castor', colour:'#b6afff', share:.10916254303219446, sap:.128, acids:[0,4,0,0,4,0,90,0]},
    {name:'Flax', colour:'#ffc36e', share:.44560659708772282, sap:.135, acids:[0,13,50,0,27,6,0,3]},
    {name:'Rice bran', colour:'#83bcff', share:.1990789610077853, sap:.133, acids:[0,34,2,1,38,22,0,3]}
  ];
  const acids = ['Lauric','Linoleic','Linolenic','Myristic','Oleic','Palmitic','Ricinoleic','Stearic','Unmodelled'];
  const sum = values => values.reduce((a,b)=>a+b,0);
  for (const oil of oils) oil.acids.push(100-sum(oil.acids));
  const original = () => oils.map(o=>o.share);
  const concentration = .33;

  // Work in grams. The total-input basis solves the same linear balance
  // backwards, using the solution mass per gram of oil. No yield factor.
  function calculate(shares, mass, totalBasis, discount, batches) {
    const factor = sum(shares.map((x,i)=>x*oils[i].sap));
    const oil = totalBasis ? mass/(1+factor*(1-discount)/concentration) : mass;
    const weights = shares.map(x=>x*oil);
    const theoretical = sum(weights.map((g,i)=>g*oils[i].sap));
    const naoh = theoretical*(1-discount);
    const water = naoh*(1-concentration)/concentration;
    const starting = oil+naoh+water;
    const profile = acids.map((_,j)=>shares.map((x,i)=>x*oils[i].acids[j]));
    return {oil,weights,theoretical,naoh,water,starting,profile,batches};
  }
  function balance(base, index, fraction) {
    const rest = sum(base.filter((_,i)=>i!==index));
    return base.map((x,i)=>i===index ? fraction : (1-fraction)*(rest ? x/rest : 1/3));
  }
  // Apportion display units only. The solver fractions never go through this.
  function apportioned(shares,units) {
    const raw=shares.map(x=>x*units), result=raw.map(Math.floor);
    const order=raw.map((v,i)=>i).sort((a,b)=>(raw[b]-result[b])-(raw[a]-result[a]));
    const remaining=units-sum(result);
    for(let n=0;n<remaining;n++)result[order[n]]++;
    return result;
  }

  // A schematic of material contributions, not a drawing of the team's equipment.
  function rig(host, id) {
    const ticks=(x,y,n,dy)=>Array.from({length:n},(_,i)=>
      '<path d="M'+x+' '+(y+i*dy)+'h'+(i%4?7:15)+'"/>').join('');
    const pipe=(d,c,cls='')=>'<g class="line '+cls+'" style="color:'+c+'"><path d="'+d+'"/><path d="'+d+'"/><path d="'+d+'"/></g>';
    const valve=(x,y)=>'<g transform="translate('+x+' '+y+')"><path class="valve" d="M-9 -8L9 8V-8L-9 8Z"/><circle r="3" fill="currentColor"/></g>';
    const feed=oils.map((o,i)=>{
      const x=61+i*90;
      return '<g class="feed" transform="translate('+x+' 0)" style="color:'+o.colour+'">'+
        '<text x="0" y="80">'+o.name+'</text>'+
        '<path d="M-31 114Q0 98 31 114V240Q31 250 7 260V275H-7V260Q-31 250 -31 240Z" fill="url(#'+id+'glass)"/>'+
        '<rect class="liquid" x="-27" y="120" width="54" height="120" rx="3"/>'+
        '<ellipse cx="0" cy="114" rx="31" ry="7"/><path d="M-29 240Q0 251 29 240M-9 106V97H9V106M-14 97H14"/>'+
        '<g class="ticks">'+ticks(-31,130,11,10)+'</g>'+
        pipe('M0 275V310',o.colour,'drop')+valve(0,287)+
        '<text class="percent" x="0" y="351"></text></g>';
    }).join('');
    const works=[15,108,201,294].map((x,i)=>{
      const y=[216,98,171,61][i];
      return '<g transform="translate('+x+' '+y+')"><path d="M0 416V20Q24 -13 48 20V416M-6 35H54M-6 45H54M7 18V-15H41V10M56 32V416M65 32V416"/>'+
        Array.from({length:16},(_,n)=>'<path d="M0 '+(62+n*22)+'h48m8 0h9"/>').join('')+'</g>';
    }).join('');
    host.innerHTML=`<svg viewBox="0 0 760 510" class="soap-rig" focusable="false" aria-hidden="true">
      <defs>
        <linearGradient id="${id}glass">
          <stop stop-color="#5f9bcb" stop-opacity=".6"/><stop offset=".15" stop-color="#b0e4ff" stop-opacity=".23"/>
          <stop offset=".48" stop-color="#032b51" stop-opacity=".78"/><stop offset=".87" stop-color="#5085b0" stop-opacity=".3"/>
          <stop offset="1" stop-color="#90c8eb" stop-opacity=".62"/>
        </linearGradient>
        <linearGradient id="${id}amber" x1="0" x2="0" y1="0" y2="1">
          <stop stop-color="#ffe4a5" stop-opacity=".78"/><stop offset="1" stop-color="#c36e26" stop-opacity=".55"/>
        </linearGradient>
        <clipPath id="${id}inside"><path d="M443 183H687V389Q687 440 565 440T443 389Z"/></clipPath>
      </defs>
      <g class="factory">${works}<path d="M5 480H750M10 474H720M14 389H373V35H728V450H751M14 397H382V45H719V461H751"/></g>
      <g class="precision"><path d="M0 142.8H19M18 131V155M25 29H363M26 24V34M360 24V34M406 65V450M565 18V493M700 212H746"/>
        ${ticks(710,232,18,10)}</g>
      ${feed}
      ${[61,151,241].map(x=>pipe('M'+x+' 310h90','#f4be76','rail')).join('')}
      ${pipe('M331 310H362Q382 310 382 290V159Q382 140 401 140H470Q485 140 485 155V191','#f4be76')}
      ${pipe('M726 106H658Q643 106 643 121V191','#8fe8fa')}
      <text x="676" y="79">33% NaOH</text>
      ${valve(643,143)}${valve(382,223)}
      <path class="metal" d="M461 409V469H482V426M650 426V469H671V409M447 470H497M638 470H684"/>
      ${pipe('M443 402.9H0','#ffd181')}
      ${valve(279,403)}
      <path d="M443 193V389Q443 440 565 440T687 389V193Z" fill="url(#${id}glass)"/>
      <g clip-path="url(#${id}inside)">
        <g class="contents">
          <rect x="443" y="0" width="244" height="260" fill="url(#${id}amber)" stroke="none"/>
          <ellipse cx="565" cy="0" rx="124" ry="15" fill="#ffce86" fill-opacity=".48" stroke="#ffda93"/>
        </g>
        <path d="M565 189V404" stroke="#08203c" stroke-width="12"/><path d="M565 189V404" stroke="#d9edfa" stroke-width="6"/>
        <g transform="translate(565 389)">
          <g class="paddle"><path d="M0 -4Q-35 -28 -81 -10L-77 5Q-28 -5 0 5Q35 28 81 10L77 -5Q28 5 0 -4Z" fill="#bce1f2" stroke="#092846" stroke-width="3"/></g>
          <circle r="8" fill="#214665"/>
        </g>
        <path d="M461 205V395M669 205V395" stroke-width="6" opacity=".38"/>
        <g class="ticks">${ticks(447,222,16,11)}</g>
      </g>
      <g class="metal">
        <ellipse cx="565" cy="192" rx="123" ry="18"/>
        <path d="M435 193Q565 230 695 193V206Q565 244 435 206Z"/>
        <path d="M555 122H575V190H555ZM538 124V71Q539 55 565 55T592 71V124Z"/>
        <path d="M527 122H603V132H527ZM545 182H585V194H545Z"/>
        <path d="M545 76H585M545 85H585M545 94H585M545 103H585M545 112H585"/>
        <path d="M443 315Q565 343 687 315V324Q565 352 443 324Z"/>
      </g>
      <text class="rig-run" x="189" y="463"></text>
    </svg>`;
    const feeds=host.querySelectorAll('.feed'),rails=host.querySelectorAll('.rail');
    return (shares,result)=>{
      const total=result.starting*result.batches;
      const scale=Math.max(0,Math.min(1,Math.log10(total/500)/3));
      host.style.setProperty('--plant-level',scale);
      host.style.setProperty('--liquid-top',(352-109*Math.log10(1+total)/9.2)+'px');
      rails.forEach((el,i)=>el.classList.toggle('empty',sum(shares.slice(0,i+1))===0));
      const labels=apportioned(shares,1000);
      feeds.forEach((el,i)=>{
        el.style.setProperty('--level',shares[i]);
        el.classList.toggle('dry',shares[i]===0);
        el.querySelector('text.percent').textContent=(labels[i]/10).toFixed(1)+'%';
      });
      host.querySelector('.rig-run').textContent=result.batches.toLocaleString('en-CA')+(result.batches===1?' batch':' batches');
    };
  }

  const lab=document.querySelector('#lab .lab-inputs');
  if(!lab)return;
  const byId=id=>document.getElementById(id);
  const sliders=byId('oil-sliders'), chart=byId('fat-bars'), table=byId('material-list').tBodies[0];
  const size=byId('batch-mass'), unit=byId('mass-unit'), basis=byId('batch-basis');
  const count=byId('run-count'), sf=byId('superfat'), live=byId('lab-live');
  const massFormat=digits=>new Intl.NumberFormat('en-CA',{minimumFractionDigits:digits,maximumFractionDigits:digits});
  const g=massFormat(2), kg=massFormat(5);
  const mass=value=>(unit.value==='1' ? g.format(value)+' g' : kg.format(value/1000)+' kg');
  let shares=original(),grams=500,selected=2,announcement,dragBase;
  const renderMixer=rig(byId('mix'),'lab-');
  const rows=[...oils.map(o=>o.name),'Total oils','NaOH before discount','NaOH after discount','Water','Lye solution','Starting mass'];
  for(const name of rows){
    const tr=table.insertRow();
    tr.innerHTML='<th scope="row">'+name+'</th><td></td><td></td>';
  }
  const ranges=oils.map((oil,i)=>{
    const label=document.createElement('label');
    label.className='oil-control';
    label.style.setProperty('--oil',oil.colour);
    label.innerHTML=`<span>${oil.name}</span><span class="oil-weight"></span><b></b>
      <input aria-label="${oil.name} oil percentage" aria-describedby="oil-guide" type="range" min="0" max="100" step="0.001">`;
    sliders.append(label);
    const range=label.querySelector('input');
    // A continuous drag may touch 100% and return. Preserve its original ratios.
    range.onpointerdown=()=>{dragBase=shares};
    range.onpointerup=range.onpointercancel=range.onlostpointercapture=()=>{dragBase=null};
    range.oninput=()=>{shares=balance(dragBase||shares,i,range.valueAsNumber/100);refresh()};
    range.onkeydown=e=>{
      if(!['ArrowLeft','ArrowDown','ArrowRight','ArrowUp','PageUp','PageDown'].includes(e.key))return;
      e.preventDefault();
      const sign=['ArrowUp','ArrowRight','PageUp'].includes(e.key)?1:-1;
      const delta=e.key.startsWith('Page')?10:e.shiftKey?.1:1;
      shares=balance(shares,i,Math.min(1,Math.max(0,shares[i]+sign*delta/100)));
      refresh();
    };
    return range;
  });
  const bars=acids.map((name,i)=>{
    const b=document.createElement('button');
    b.type='button';
    b.innerHTML='<span>'+name+'</span><i aria-hidden="true"></i><span></span>';
    b.onclick=()=>{selected=i;showProfile(profile)};
    chart.append(b);
    return b;
  });
  let profile;
  function showProfile(values){
    profile=values;
    bars.forEach((bar,i)=>{
      const pct=sum(values[i]);
      bar.setAttribute('aria-pressed',String(i===selected));
      bar.lastChild.textContent=pct.toFixed(2)+'%';
      bar.style.setProperty('--pct',pct+'%');
    });
    const parts=values[selected];
    byId('fat-detail').innerHTML='<strong>'+acids[selected]+' · percentage points</strong>'+
      '<ul>'+parts.map((v,i)=>'<li style="--oil:'+oils[i].colour+'">'+oils[i].name+' <b>'+v.toFixed(2)+'</b></li>').join('')+'</ul>';
  }
  function render(result){
    const {oil,weights,theoretical,naoh,water,starting,batches}=result;
    const display=apportioned(shares,100000);
    ranges.forEach((el,i)=>{
      const pct=(display[i]/1000).toFixed(3);
      el.value=pct;
      el.setAttribute('aria-valuetext',pct+' percent, '+mass(weights[i])+' per batch');
      el.parentElement.querySelector('b').textContent=pct+'%';
      el.parentElement.querySelector('.oil-weight').textContent=mass(weights[i]);
      el.style.setProperty('--pct',pct+'%');
    });
    byId('sf-value').textContent=sf.value+'%';
    sf.style.setProperty('--pct',sf.valueAsNumber*5+'%');
    sf.setAttribute('aria-valuetext',sf.value+' percent NaOH discount');
    byId('run-label').textContent=batches===1?'1 batch':batches.toLocaleString('en-CA')+' batches';
    byId('rig-scale').textContent=batches===1?'Single batch':'Production run · ×'+batches.toLocaleString('en-CA');
    for(const btn of lab.querySelectorAll('[data-count]')){
      btn.setAttribute('aria-pressed',String(Number(btn.dataset.count)===batches));
    }
    const values=[...weights,oil,theoretical,naoh,water,naoh+water,starting];
    values.forEach((v,i)=>{
      table.rows[i].cells[1].textContent=mass(v);
      table.rows[i].cells[2].textContent=mass(v*batches);
    });
    for(const [k,v] of Object.entries({oil,naoh,water,start:starting})){
      const field=byId('run-'+k);
      field.textContent=mass(v*batches);
      field.classList.toggle('long-mass',field.textContent.length>11);
    }
    byId('run-quick').textContent='Run · '+mass(naoh*batches)+' NaOH + '+mass(water*batches)+' water';
    renderMixer(shares,result);
    showProfile(result.profile);
    clearTimeout(announcement);
    announcement=setTimeout(()=>{
      live.textContent='Full run. Oils '+mass(oil*batches)+', NaOH '+mass(naoh*batches)+', water '+mass(water*batches)+', starting mass '+mass(starting*batches)+'.';
    },260);
  }
  // Bounds are interface limits, not a recommended process range.
  function refresh(){
    const batches=count.valueAsNumber;
    const total=basis.value==='total';
    const result=calculate(shares,grams,total,sf.valueAsNumber/100,batches);
    const badSize=!Number.isFinite(grams)||result.oil<1-1e-9||result.oil>100000+1e-9;
    const badCount=!Number.isInteger(batches)||batches<1||batches>10000;
    const ratio=calculate(shares,1,false,sf.valueAsNumber/100,1).starting;
    const min=(total?ratio:1)/Number(unit.value),max=min*100000;
    size.min=String(Number(min.toPrecision(10)));
    size.max=String(Number(max.toPrecision(10)));
    size.setAttribute('aria-invalid',String(badSize));
    count.setAttribute('aria-invalid',String(badCount));
    const error=byId('lab-error');
    const invalid=badSize||badCount;
    error.textContent=invalid?[(badSize?'Enter a mass equivalent to 1 g–100 kg of oils per batch.':''),
      (badCount?'Enter 1–10,000 whole batches.':''),
      'Results paused at the last valid inputs.'].filter(Boolean).join(' '):'';
    // Keep the displayed formulation consistent during incomplete number edits.
    for(const el of [...ranges,sf,unit,basis])el.disabled=invalid;
    if(invalid){clearTimeout(announcement);return}
    render(result);
  }
  const showAmount=()=>{
    // A unit or basis change never feeds the formatted input back into the solver.
    size.value=String(Number((grams/Number(unit.value)).toPrecision(10)));
    const label=basis.value==='total'?'Total input':'Oil';
    size.setAttribute('aria-label',label+' mass per batch in '+(unit.value==='1'?'grams':'kilograms'));
    byId('basis-note').textContent=basis.value==='total'?
      'Holding oils + NaOH + water fixed. Changing the blend or discount adjusts the oil mass.':
      'Holding oil mass fixed. Total input adds NaOH and water.';
    refresh();
  };
  size.oninput=()=>{grams=size.valueAsNumber*Number(unit.value);refresh()};
  unit.onchange=showAmount;
  basis.onchange=()=>{
    const wasTotal=basis.value==='oil';
    const previous=calculate(shares,grams,wasTotal,sf.valueAsNumber/100,1);
    grams=wasTotal?previous.oil:previous.starting;
    showAmount();
  };
  sf.oninput=count.oninput=refresh;
  for(const btn of lab.querySelectorAll('[data-count]')){
    btn.onclick=()=>{count.value=btn.dataset.count;refresh()};
  }
  byId('lab-reset').onclick=()=>{
    shares=original();dragBase=null;grams=500;
    unit.value='1';basis.value='oil';count.value='1';sf.value='5';selected=2;
    showAmount();
  };
  const motion=byId('lab-motion'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=false;
  function syncMotion(){
    const quiet=reduce.matches||document.documentElement.classList.contains('still');
    document.querySelectorAll('.soap-rig').forEach(el=>el.classList.toggle('held',paused||quiet));
    motion.textContent=quiet?'Motion off':paused?'Play motion':'Pause motion';
    motion.disabled=quiet;
  }
  motion.onclick=()=>{paused=!paused;syncMotion()};
  window.addEventListener('blueprintstate',syncMotion);
  reduce.addEventListener('change',syncMotion);
  if(window.IntersectionObserver){
    const observer=new IntersectionObserver(entries=>entries.forEach(e=>e.target.classList.toggle('away',!e.isIntersecting)));
    document.querySelectorAll('.soap-rig').forEach(el=>observer.observe(el));
  }
  showAmount();syncMotion();
  lab.hidden=byId('lab-breakdown').hidden=motion.hidden=false;
  byId('lab-fallback').hidden=true;
})();
