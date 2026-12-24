(() => {
  const one = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Move directly to the destination. Animate only its entry, never the trip.
  function land(section, animate=false) {
    section.tabIndex=-1;
    section.focus({preventScroll:true});
    section.scrollIntoView({block:'start',behavior:'instant'});
    if(animate && !reduced.matches) {
      const title=section.querySelector('h2,h3,h1') || section;
      title.animate([{opacity:.7,translate:'0 10px'},{opacity:1,translate:'0 0'}],
                    {duration:230,easing:'ease-out'});
    }
  }
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[href^="#"]');
    if(!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)return;
    const section=document.getElementById(link.hash.slice(1));
    if(!section)return;
    e.preventDefault();
    if(location.hash!==link.hash) history.pushState(null,'',link.hash);
    land(section,true);
  });
  const menu = one('.menu');
  menu.hidden = false;
  const wasOpen = () => menu.getAttribute('aria-expanded') === 'true';
  const setMenu = open => menu.setAttribute('aria-expanded',String(open));
  menu.onclick = () => setMenu(!wasOpen());
  document.addEventListener('click', e => { if (!menu.contains(e.target)) setMenu(false); });
  document.addEventListener('focusin', e => { if (!e.target.closest('header')) setMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && wasOpen()) { setMenu(false); menu.focus(); }
  });
  const entries = all('.jobs article');
  const jobs = all('.role-links a');
  const nav = all('#navigation a');
  const chapters = all('.chapters article');
  const mark = (links, edge) => {
    let active;
    for (const a of links) {
      const box = one(a.hash).getBoundingClientRect();
      if (box.top <= edge && box.bottom > edge) active = a;
    }
    for (const a of links) {
      if (active === a) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
  };
  let queued = false;
  function update() {
    queued = false;
    const height = innerHeight;
    const centre = (height + one('header').offsetHeight) / 2;
    const positions = [...entries,...chapters].map(el=>el.getBoundingClientRect());
    mark(nav, height*.36);
    mark(jobs, centre);
    const active=jobs.find(a=>a.hasAttribute('aria-current'));
    const section=one('#experience');
    const scene=active?.hash.slice(1) || (positions[0].top>centre?'aj':'council');
    if(section.dataset.scene!==scene) section.dataset.scene=scene;
    positions.forEach(({top,height:boxHeight},i) => {
      const el = entries[i] || chapters[i-entries.length];
      const p = Math.min(1,Math.max(0,(centre-top)/boxHeight));
      el.style.setProperty('--p',reduced.matches ? .5 : p);
    });
  }
  const schedule = () => { if (!queued) {queued=true;requestAnimationFrame(update);} };
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  reduced.addEventListener('change',schedule);
  schedule();
  all('.archive').forEach(d => d.ontoggle = () => {
    if (!d.open) d.querySelector('video')?.pause();
    schedule();
  });
  all('.tools summary').forEach((s,i) => {
    s.dataset.symbol = ['>_','[ ]','ƒx','◩','±','▶'][i];
    s.style.setProperty('--tilt',(i-2.5)*4);
    s.style.setProperty('--y',Math.pow(i-2.5,2)*6);
    s.onclick = e => { if (s.parentElement.open && innerWidth>850) e.preventDefault(); };
  });
  const reader = one('#reader');
  if (!reader.showModal) return;
  const body = one('.reader-body'), next=one('#next'), prev=one('#prev');
  let trigger, track;
  let restoreMode = history.scrollRestoration;
  const position = () => Math.round(track.scrollLeft/track.clientWidth);
  const paginate = () => {
    if (!reader.open || !track.clientWidth) return;
    const i = position();
    prev.disabled = i===0;
    next.disabled = i===track.children.length-1;
    one('#page').textContent = (i+1)+' / '+track.children.length;
  };
  const move = n => {
    if (innerWidth<=850) return;
    track.scrollTo({left:(position()+n)*track.clientWidth,top:0,behavior:reduced.matches?'instant':'smooth'});
  };
  prev.onclick=()=>move(-1);
  next.onclick=()=>move(1);
  reader.onkeydown=e=>{
    if (['ArrowRight','ArrowLeft'].includes(e.key) && innerWidth>850) {
      e.preventDefault();move(e.key==='ArrowRight'?1:-1);
    }
  };
  const viewer=one('#viewer'), zoom=one('#zoom'), paper=one('.paper');
  const preview=paper.querySelector('img');
  let imageOpener;
  const zoomTo = large => {
    paper.classList.toggle('large', large);
    zoom.textContent=large?'Fit image −':'Zoom in +';
    zoom.setAttribute('aria-pressed',String(large));
    paper.scrollLeft=paper.scrollTop=0;
    one('#pan-hint').hidden=!large;
    if(large)paper.focus({preventScroll:true});
  };
  zoom.onclick=()=>zoomTo(!paper.classList.contains('large'));
  function displayImage(link){
    imageOpener=link;
    const shop=link.dataset.view==='shop';
    paper.classList.toggle('shop',shop);
    preview.src=link.href;
    preview.alt=shop ? link.querySelector('img').alt :
      'Four oil shares for a 500 gram batch. The lower rows show the calculated quantities.';
    preview.width=shop?591:3074;
    preview.height=shop?439:722;
    preview.loading='eager';
    one('#image-credit').textContent=shop?'Upgrade shop · CHE 120 team presentation':'Worksheet · CHE 180 team';
    zoomTo(false);
    viewer.showModal();
  }
  function leaveImage(){
    if(history.state?.media)history.back();
    else viewer.close();
  }
  viewer.oncancel=e=>{e.preventDefault();leaveImage();};
  one('#viewer-close').onclick=leaveImage;
  viewer.onkeydown=e=>{
    if(!paper.classList.contains('large'))return;
    const directions={ArrowLeft:[-96,0],ArrowRight:[96,0],ArrowUp:[0,-80],ArrowDown:[0,80]};
    const delta=directions[e.key];
    if(delta){
      e.preventDefault();
      paper.scrollBy({left:delta[0],top:delta[1],behavior:'instant'});
    }
  };
  body.addEventListener('click',e=>{
    const link=e.target.closest('[data-view]');
    if(!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)return;
    e.preventDefault();
    history.pushState({...history.state,media:link.dataset.view},'',location.href);
    displayImage(link);
  });
  const studies = all('.studies details');
  const toolLinks = all('.tools a');
  const current = () => studies.find(d=>location.hash === '#case/'+d.id);
  const back = one('#back');

  function returnFromCase(){
    if (history.state?.portfolioReader) {
      history.back();
    } else {
      history.replaceState({portfolioReturn:{origin:'projects'}},'','#projects');
      syncReader();
    }
  }
  function syncReader(){
    const d=current();
    const media=history.state?.media;
    if(viewer.open && (!media || !d || reader.dataset.case!==d.id)){
      viewer.close();
      if(d)imageOpener?.focus({preventScroll:true});
    }
    if(!d){
      const closed=reader.open;
      const opener=trigger;
      if(closed){
        reader.close();
        body.replaceChildren();
        history.scrollRestoration=restoreMode;
      }
      const hash=location.hash;
      const section=document.getElementById(hash.slice(1));
      const saved=history.state?.portfolioReturn;
      // Only a return to the actual originating entry should restore a scrolled
      // position. Direct hashes, including named roles, always win otherwise.
      requestAnimationFrame(()=>{
        if(reader.open || hash!==location.hash) return;
        if(closed && saved && hash==='#'+saved.origin){
          if(saved.width===innerWidth)window.scrollTo({top:saved.y,behavior:'instant'});
          opener?.focus({preventScroll:true});
          const rect=opener?.getBoundingClientRect();
          if(rect && (rect.top<one('header').offsetHeight || rect.bottom>innerHeight)){
            opener.scrollIntoView({block:'center',behavior:'instant'});
          }
        }else if(section){
          land(section);
        }else if(!hash && closed){
          land(one('#home'));
        }
      });
      return;
    }
    if(reader.open && reader.dataset.case===d.id){
      if(media && !viewer.open){
        const link=track.querySelector('[data-view]');
        if(link)displayImage(link);
      }
      return;
    }
    reader.dataset.case=d.id;
    const origin = history.state?.origin;
    if(origin)history.scrollRestoration='manual';
    const toolkit = origin==='toolkit' && toolLinks.find(a=>a.dataset.study===d.id && a.closest('details').open);
    trigger=toolkit || d.querySelector('summary');
    if (!history.state?.portfolioReader) {
      d.scrollIntoView({block:'center',behavior:'instant'});
    }
    back.textContent=toolkit?'← Back to toolkit':'← Back to projects';
    one('#case-name').textContent=d.querySelector('summary span').textContent;
    track=d.querySelector('.spread').cloneNode(true);
    track.tabIndex=0;
    track.setAttribute('role','region');
    track.setAttribute('aria-label','Case study panels');
    track.querySelectorAll('img').forEach(img=>img.loading='eager');
    const imageLink=track.querySelector('[data-view]');
    if(imageLink)imageLink.setAttribute('aria-haspopup','dialog');
    track.onscroll=paginate;
    body.replaceChildren(track);
    if (!reader.open) reader.showModal();
    reader.scrollTop=0;
    back.focus({preventScroll:true});
    paginate();
    if(media && imageLink){
      imageLink.scrollIntoView({behavior:'instant',block:'center',inline:'center'});
      displayImage(imageLink);
    }
  }
  function visit(d,origin){
    restoreMode=history.scrollRestoration;
    history.scrollRestoration='manual';
    history.replaceState({portfolioReturn:{origin,y:scrollY,width:innerWidth}},'','#'+origin);
    history.pushState({portfolioReader:true,origin},'','#case/'+d.id);
    syncReader();
  }
  reader.oncancel=e=>{e.preventDefault();returnFromCase();};
  back.onclick=returnFromCase;
  window.addEventListener('resize',paginate);
  window.addEventListener('popstate',syncReader);
  studies.forEach(d=>{
    const summary=d.querySelector('summary');
    summary.setAttribute('aria-haspopup','dialog');
    const label=summary.querySelector('span');
    const img=d.querySelector('img');
    const words=label.textContent.split(' ');
    const thumb=img ? img.cloneNode() : document.createElement('span');
    thumb.className='thumb';
    thumb.alt='';
    if (!img) thumb.classList.add('pixels');
    label.replaceChildren(words.shift(),thumb,' '+words.join(' '));
    summary.onclick=e=>{e.preventDefault();visit(d,'projects');};
    toolLinks.filter(a=>a.hash==='#'+d.id).forEach(a=>{
      a.href='#case/'+d.id;
      a.dataset.study=d.id;
      a.onclick=e=>{
        if(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)return;
        e.preventDefault();visit(d,'toolkit');
      };
    });
  });
  if(current()){
    restoreMode='auto';
    const origin=history.state?.origin;
    const link=origin==='toolkit' && toolLinks.find(a=>a.dataset.study===current().id);
    if(link) link.closest('details').open=true;
    syncReader();
  } else if(location.hash) {
    window.addEventListener('pageshow',()=>{ if(!reader.open)syncReader(); },{once:true});
  }
})();
