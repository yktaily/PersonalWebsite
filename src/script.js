(() => {
  // The pre-blueprint page used these same unversioned URLs. If that
  // cached document fetches this script, request a fresh document once.
  if(document.querySelector('#home .figure-label') && !document.querySelector('#home .hero-draft')){
    const url=new URL(location.href);
    if(!url.searchParams.has('blueprint')){
      url.searchParams.set('blueprint','1');
      location.replace(url);
    }
    return;
  }
  function start(name, init){
    try { init(); }
    catch(error){ console.error('Could not start '+name,error); }
  }
  const one = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // The case calculator retains its deep link without being a second Playground.
  function showCalculator(open) {
    const lab=one('#lab');
    if(lab && one('#make'))lab.hidden=!open;
  }
  showCalculator(location.hash==='#lab');
  // Move directly to the destination. Animate only its entry, never the trip.
  function land(section, animate=false) {
    showCalculator(section.id==='lab');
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
  function initMenu(){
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
  }
  function initScenes(){
    const entries=all('.jobs article');
    const scenes=all('.scene');
    const backdrop=one('.landscape');
    const roleText=all('.job-view');
    const projectArt=all('.equipment,.train');
    const portLocations=all('#make,#lab,#contact,#experience');
    const hero=one('#home'), why=one('.why');
    const sections=all('main>section,footer');
    const surfaces=all('.blue,.dark');
    const nav=all('#navigation a[href^="#"]').filter(link=>link.hash.length>1);
    const steps=sections.map(()=>one('.progress').appendChild(document.createElement('i')));
    const clamp=n=>Math.max(0,Math.min(n,1));
    const contact=one('#contact'), notes=one('.about'), drawing=one('.hero-draft');
    const header=one('header');
    let previous=0;
    let lastEnd, docked=false;
    const studio=one('#make');
    let previousStudio;
    function followStudio(){
      if(!studio)return;
      const rect=studio.getBoundingClientRect();
      const top=rect.top+scrollY;
      const onRoute=location.hash==='#make'&&!one('dialog[open]');
      // Responsive sections above the studio can move by several screens.
      // Use the last settled visibility, not a stale hash after scrolling away.
      if(onRoute&&previousStudio?.reading&&Math.abs(top-previousStudio.top)>1){
        docked=false;
        window.scrollTo({top,behavior:'instant'});
      }
      const offset=top-scrollY;
      previousStudio={top,reading:onRoute&&offset<innerHeight*.34&&offset+rect.height>innerHeight*.65};
    }
    // Reduced motion and viewport changes alter both the length of the
    // approach and the height of earlier scenes. Keep an already settled
    // footer at the new end, without snapping normal scroll or stale hashes.
    function syncEnd(height){
      const end=document.scrollingElement.scrollHeight-height;
      if(docked && end!==lastEnd && scrollY>0 && Math.abs(end-scrollY)>1){
        window.scrollTo({top:end,behavior:'instant'});
      }
      lastEnd=end;
      docked=Math.abs(end-scrollY)<=1;
    }
    let queued=false;
    function update(){
      queued=false;
      const height=innerHeight;
      followStudio();
      syncEnd(height);
      const boxes=sections.map(section=>section.getBoundingClientRect());
      const roles=entries.map(entry=>entry.getBoundingClientRect());
      const edge=header.offsetTop+header.offsetHeight/2;
      const overDrawing=projectArt.some(el=>{
        const r=el.getBoundingClientRect();
        return r.width && r.top<=edge+32 && r.bottom>=edge-32;
      });
      // The logo also crosses horizontal tees when the tank or plant moves.
      // Give it an opaque backing before any of these runs enter its bounds.
      const overPipe=portLocations.some(el=>{
        const {top,bottom}=el.getBoundingClientRect();
        return bottom>top && top<=edge+60 && bottom>=edge-60;
      });
      header.classList.toggle('on-plan',overDrawing||overPipe);
      const dark=surfaces.some(el=>{
        const {top,bottom}=el.getBoundingClientRect();
        return top<=edge && bottom>edge;
      });
      one('header').classList.toggle('light',!dark);
      const active=sections[boxes.findIndex(box=>box.top<=height*.35&&box.bottom>height*.35)];
      steps.forEach((step,i)=>step.classList.toggle('on',sections[i]===active));
      for(const link of nav){
        if(link.hash==='#'+active?.id) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      }
      const progress=height<=530?0:clamp(scrollY/Math.max(1,hero.offsetHeight-height));
      const staticArt=reduced.matches||document.documentElement.classList.contains('still');
      hero.style.setProperty('--p',staticArt?0:progress);
      why.style.setProperty('--rise',reduced.matches?0:clamp(why.getBoundingClientRect().top/height));
      const still=staticArt;
      const about=notes.getBoundingClientRect();
      header.classList.toggle('transit',!still&&scrollY>previous&&scrollY>100&&scrollY<hero.offsetHeight-height);
      previous=scrollY;
      notes.style.setProperty('--written',still?1:clamp((height-about.top)/(.65*height)));
      contact.style.setProperty('--pull',still||docked?0:clamp((contact.getBoundingClientRect().bottom-height)/(.63*height)));
      backdrop.style.setProperty('--shift',still?0:Math.max(-1,Math.min(1,roles[0].top/height*.65)));
      drawing.style.opacity=still?1:1-.8*progress;
      // On narrow displays the captions move over the artwork. Darken the
      // background before they arrive, keeping the opening illustration bright.
      // Reserve the live text rectangles even while a role is entering/leaving,
      // including when a keyboard user expands a notebook.
      const frame=backdrop.getBoundingClientRect();
      if(frame.top<height && frame.bottom>0){
        const origin=backdrop.firstElementChild.getBoundingClientRect().top;
        const windows=roleText.map(node=>node.getBoundingClientRect()).filter(r=>r.bottom>origin-50&&r.top<origin+height+50);
        const mask=windows.map(r=>{
          const top=Math.round(r.top-origin),bottom=Math.round(r.bottom-origin);
          return 'linear-gradient(#000 '+(top-40)+'px,transparent '+(top-5)+'px,transparent '+(bottom+5)+'px,#000 '+(bottom+40)+'px)';
        });
        backdrop.style.setProperty('--copy-mask',mask.join(',')||'none');
      }
      const shade=clamp((.70-roles[0].top/height)/.35);
      backdrop.style.setProperty('--shade',reduced.matches ? 1 : shade);
      scenes.forEach((scene,i)=>{
        if(!i)return;
        const p=roles[i].top/height;
        scene.style.opacity=reduced.matches?Number(p<.5):clamp((.76-p)/.58);
      });
    }
    const schedule=()=>{if(!queued){queued=true;requestAnimationFrame(update);}};
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule);
    window.addEventListener('blueprintstate',schedule);
    reduced.addEventListener('change',schedule);
    window.addEventListener('pageshow',schedule);
    if(window.ResizeObserver)new ResizeObserver(schedule).observe(document.body);
    update();
    all('.archive').forEach(d=>d.ontoggle=()=>{
      if(!d.open)d.querySelector('video')?.pause();
      schedule();
    });
  }
  function initToolkit(){
    const kit=one('#toolkit');
    all('.tools summary').forEach((s,i)=>{
      // The previous unversioned HTML did not contain the category labels.
      if(!s.dataset.category){
        s.style.setProperty('--slot',i-2.5);
        s.style.setProperty('--y',(i-2.5)**2*.044);
      }
      s.dataset.category ||= ['Programming','Arrays','Formulation','CAD','Version control','Games'][i];
      s.onclick=e=>{if(s.parentElement.open)e.preventDefault();};
    });
    function fan(){
      const progress=1-kit.getBoundingClientRect().top/(innerHeight*.77);
      kit.style.setProperty('--fan',reduced.matches?1:Math.max(0,Math.min(1,progress)));
    }
    for(const type of ['scroll','resize','pageshow']) window.addEventListener(type,fan,{passive:true});
    reduced.addEventListener('change',fan);
    fan();
  }

  let restoreTile=()=>{};
  function initExplorer(){
    // Move through a circular arrangement of links. Dragging leaves vertical
    // touch scrolling to the browser, and arrow keys move focus to each destination.
    const atlas=one('.atlas'), tiles=all('.atlas a'), counter=one('.stepper span');
    let index=0, drag, moved=false;
    function arrange(offset=0){
      const count=tiles.length, narrow=innerWidth<=850;
      const step=innerWidth*(narrow?.585:.445);
      // Keep the tilted neighbours below the heading on shorter screens.
      const gap=atlas.clientHeight*(narrow ? (innerHeight<700 ? .17 : .31) : .30);
      tiles.forEach((tile,i)=>{
        const delta=(i-index+count*1.5)%count-count/2;
        const k=delta+offset;
        const y=-gap*Math.sin(Math.PI*k*.62);
        const horizontal=step*(k>.99?1+(k-1)*.04:k<-.99?-1+(k+1)*.04:k);
        const turn=Math.max(-42,Math.min(42,k*33));
        tile.style.transform='translate(-50%,-50%) translate3d('+horizontal+'px,'+y+'px,'+(-Math.abs(k)*95)+'px) rotateY('+turn+'deg) rotateX('+turn/3+'deg)';
        tile.style.visibility=Math.abs(k)>2.4?'hidden':'visible';
      });
    }
    function select(i){
      index=(i+tiles.length)%tiles.length;
      const label=Array.from(tiles[index].childNodes).find(n=>n.nodeType===Node.TEXT_NODE && n.textContent.trim());
      counter.textContent=(index+1)+' / '+tiles.length+' · '+(label?.textContent.trim() || 'Project');
      tiles.forEach((tile,j)=>tile.tabIndex=index===j?0:-1);
      arrange();
      atlas.dispatchEvent(new Event('explorerchange',{bubbles:true}));
    }
    select(0);
    atlas.classList.add('ready');
    arrange();
    restoreTile=tile=>select(tiles.indexOf(tile));
    counter.textContent='Drag to explore';
    all('.stepper button').forEach((btn,i)=>btn.onclick=()=>select(index+(i?1:-1)));
    window.addEventListener('resize',()=>arrange());
    atlas.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();select(index+(e.key==='ArrowRight'?1:-1));tiles[index].focus({preventScroll:true});
    });
    atlas.addEventListener('dragstart',e=>e.preventDefault());
    atlas.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      moved=false;drag={start:e.clientX,id:e.pointerId};
    };
    atlas.onpointermove=e=>{
      if(!drag || drag.id!==e.pointerId)return;
      const x=e.clientX-drag.start;
      if(Math.abs(x)<7&&!moved)return;
      atlas.setPointerCapture(e.pointerId);
      moved=true;
      atlas.classList.add('dragging');
      arrange(Math.max(-1,Math.min(1,x/(innerWidth*.47))));
    };
    function drop(e){
      if(!drag || drag.id!==e.pointerId)return;
      atlas.classList.remove('dragging');
      const dx=e.clientX-drag.start;
      if(moved)select(index-(e.type==='pointerup' && Math.abs(dx)>34?Math.sign(dx):0));
      drag=undefined;
    }
    window.addEventListener('pointerup',drop);
    atlas.onpointercancel=drop;
    // Touch begins with implicit capture on the link. Its lost event
    // bubbles when the atlas takes over and must not end that swipe.
    atlas.onlostpointercapture=e=>{if(e.target===atlas)drop(e)};
    atlas.addEventListener('click',e=>{
      const tile=e.target.closest('a');
      if(tile && (moved&&e.detail || tile!==tiles[index])){
        e.preventDefault();e.stopPropagation();
        if(!moved || !e.detail)select(tiles.indexOf(tile));
      }
    },true);
  }
  function initReader(){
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
    let lastTurn=0;
    body.addEventListener('wheel',e=>{
      if(innerWidth<=850||e.ctrlKey||Math.abs(e.deltaY)<=Math.abs(e.deltaX))return;
      const panel=e.target.closest('article');
      if(panel && (e.deltaY>0 ? panel.scrollTop+panel.clientHeight<panel.scrollHeight-1 : panel.scrollTop>0))return;
      e.preventDefault();
      if(Math.abs(e.deltaY)>3 && (!lastTurn || performance.now()-lastTurn>470)){
        move(Math.sign(e.deltaY));lastTurn=performance.now();
      }
    },{passive:false});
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
        'Four oil shares for 500 g of oils. The cost columns contain unit and lookup errors.';
      preview.width=shop?591:3074;
      preview.height=shop?439:722;
      preview.loading='eager';
      one('#image-credit').textContent=shop?'Upgrade shop · CHE 120 team presentation':'CHE 180 team · Original worksheet. Cost columns contain errors.';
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
    const shortcuts = all('.tools a,.atlas a,.interests a,.lab-links a');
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
          showCalculator(hash==='#lab');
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
      const source=shortcuts[history.state?.shortcut] || shortcuts.find(a=>a.closest('section').id===origin && a.dataset.study===d.id);
      if(source?.closest('details'))source.closest('details').open=true;
      if(source?.closest('.atlas'))restoreTile(source);
      trigger=source || d.querySelector('summary');
      if (!history.state?.portfolioReader) {
        d.scrollIntoView({block:'center',behavior:'instant'});
      }
      back.textContent='← Back to '+(source ? origin==='journey'?'about':origin : 'projects');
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
      reader.scrollTop=body.scrollTop=0;
      back.focus({preventScroll:true});
      paginate();
      if(media && imageLink){
        imageLink.scrollIntoView({behavior:'instant',block:'center',inline:'center'});
        displayImage(imageLink);
      }
    }
    function visit(d,origin,opener){
      restoreMode=history.scrollRestoration;
      history.scrollRestoration='manual';
      history.replaceState({portfolioReturn:{origin,y:scrollY,width:innerWidth}},'','#'+origin);
      history.pushState({portfolioReader:true,origin,shortcut:shortcuts.indexOf(opener)},'','#case/'+d.id);
      syncReader();
    }
    // Close the modal before landing on the calculator. Keep the case in
    // history so the browser Back button still returns to the study.
    reader.addEventListener('click',e=>{
      if(!e.target.closest('a.open-lab')||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
      e.stopPropagation();
      e.preventDefault();
      history.pushState(null,'','#lab');
      syncReader();
    });
    reader.oncancel=e=>{e.preventDefault();returnFromCase();};
    back.onclick=returnFromCase;
    window.addEventListener('resize',paginate);
    window.addEventListener('popstate',syncReader);
    studies.forEach(d=>{
      const summary=d.querySelector('summary');
      summary.setAttribute('aria-haspopup','dialog');
      const label=summary.querySelector('span');
      const img=d.querySelector('img');
      const title=label.textContent, split=Math.ceil(title.split(' ')[0].length/2);
      summary.setAttribute('aria-label',title);
      const thumb=img.cloneNode();
      thumb.className='thumb';
      thumb.alt='';
      label.replaceChildren(title.slice(0,split),thumb,title.slice(split));
      summary.onclick=e=>{e.preventDefault();visit(d,'projects');};
      shortcuts.filter(a=>a.hash==='#'+d.id).forEach(a=>{
        a.href='#case/'+d.id;
        a.dataset.study=d.id;
        a.onclick=e=>{
          if(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)return;
          e.preventDefault();visit(d,a.closest('section').id,a);
        };
      });
    });
    if(current()){
      restoreMode='auto';
      syncReader();
    } else if(location.hash) {
      window.addEventListener('pageshow',()=>{ if(!reader.open)syncReader(); },{once:true});
    }
  }
  start('menu',initMenu);
  start('toolkit',initToolkit);
  start('project explorer',initExplorer);
  start('case reader',initReader);
  start('scroll scenes',initScenes);
})();
