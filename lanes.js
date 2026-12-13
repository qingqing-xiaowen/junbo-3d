(async () => {
  'use strict';
  const $ = id => document.getElementById(id);
  const params=new URLSearchParams(location.search);
  const meter=$('cadence'),toggle=$('meter-toggle');
  let measuredSince=0,measuredFrames=0,previousFrame=0;
  function showMeter(on){
    meter.hidden=!on;toggle.checked=on;
    measuredSince=previousFrame=measuredFrames=0;
    if(on){
      meter.textContent='等待渲染';
      walker?.requestFrame();
    }
  }
  toggle.addEventListener('change',()=>showMeter(toggle.checked));
  function measureFrame(t,w,h,active){
    if(meter.hidden)return;
    if(!active){
      meter.textContent='静止  ·  '+w+'×'+h;
      previousFrame=measuredSince=measuredFrames=0;
      return;
    }
    if(!previousFrame || t-previousFrame>800){
      measuredSince=t;measuredFrames=0;
    }else measuredFrames++;
    previousFrame=t;
    const span=t-measuredSince;
    if(span<1000||!measuredFrames)return;
    const dt=span/measuredFrames;
    meter.textContent=Math.round(1000/dt)+' FPS  ·  '+dt.toFixed(1)+' ms  ·  '+w+'×'+h;
    measuredSince=t;measuredFrames=0;
  }
  document.addEventListener('visibilitychange',()=>{previousFrame=0;});
  const houses = {
    editorial:['格物书局','#7f543c'], creative:['奇巧工坊','#59776a'],
    literature:['槐荫书屋','#746e49'], workflow:['百工器作','#496978'],
    video:['光影戏院','#96493d'], growth:['百业商行','#8d662d']
  };
  const rooms = window.LANES.map(room => {
    const [house,color] = houses[room.id] || [room.title,'#755e4d'];
    return {...room,house,color};
  });
  const order = Object.keys(houses);
  const sorted = [...rooms].sort((a,b) => order.indexOf(a.id)-order.indexOf(b.id));
  const works = new Map(rooms.flatMap(room => room.works.map(work => [work.id,{room,work}])));
  const roomById = new Map(rooms.map(room => [room.id,room]));
  const originalSites = window.LANE_ORIGINALS || {};
  const modal = {directory:$('directory'),reader:$('reader'),help:$('help')};
  let walker = null, currentRoom = null, target = null, mode = 'walk';
  showMeter(params.get('stats')==='1');
  let selected = null, readingTab = 'work', lastFocus = null, returnDirectory = false;
  let mapTimer = null, geometry = null, joystickId = null;
  const stops = new Map();
  const n = (tag, cls, text) => {
    const node = document.createElement(tag);
    if(cls) node.className = cls;
    if(text != null) node.textContent = text;
    return node;
  };
  const safeURL = value => {
    if(!value || typeof value !== 'string') return null;
    try {
      const url = new URL(value,location.href);
      return /^(https?:|file:)$/.test(url.protocol) ? url.href : null;
    } catch {return null;}
  };
  const imageSrc = path => window.LANE_ASSETS?.[path] || path;
  function link(label,url) {
    const a=n('a','',label); a.href=safeURL(url)||'#'; a.target='_blank'; a.rel='noopener'; return a;
  }
  function button(label,cls,fn) {
    const b=n('button',cls,label); b.type='button'; b.addEventListener('click',fn);return b;
  }
  function status(text) {$('announce').textContent=text}
  function setRoom(id) {
    currentRoom=roomById.get(id) || null;
    document.body.classList.toggle('in-room',Boolean(currentRoom));
    $('place-title').textContent=mode==='map'?'街区鸟瞰':(currentRoom?.house || '街区入口');
    const touch=matchMedia('(pointer:coarse)').matches;
    $('controls-hint').textContent=touch
      ? mode==='map'?'点屋顶进馆':currentRoom?'点展品看原作':'点建筑进馆 · 滑动环视'
      : mode==='map'?'点屋顶进馆　·　点小地图返回':currentRoom?'点击展品查看原作　·　拖动环视':'点击建筑进入　·　WASD 行走　·　拖动环视';
    $('exit-room').hidden=!currentRoom || mode==='map';
    updateClassicLink();
    for(const [key,b] of stops) b.setAttribute('aria-pressed',String(key===id && mode==='walk'));
  }
  function setMode(value) {
    mode=value;
    document.body.classList.toggle('map-mode',mode==='map');
    $('mode-label').textContent=mode==='map'?'导览图':'第一人称';
    $('map-text').textContent=mode==='map'?'返回步行 ↙':'鸟瞰街区 ↗';
    $('plan-button').setAttribute('aria-label',mode==='map'?'返回步行视角':'鸟瞰整个街区');
    setRoom(currentRoom?.id);
  }
  function setTarget(spot) {
    target=spot && works.has(spot.workId)?spot:null;
    $('interact').hidden=!target || mode==='map';
    document.body.classList.toggle('at-work',!$('interact').hidden);
    if(target){
      const action={editorial:'阅读',literature:'阅读',video:'放映',creative:'体验',growth:'查看',workflow:'查看'};
      $('target-name').textContent=works.get(target.workId).work.title;
      $('interact').querySelector('b').textContent=(action[target.roomId]||'打开')+' ↗';
    }
    updateClassicLink();
  }
  function updateClassicLink() {
    const work=mode==='walk' && target?.roomId===currentRoom?.id && target?.workId;
    $('classic').href=work?'classic/index.html#work/'+encodeURIComponent(work):'classic/index.html';
  }
  function goRoom(room) {
    closeTools();
    if(walker) {
      walker.goRoom(room.id);
      status('已抵达'+room.house);
      $('world').querySelector('canvas')?.focus({preventScroll:true});
    } else {
      openDirectory(room.house);
    }
  }
  function renderStops() {
    for(const room of sorted) {
      const b=button('','stop',()=>goRoom(room));
      b.setAttribute('aria-label','前往'+room.house+' · '+room.title);
      b.style.setProperty('--tone',room.color); b.setAttribute('aria-pressed','false');

      const badge=n('span','numeral',String(order.indexOf(room.id)+1).padStart(2,'0'));
      badge.setAttribute('aria-hidden','true');
      b.append(badge,n('strong','',room.house),n('small','',room.title+' · '+room.works.length+' 件'));
      stops.set(room.id,b);$('stops').append(b);
    }
    $('total').textContent=works.size;
  }
  function freeze() {clearStick();walker?.pause();}
  function openModal(dialog) {
    closeTools();
    if(!Object.values(modal).some(d=>d.open)) lastFocus=document.activeElement;
    freeze();
    if(!dialog.open) dialog.showModal();
  }
  // The desktop index and the compact selector share one filter value.
  const roomFilter=$('room-select'),roomFilters=$('room-filters');
  for(const room of [null,...sorted]){
    const id=room?.id||'', name=room?.house||'所有展馆';
    const option=n('option','',name);option.value=id;roomFilter.append(option);
    const b=button('','room-filter',()=>{roomFilter.value=id;renderDirectory();});
    b.dataset.room=id;
    b.setAttribute('aria-controls','directory-list');
    const tag=n('span','filter-number',room?String(order.indexOf(id)+1).padStart(2,'0'):'');
    tag.setAttribute('aria-hidden','true');
    b.append(tag,n('span','',name),n('small','',room?.works.length??works.size));
    roomFilters.append(b);
  }
  roomFilter.addEventListener('change',renderDirectory);
  function renderDirectory() {
    const query=$('search').value.trim().toLocaleLowerCase();
    const list=$('directory-list');list.replaceChildren();
    for(const b of roomFilters.children)b.setAttribute('aria-pressed',String(roomFilter.value===b.dataset.room));
    let count=0;
    for(const room of sorted) {
      if(roomFilter.value&&roomFilter.value!==room.id)continue;
      const matches=room.works.filter(work => [work.title,work.summary,work.role,work.year,room.house,room.title].join(' ').toLocaleLowerCase().includes(query));
      if(!matches.length) continue;
      count+=matches.length;
      const head=n('div','group-head');head.append(n('h3','',room.house),n('small','',room.title+' · '+matches.length+' 件'));list.append(head);
      for(const work of matches) {
        const row=n('div','item'),img=n('img');
        const image=room.id==='editorial'&&work.reading?.find(b=>b.type==='image'&&b.src?.endsWith('.webp'));
        img.src=imageSrc(image?.src||work.image);img.alt='';img.loading='lazy';
        const open=button('','item-main',()=>openWork(room.id,work.id,true));
        open.setAttribute('aria-label',work.title);
        open.title='查看原作 · '+work.title;
        const caption=n('span','item-caption');
        caption.append(n('strong','',work.title),n('small','',[work.year,work.role].filter(Boolean).join(' · ')));
        open.append(img,caption);row.append(open);
        if(walker) {
          const travel=button('走到展品 →','travel',()=>{
            modal.directory.close();walker.goWork(room.id,work.id);status('已来到'+work.title+'展位');
            requestAnimationFrame(()=>$('world').querySelector('canvas')?.focus({preventScroll:true}));
          });
          travel.setAttribute('aria-label','走到展品 · '+work.title);
          row.append(travel);
        }
        list.append(row);
      }
    }
    $('match-count').textContent=count+' 件';
    if(!count){
      const empty=n('div','directory-empty');
      empty.append(n('p','','没有找到匹配的作品。'),button('查看全部作品','',()=>{
        roomFilter.value='';$('search').value='';renderDirectory();focusDirectory();
      }));
      list.append(empty);
    }
    list.scrollTop=0;
  }
  function focusDirectory() {
    const initial=matchMedia('(pointer:coarse)').matches?modal.directory.querySelector('.close'):$('search');
    initial.focus({preventScroll:true});
  }
  function openDirectory(query='') {
    roomFilter.value='';$('search').value=query;renderDirectory();openModal(modal.directory);
    focusDirectory();
  }
  function figure(src,caption) {
    const fig=n('figure'),img=n('img');img.alt=caption||'作品原图';img.src=imageSrc(src);img.loading='lazy';
    const zoom=button('','zoom-image',()=>{
      const state=fig.classList.toggle('expanded');zoom.setAttribute('aria-expanded',String(state));
      zoom.title=state?'适应宽度':'按原尺寸查看';
    });
    zoom.setAttribute('aria-label','切换原图尺寸 · '+(caption||'作品图片'));zoom.setAttribute('aria-expanded','false');zoom.title='按原尺寸查看';zoom.append(img);
    fig.append(zoom);if(caption)fig.append(n('figcaption','',caption));return fig;
  }
  function videoPlayer(src,label) {
    const wrap=n('div');const video=n('video','film');
    video.controls=true;video.playsInline=true;video.preload='metadata';video.src=src;video.setAttribute('aria-label',label);
    wrap.append(video);
    video.addEventListener('error',()=>{const note=n('p','notice','此视频需要联网播放。');note.append(' ',link('打开原视频 ↗',src));wrap.append(note);},{once:true});
    return wrap;
  }
  function originalFrame(work) {
    const descriptor=originalSites[work.id];
    const live=safeURL(descriptor?.url||work.url);
    const src=descriptor?.src||live;
    const frame=n('iframe','original-frame');
    frame.title=work.title+' · 原作品';
    frame.allow='fullscreen; autoplay; clipboard-write'+(work.id==='liquid-silk-rose'?'; camera':'');
    frame.src=safeURL(src)||live;
    return frame;
  }
  function mediaSource(item) {return item.local ? imageSrc(item.local) : item.url;}
  function showOriginal(room,work) {
    const content=$('work-content');
    if(room.id==='creative') {
      content.classList.add('frame');
      content.append(originalFrame(work));
      return;
    }
    const media=work.media||[];
    const film=room.id==='video' && media.find(item=>item.type==='video');
    if(film) content.append(videoPlayer(mediaSource(film),film.label||work.title));
    const article=n('article','reading');
    const body=Array.isArray(work.body)?work.body:(work.body?[work.body]:[]);
    const blocks=work.reading||[], seen=new Set();
    if(!blocks.length || film) {
      article.append(n('p','byline',[work.year,work.role].filter(Boolean).join(' · ')));
      for(const line of body.length?body:[work.summary]) if(line)article.append(n('p','',line));
    }
    for(const block of blocks) {
      const src=block.src||block.url;
      if(block.type==='image' && src) {article.append(figure(src,block.caption||block.text||''));seen.add(src);}
      else if(block.type==='video' && src) {article.append(videoPlayer(src,block.caption||work.title));seen.add(src);}
      else if(block.text) article.append(n(block.type==='heading'?'h3':'p','',block.text));
    }
    for(const item of media) {
      if(item===film || seen.has(item.local)||seen.has(item.url)) continue;
      if(item.type==='image') article.append(figure(mediaSource(item),item.label||work.title));
      if(item.type==='video') article.append(videoPlayer(mediaSource(item),item.label||work.title));
    }
    content.append(article);
  }
  function showInfo(work) {
    const article=n('article','reading work-notes'),notes=n('div','work-notes-copy');
    const cover=n('img','reader-cover');cover.src=imageSrc(work.image);cover.alt=work.title+'封面';
    article.append(cover,notes);
    notes.append(n('p','byline',[work.year,work.role].filter(Boolean).join(' · ')));
    if(work.summary)notes.append(n('p','summary',work.summary));
    const paragraphs=Array.isArray(work.body)?work.body:[work.body];
    for(const line of paragraphs)if(line && line!==work.summary)notes.append(n('p','',line));
    const links=work.media||[];
    for(const item of links){if(item.url) {const p=n('p');p.append(link((item.label||'原作资料')+' ↗',item.url));notes.append(p);}}
    if(work.sourceUrl) {const p=n('p');p.append(link('查看原作品集中的展签 ↗',work.sourceUrl));notes.append(p);}
    $('work-content').append(article);
  }
  function renderReader() {
    const {room,work}=selected;
    const pos=room.works.findIndex(it=>it.id===work.id);
    $('work-location').textContent=String(order.indexOf(room.id)+1).padStart(2,'0')+'　'+room.house+'　/　'+room.title;
    $('work-title').textContent=work.title;
    $('classic-work').href='classic/index.html#work/'+encodeURIComponent(work.id);
    $('work-tab').textContent=({book:'读原文',film:'放映',gallery:'体验原作',lab:'看工具',show:'看案例'})[room.kind]||'看原作';
    $('ordinal').textContent='本馆 '+(pos+1)+' / '+room.works.length;
    $('source-link').href=safeURL(work.url||work.sourceUrl)||'https://junbowang-hub.github.io/junbo-portfolio/tutorial/';
    const content=$('work-content');
    $('work-tab').setAttribute('aria-pressed',String(readingTab==='work'));
    $('info-tab').setAttribute('aria-pressed',String(readingTab==='info'));
    // Keep a static article in place while checking its credits. Close active media.
    const paper=content.dataset.work===work.id&&content.querySelector('.reading:not(.work-notes)');
    if(paper&&!content.querySelector('iframe,video')){
      if(readingTab==='info'){
        paper.dataset.position=content.scrollTop;paper.hidden=true;showInfo(work);content.scrollTop=0;
      }else{
        content.querySelector('.work-notes')?.remove();paper.hidden=false;content.scrollTop=Number(paper.dataset.position)||0;
      }
      return;
    }
    content.dataset.work=work.id;content.replaceChildren();content.classList.remove('frame');
    if(readingTab==='work')showOriginal(room,work);else showInfo(work);
    content.scrollTop=0;
  }
  function openWork(roomId,workId,fromDirectory=false) {
    const found=works.get(workId);if(!found || found.room.id!==roomId)return;
    selected=found;readingTab='work';returnDirectory=fromDirectory;
    openModal(modal.reader);renderReader();modal.reader.querySelector('.close').focus({preventScroll:true});
  }
  function stepWork(delta) {
    const {room,work}=selected;const index=room.works.findIndex(w=>w.id===work.id);
    selected=works.get(room.works[(index+delta+room.works.length)%room.works.length].id);readingTab='work';renderReader();
  }
  function clearStick() {
    joystickId=null;$('knob').style.transform='';walker?.setMove(0,0);
  }
  function stickMove(e) {
    if(joystickId!==e.pointerId)return;
    const r=$('joystick').getBoundingClientRect(),limit=r.width*.34;
    const dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;
    const scale=Math.max(1,Math.hypot(dx,dy)/limit);
    $('knob').style.transform='translate('+dx/scale+'px,'+dy/scale+'px)';
    walker?.setMove(dx/scale/limit,-dy/scale/limit);
  }
  $('joystick').addEventListener('pointerdown',e=>{
    if(joystickId!==null)return; e.preventDefault();joystickId=e.pointerId;
    $('joystick').setPointerCapture(e.pointerId);stickMove(e);
  });
  $('joystick').addEventListener('pointermove',stickMove);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])$('joystick').addEventListener(type,e=>{if(joystickId===e.pointerId)clearStick();});
  function drawPlan() {
    if(!walker||!geometry||document.hidden)return;
    const canvas=$('minimap'),pose=walker.pose();
    document.body.classList.toggle('away',Math.hypot(pose.x-geometry.spawn.x,pose.z-geometry.spawn.z)>.12 || Math.abs(pose.yaw-(geometry.spawn.yaw||0))>.12 || Math.abs(pose.pitch-(geometry.spawn.pitch||0))>.12);
    const poseKey=[pose.x.toFixed(2),pose.z.toFixed(2),pose.yaw.toFixed(2),currentRoom?.id,mode].join('/');
    if(canvas.dataset.pose===poseKey)return;
    canvas.dataset.pose=poseKey;
    const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
    const box=geometry.bounds,rangeX=box.maxX-box.minX,rangeZ=box.maxZ-box.minZ;
    const factor=Math.min((W-14)/rangeX,(H-10)/rangeZ);
    const px=x=>(W-rangeX*factor)/2+(x-box.minX)*factor;
    const pz=z=>(H-rangeZ*factor)/2+(z-box.minZ)*factor;
    ctx.clearRect(0,0,W,H);
    const water=geometry.water;
    function stamp(x1,z1,x2,z2,ink){
      ctx.fillStyle=ink;ctx.fillRect(px(x1),pz(z1),px(x2)-px(x1),pz(z2)-pz(z1));
    }
    if(water){
      stamp(water.west,water.min,water.east,water.max,'#77aeae');
      for(const [mid,h] of water.bridges)stamp(water.west-1,mid-h,water.east+1,mid+h,'#ccb692');
      stamp(-14,-26.7,15,-26.09,'#8dacae');
    }
    for(const r of geometry.rooms){
      const b=r.inside,on=r.id===currentRoom?.id,sgn=Math.sign(r.door.x);
      stamp(b.minX,b.minZ,b.maxX,b.maxZ,on?'#ecba71':'#ede1cb94');
      const lx=px(r.door.x)+sgn*39;
      ctx.textAlign=sgn>0?'left':'right';ctx.textBaseline='middle';ctx.font='500 23px "Microsoft YaHei",sans-serif';
      ctx.fillStyle=on?'#f8d698':'#f3efe6';ctx.fillText(roomById.get(r.id).house.slice(0,2),lx,pz(r.door.z));
      ctx.fillStyle='#fff4d6';ctx.beginPath();ctx.arc(px(r.door.x),pz(r.door.z),2.38,0,2*Math.PI);ctx.fill();
    }
    ctx.save();ctx.translate(px(pose.x),pz(pose.z));ctx.rotate(-pose.yaw);
    ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(7.7,6.4);ctx.lineTo(0,4);ctx.lineTo(-7.7,6.4);ctx.closePath();
    ctx.strokeStyle='#1b2830';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#ffc06c';ctx.fill();ctx.restore();
  }
  function useDirectory() {
    setImmersive(false);
    walker=null;document.body.classList.add('unavailable');$('load').hidden=false;
    $('load').textContent='当前设备无法绘制三维场景。选择下方展馆或「全部作品」即可查看原作。';
    $('mode-label').textContent='图文导览';$('place-title').textContent='街区入口';
    $('controls-hint').textContent='选择馆名查看本馆作品';
    $('stage').style.backgroundImage='url("assets/street-view.webp")';
  }
  for(const dialog of Object.values(modal)) {
    dialog.querySelector('.close').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('close',()=>{
      if(dialog===modal.reader){setExpanded(false);$('work-content').replaceChildren();selected=null;}
      if(Object.values(modal).some(d=>d.open)){
        // The native dialog restores the selected item's focus. Only take
        // over when a WebGL reset rebuilt the list behind the reader.
        if(dialog===modal.reader && returnDirectory && !modal.directory.contains(document.activeElement))focusDirectory();
        return;
      }
      returnDirectory=false;walker?.resume();lastFocus?.focus?.({preventScroll:true});
    });
  }
  $('quick-start').addEventListener('click',()=>openDirectory());
  $('directory-button').addEventListener('click',()=>openDirectory());$('search').addEventListener('input',renderDirectory);
  $('previous').addEventListener('click',()=>stepWork(-1));$('next').addEventListener('click',()=>stepWork(1));
  // Preserve a running app, its form values and playback position on resize.
  // Native dialog cancellation first restores the original viewing controls.
  function setExpanded(on){
    modal.reader.classList.toggle('expanded',on);
    $('expand-work').setAttribute('aria-expanded',String(on));
    $('expand-work').querySelector('span').textContent=on?'收起':'展开';
  }
  $('expand-work').addEventListener('click',()=>setExpanded(!modal.reader.classList.contains('expanded')));
  modal.reader.addEventListener('cancel',event=>{
    if(!modal.reader.classList.contains('expanded'))return;
    event.preventDefault();setExpanded(false);$('expand-work').focus({preventScroll:true});
  });
  $('work-tab').addEventListener('click',()=>{if(readingTab!=='work'){readingTab='work';renderReader();}});
  $('info-tab').addEventListener('click',()=>{if(readingTab!=='info'){readingTab='info';renderReader();}});
  $('interact').addEventListener('click',()=>walker?.interact());
  $('help-open').addEventListener('click',()=>openModal(modal.help));$('home').addEventListener('click',()=>walker?.home());
  $('exit-room').addEventListener('click',()=>walker?.exitRoom());
  $('route').addEventListener('click',()=>walker?.cancelRoute());
  function showRoute(name) {
    $('route').hidden=!name;
    if(name)$('route').replaceChildren(n('span','','正走向'+name),n('b','','停止'));
  }
  function renderMapLabels(points) {
    const holder=$('map-labels');holder.replaceChildren();
    for(const p of points) {
      const room=roomById.get(p.id);
      const b=button(room.house,'map-label',()=>goRoom(room));
      b.dataset.number=String(order.indexOf(room.id)+1).padStart(2,'0');
      b.style.left=p.left+'%';b.style.top=p.top+'%';
      holder.append(b);
    }
  }

  function closeTools(){
    $('tools-open').setAttribute('aria-expanded','false');
    document.body.classList.remove('show-tools');
  }
  function setImmersive(active){
    closeTools();$('show-ui').hidden=!active;
    document.body.classList.toggle('immersive',active);
    $('world').querySelector('canvas')?.focus({preventScroll:true});
  }
  $('hide-ui').addEventListener('click',()=>setImmersive(true));
  $('show-ui').addEventListener('click',()=>setImmersive(false));
  $('tools-open').addEventListener('click',()=>{
    const open=document.body.classList.toggle('show-tools');
    $('tools-open').setAttribute('aria-expanded',String(open));
  });
  document.addEventListener('pointerdown',event=>{
    if(!event.target.closest('#view-tools,#tools-open'))closeTools();
  });
  document.addEventListener('keydown',event=>{
    if(event.repeat||event.altKey||event.ctrlKey||event.metaKey||document.querySelector('dialog[open]')||event.target.closest('input,textarea,[contenteditable=true]'))return;
    if(event.code==='Escape'){
      if(document.body.classList.contains('immersive'))setImmersive(false);
      else closeTools();
    }
    if(event.code==='KeyF'&&walker&&!event.target.closest('select')){
      event.preventDefault();showMeter(meter.hidden);
    }
    if(event.code==='KeyH'&&walker&&mode==='walk'&&!event.target.closest('select'))setImmersive($('show-ui').hidden);
  });
  let animateStreet=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  function syncMotion(){
    $('motion').textContent=animateStreet?'暂停动态':'继续动态';
    $('motion').setAttribute('aria-pressed',String(animateStreet));
  }
  syncMotion();
  $('motion').addEventListener('click',()=>{
    animateStreet=!animateStreet;walker?.setMotion(animateStreet);syncMotion();
  });
  let isNight=true;
  $('daylight').addEventListener('click',()=>{
    isNight=!isNight;
    walker?.setNight(isNight);
    $('daylight').textContent=isNight?'白天':'夜晚';
    $('daylight').setAttribute('aria-label',isNight?'切换到白天':'切换到夜晚');
    document.body.classList.toggle('daytime',!isNight);
  });
  $('freelook').hidden=!HTMLElement.prototype.requestPointerLock;
  $('freelook').addEventListener('click',async()=>{
    try {await $('world').querySelector('canvas').requestPointerLock();}
    catch { $('controls-hint').textContent='浏览器限制了鼠标锁定，可按住画面拖动转头'; }
  });
  $('fullscreen').hidden=!document.fullscreenEnabled;
  $('fullscreen').addEventListener('click',async()=>{
    try {
      if (document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { $('fullscreen').hidden=true; }
  });
  document.addEventListener('fullscreenchange',()=>{
    $('fullscreen').textContent=document.fullscreenElement?'退出全屏':'全屏';
    document.body.classList.toggle('cinema',Boolean(document.fullscreenElement));
  });
  $('plan-button').addEventListener('click',()=>mode==='walk'?walker?.map():walker?.walk());
  window.addEventListener('blur',clearStick);
  renderStops();
  try {
    if(window.loadExhibition)await window.loadExhibition();
    document.body.classList.remove('loading-3d');
    walker=window.mountLaneWalker($('world'),rooms,{

      onFrame:measureFrame,onRoom:setRoom,onTarget:setTarget,onOpen:openWork,onMode:setMode,onRoute:showRoute,
      onLabels:renderMapLabels,
      onLook:locked=>{
        document.body.classList.toggle('locked',locked);
        if(locked)$('controls-hint').textContent='移动鼠标环视　·　E 打开　·　Esc 释放鼠标';
        else setRoom(currentRoom?.id);
      },
      onReady:()=>{$('load').hidden=true;}
    });
    if(!isNight)walker.setNight(false);
    if(Object.values(modal).some(d=>d.open))freeze();
    geometry=walker.layout();drawPlan();mapTimer=setInterval(drawPlan,180);
    // A temporary GPU reset should keep the visitor's pose and any reader
    // open. The permanent no-WebGL fallback still works without a walker.
    const mounted=walker, surface=$('world').querySelector('canvas');
    surface.addEventListener('webglcontextlost',()=>{
      if(!walker)return;
      clearInterval(mapTimer);freeze();useDirectory();
      $('load').textContent='正在恢复三维画面。等待时可以从下方展馆或「全部作品」查看原作。';
      if(modal.directory.open)renderDirectory();
    });
    surface.addEventListener('webglcontextrestored',()=>{
      if(walker)return;
      walker=mounted;previousFrame=0;
      document.body.classList.remove('unavailable');
      $('stage').style.removeProperty('background-image');$('load').hidden=true;
      setMode(mode);drawPlan();mapTimer=setInterval(drawPlan,180);
      if(modal.directory.open)renderDirectory();
      if(!Object.values(modal).some(d=>d.open))walker.resume();
    });
  } catch(error) {document.body.classList.remove('loading-3d');console.warn('三维模式未能启动。',error);useDirectory();}
  window.mountQuayAudio?.($('sound'),()=>walker?.pose());
  const quality=$('quality');
  try {
    const saved=localStorage.getItem('huaili.quality');
    if(['auto','fast','high','fine'].includes(saved))quality.value=saved;
  }catch{}
  if(['auto','high','fast','fine'].includes(params.get('quality')))quality.value=params.get('quality');
  walker?.setQuality(quality.value);
  quality.addEventListener('change',()=>{
    walker?.setQuality(quality.value);
    try{localStorage.setItem('huaili.quality',quality.value)}catch{}
    $('world').querySelector('canvas')?.focus({preventScroll:true});
  });
  const start=params.get('work');
  if(roomById.has(params.get('view'))&&!works.has(start))walker?.goRoom(params.get('view'));
  if(params.get('view')==='pool'&&!works.has(start))walker?.pool();
  if(params.get('view')==='trees'&&!works.has(start))walker?.trees();
  if(works.has(start)&&!Object.values(modal).some(d=>d.open)) {
    const {room,work}=works.get(start);
    if(walker)walker.goWork(room.id,work.id);
    else openWork(room.id,work.id);
  }
})();
