"use strict";
function familyPlayer(getPlayer,info) {
  // Keep the panel separate from the site's player. React can replace the
  // entire bar on navigation without resetting the form or the open panel.
  const launcher = document.createElement("div");
  const host = document.createElement("div");
  const top = 2147483600;
  launcher.id = "family-music-button";
  host.id = "family-music-panel";
  const shield = launcher.attachShadow({mode:"closed"});
  const view = host.attachShadow({mode:"closed"});
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(familyTemplate.css + `
    .panel {box-sizing:border-box;width:100%;max-height:var(--room,560px);
      padding:16px;border:0;border-radius:24px;overscroll-behavior:contain;
      color-scheme:light;scrollbar-width:thin;box-shadow:0 12px 36px #00163038,0 3px 8px #0001}
    .panel.dark {color-scheme:dark}
    .panel.mini {padding:12px}
    .panel.movable header {cursor:grab;user-select:none;touch-action:none}
    .panel.movable header:active {cursor:grabbing}
    .panel.movable header:before {content:"⠿";font-size:18px;opacity:.65}
    .panel.movable header {gap:7px}
    .tools {margin:10px 0}
    main {padding:10px 12px}
    #list {max-height:200px;overflow:auto}
    #recent {max-height:135px}
    h1 {font-size:18px}
    button {transition:background .15s ease}
    @media(max-width:365px){.panel{padding:10px}h1{font-size:16px}header{gap:7px}}
    #dock {font:18px/1 "Segoe UI Symbol",sans-serif;width:30px;height:30px;padding:0}
    .panel.docked {display:grid;grid-template-columns:176px 1fr 1fr auto;
      grid-template-rows:1fr;align-items:center;gap:18px;padding:14px 18px;
      position:relative;border-radius:32px;overflow:hidden;height:108px;
      box-shadow:0 10px 32px #06153033,0 2px 6px #00123718}
    .panel.docked.short {border-radius:26px}
    .panel.docked section,.panel.docked.mini #history {border-color:var(--line)}
    .panel.docked .tools button {width:33px;height:33px;display:grid;place-items:center}
    .panel.docked.dense #theme {display:none}
    .panel.docked .tools :is(#theme,#hide,#dock) {font-size:0}
    .panel.docked .tools svg {display:block;width:17px;height:17px}
    .panel:not(.docked) .tools svg.glass-icon {display:none}
    .panel.docked:not(.dense) .row button {padding:8px 13px}
    .panel.docked button:active {transform:scale(.94)}
    .panel.docked label span {box-shadow:inset 0 1px 4px #07111f45}
    .panel.docked label span:before {background:linear-gradient(#fff,#eaf1f5);box-shadow:0 1px 4px #00112952}
    .panel.docked.dark input:checked+span {background:linear-gradient(#ffeb8c,#ffcd1b)}
    .panel.docked.dark input:checked+span:before {background:linear-gradient(#393b3e,#0b1115)}
    .panel ~ .edge:after {opacity:0}
    :host(:hover) .panel ~ .edge:after,.panel ~ .edge:active:after {opacity:.55}
    @media(prefers-reduced-motion:reduce){.panel button {transition:none}}
    .docked :is(details,footer,#detail,.brand,header>svg,#pin,#compact) {display:none!important}
    .docked header,.docked main {grid-column:1;grid-row:1;align-self:center}
    .docked header {margin-bottom:24px}
    .docked h1 {font-size:15px}
    .docked main {padding:0;margin:27px 0 0;background:none!important;font-size:12px}
    .docked #now {grid-column:2}
    .docked #history {grid-column:3}
    .docked .tools {grid-column:4;grid-row:1;margin:0}
    .docked section,.docked.mini #history {min-width:0;margin:0;grid-row:1;border:0;border-left:1px solid #8885;padding-left:16px}
    .docked section h2,.panel.docked.mini #now h2,.panel.docked.mini #history h2 {display:block;margin:0 0 4px;font-size:12px}
    .docked #history[hidden],.docked #now[hidden] {display:block!important}
    .docked #history[hidden]:after,.docked #now[hidden]:after {display:block;line-height:42px;font-size:13px;opacity:.72}
    .docked #history[hidden]:after {content:"Пока нет пропусков"}
    .docked #now[hidden]:after {content:"Ждём трек"}
    .docked #recent {max-height:46px;scroll-snap-type:y mandatory;scrollbar-width:thin}
    .docked .row {height:46px;padding:0;scroll-snap-align:start}
    .docked .row button {padding:7px 9px;border-radius:20px}
    .docked #feedback:not(:empty) {position:absolute;inset:auto 10px 4px auto;margin:0;font-size:11px}
    .panel.docked.short {height:76px;padding:8px 14px;gap:12px}
    .short.docked #feedback {display:none}
    .short.docked section h2,.panel.short.docked.mini #now h2,.panel.short.docked.mini #history h2 {margin:0;font-size:11px;line-height:13px}
    .short.docked .row,.short.docked #recent {height:44px}
    .docked.dense {grid-template-columns:142px 1fr 1fr auto;gap:9px;padding-inline:10px}
    .docked.dense section {padding-left:8px}
    .docked.dense #theme {display:none}
    .docked.dense h1 {font-size:13px;line-height:1.05}
    .docked.dense .row button {font-size:11px;padding:6px}
    .docked.dense .row {font-size:12px}
    .panel:not(.docked).wave #pin em {display:none}
    .panel:not(.docked).wave #pin:after {content:"Закрепить"}
    .panel:not(.docked).wave #pin[aria-pressed=true]:after {content:"Открепить"}
    .edge {position:absolute;z-index:5;touch-action:none;user-select:none;display:grid;place-items:center}
    .edge:after {content:"";background:#89949a95;border-radius:4px;width:4px;height:24px}
    .edge:hover:after,.edge:active:after {background:#fbbf24}
    .edge[data-side=n],.edge[data-side=s] {height:12px;left:22px;right:22px;cursor:ns-resize}
    .edge[data-side=n]:after,.edge[data-side=s]:after {width:38px;height:4px}
    .edge[data-side=n] {top:-2px}
    .edge[data-side=s] {bottom:-2px}
    .edge[data-side=w],.edge[data-side=e] {width:12px;top:17px;bottom:17px;cursor:ew-resize}
    .edge[data-side=w] {left:-2px}
    .edge[data-side=e] {right:-2px}
    .edge[data-side=nw],.edge[data-side=ne],.edge[data-side=sw],.edge[data-side=se] {width:18px;height:18px;cursor:nwse-resize}
    .edge[data-side=nw] {left:0;top:0}
    .edge[data-side=ne] {right:0;top:0;cursor:nesw-resize}
    .edge[data-side=sw] {left:0;bottom:0;cursor:nesw-resize}
    .edge[data-side=se] {right:0;bottom:0}
    .edge[data-side=nw]:after,.edge[data-side=se]:after,.edge[data-side=ne]:after,.edge[data-side=sw]:after {height:12px;transform:rotate(45deg)}
    .edge[data-side=ne]:after,.edge[data-side=sw]:after {transform:rotate(-45deg)}
    #resetSize {position:absolute;top:-8px;left:calc(50% + 28px);z-index:6;border:0;
      width:24px;height:24px;line-height:20px;padding:0;border-radius:50%;background:#343638;color:white;font-size:16px}
    #resetSize:hover {color:#ffd633}
    .panel.docked.tall #recent {max-height:var(--history-height);height:auto}
    .panel.custom:not(.docked) {overflow-y:auto;scrollbar-width:thin}
  `);
  view.adoptedStyleSheets = [sheet];
  const panel = document.createElement("div");
  panel.className = "panel";
  panel.setAttribute("role","region");
  panel.setAttribute("aria-label","Детский режим");
  const fragment = new DOMParser().parseFromString(familyTemplate.html,"text/html");
  panel.append(...Array.from(fragment.body.childNodes));
  const dock = document.createElement("button");
  dock.id="dock";
  dock.type="button";
  dock.hidden=true;
  dock.textContent="↓";
  panel.querySelector("#hide").before(dock);
  const glassIcons = {
    theme:"M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
    dock:"M5 19 19 5M7 5h12v12",
    hide:"m6 6 12 12M6 18 18 6"
  };
  for(const [id,d] of Object.entries(glassIcons)){
    const icon=document.createElementNS("http://www.w3.org/2000/svg","svg");
    const line=document.createElementNS(icon.namespaceURI,"path");
    for (const [k,v] of Object.entries({class:"glass-icon",viewBox:"0 0 24 24",stroke:"currentColor",fill:"none","stroke-width":1.8,"stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true"}))icon.setAttribute(k,v);
    line.setAttribute("d",d);
    icon.append(line);
    panel.querySelector("#"+id).append(icon);
  }
  view.append(panel);
  const iconSheet = new CSSStyleSheet();
  iconSheet.replaceSync(`
    button {width:34px;height:34px;display:grid;place-items:center;cursor:pointer;
      position:relative;box-sizing:border-box;border-radius:50%;background:#18483f;
      color:#aaf5be;padding:0;border:1px solid #88dcad55;transition:background .14s}
    button:hover,button[aria-expanded=true] {color:#14392b;background:#aaf5be}
    button[data-off=true] {background:#393b3b;color:#cacaca;border-color:#aaa4}
    button:focus-visible {outline:2px solid #77efb8;outline-offset:2px}
    button[data-pinned=true]:after {content:"";position:absolute;right:0;top:0;
      width:7px;height:7px;border-radius:50%;background:#ffcf54;border:1px solid #18483f}
  `);
  shield.adoptedStyleSheets = [iconSheet];
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-label","Детский режим");
  button.setAttribute("aria-expanded","false");
  const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 24 24");
  svg.setAttribute("width","22");
  svg.setAttribute("height","22");
  const path = document.createElementNS(svg.namespaceURI,"path");
  path.setAttribute("d","M12 2 3.5 5.5V12q0 6.5 8.5 10 8.5-3.5 8.5-10V5.5ZM8.5 12l2.5 2.5 5-5");
  for (const [k,v] of Object.entries({stroke:"currentColor",fill:"none","stroke-width":1.8,"stroke-linecap":"round","stroke-linejoin":"round"})) path.setAttribute(k,v);
  svg.append(path);
  button.append(svg);
  shield.append(button);
  let opened = false, pinned = false, enabled = true, lastPosition = "";
  host.style.cssText = "all:initial;position:fixed;display:none;right:14px;width:min(356px,calc(100vw - 28px));z-index:" + top;
  document.body.append(host);

  let point = null, drag = null, clearance = 12;
  let docked=false, preferDock=true, mini=false, dismissed=false, autoOpened=false;
  const sizes={};
  const mode=()=> (docked?"bottom":"float")+(mini?"Small":"Full");
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,Math.round(n)));
  let scaling=null, maxWidth=0, maxHeight=0;
  const reset=document.createElement("button");
  reset.id="resetSize";
  reset.textContent="↺";
  reset.title="Вернуть исходный размер";
  reset.setAttribute("aria-label",reset.title);
  reset.hidden=true;
  view.append(reset);
  function saveSize(key) {
    chrome.storage.local.set({["panelSize:"+key]:sizes[key]||{}});
  }
  reset.onclick=()=>{
    const key=mode();
    delete sizes[key];
    saveSize(key);
    position();
  };
  const edges=[];
  for (const side of ["n","w","e","s","nw","ne","sw","se"]) {
    const edge=document.createElement("div");
    edge.className="edge";
    edge.dataset.side=side;
    edge.title="Потяните для изменения размера. Двойной щелчок — сброс";
    edge.ondblclick=()=>reset.click();
    edge.onpointerdown=e=>{
      if(e.button!==0 || scaling)return;
      e.preventDefault();
      const rect=host.getBoundingClientRect();
      scaling={id:e.pointerId,x:e.clientX,y:e.clientY,rect,key:mode(),fixed:!!(pinned&&point&&!docked)};
      edge.setPointerCapture(e.pointerId);
    };
    edge.onpointermove=e=>{
      if(scaling?.id!==e.pointerId || scaling.key!==mode())return;
      const {x,y,rect,key,fixed}=scaling;
      const size=sizes[key] ||= {};
      if(/[we]/.test(side)){
        const left=side.includes("w");
        const limit=fixed?(left?rect.right-6:innerWidth-rect.left-6):maxWidth;
        size.w=clamp(rect.width+(e.clientX-x)*(left?-1:1)*(docked?2:1),docked?680:mini?268:312,limit);
        if(fixed && left)point.x=rect.right-size.w;
      }
      if(/[ns]/.test(side)){
        const up=side.includes("n");
        const limit=fixed?(up?rect.bottom-6:innerHeight-clearance-rect.top):maxHeight;
        size.h=clamp(rect.height+(e.clientY-y)*(up?-1:1),docked?76:130,limit);
        if(fixed && up)point.y=rect.bottom-size.h;
      }
      position();
      place();
    };
    edge.onlostpointercapture=e=>{
      if(scaling?.id!==e.pointerId)return;
      const {key,fixed}=scaling;
      scaling=null;
      saveSize(key);
      if(fixed)chrome.storage.local.set({panelPoint:point});
    };
    edges.push(edge);
    view.append(edge);
  }
  function sizePanel() {
    if(docked)return;
    const size=sizes[mode()]||{};
    maxWidth=innerWidth-28;
    maxHeight=Math.max(90,innerHeight-clearance-12);
    host.style.width=clamp(size.w || (mini?288:356),mini?268:312,maxWidth)+"px";
    panel.style.height=size.h?clamp(size.h,130,maxHeight)+"px":"";
    host.style.setProperty("--room",(size.h?maxHeight:Math.min(570,maxHeight))+"px");
  }
  dock.onclick=()=>{
    preferDock=!docked;
    autoOpened=false;
    chrome.storage.local.set({waveBottom:preferDock});
    position();
  };
  function place() {
    if (docked) return;
    if (!point || !pinned) {
      host.style.left = host.style.top = "auto";
      host.style.right = "14px";
      host.style.bottom = clearance+"px";
      return;
    }
    host.style.right = host.style.bottom = "auto";
    host.style.left = Math.max(6,Math.min(point.x,innerWidth-host.offsetWidth-6))+"px";
    host.style.top = Math.max(6,Math.min(point.y,innerHeight-host.offsetHeight-clearance))+"px";
  }
  const handle = panel.querySelector("header");
  handle.addEventListener("pointerdown",e=>{
    if (docked || !pinned || e.button!==0 || e.target.closest("label,button,input")) return;
    e.preventDefault();
    const r=host.getBoundingClientRect();
    drag={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top};
    handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener("pointermove",e=>{
    if (drag?.id!==e.pointerId) return;
    point={x:e.clientX-drag.x,y:e.clientY-drag.y};
    place();
  });
  handle.addEventListener("lostpointercapture",()=>{
    drag=null;
    if(point) chrome.storage.local.set({panelPoint:point});
  });
  new ResizeObserver(place).observe(host);
  function position() {
    const player = getPlayer();
    const rect = player?.isConnected && player.getBoundingClientRect();
    const inView = rect && rect.width && rect.height && rect.top < innerHeight && rect.bottom > 0;
    const wave=!!inView && player.matches('[class*="VibePlayerBar_root__"]');
    const controls=wave && player.querySelector('[class*="VibePlayerControls_playButton"],button[aria-label="Пауза"],button[aria-label="Воспроизведение"]');
    const playRect=controls && controls.getBoundingClientRect();
    const center=playRect?.width ? playRect.x+playRect.width/2 : wave ? rect.x+rect.width/2 : 0;
    const room=wave ? innerHeight-(playRect?.height ? playRect.bottom : rect.bottom) : 0;
    const widthLimit=Math.floor(Math.min(innerWidth-24,2*(innerWidth-center-12),2*(center-12)));
    const available=wave && widthLimit>=680 && room>=88;
    docked=available && preferDock;
    const size=sizes[mode()]||{};
    const width=clamp(size.w || 1120,680,widthLimit);
    const base=mini || room<135?76:108;
    const inset=Math.min(18,Math.max(6,Math.floor((room-base)/3)));
    const height=clamp(size.h||base,76,room-inset-6);
    reset.hidden=!(size.w||size.h);
    panel.classList.toggle("custom",!reset.hidden);
    for (const edge of edges) {
      const side=edge.dataset.side;
      edge.hidden=docked ? side.includes("s") : !(pinned&&point) && /[es]/.test(side);
    }
    dock.hidden=!available;
    dock.firstChild.nodeValue=docked?"↗":"↓";
    dock.title=docked?"Плавающая панель":"Панель под плеером";
    dock.setAttribute("aria-label",dock.title);
    panel.classList.toggle("wave",available);
    panel.classList.toggle("docked",docked);
    panel.classList.toggle("dense",width<900);
    panel.classList.toggle("short",height<100);
    panel.classList.toggle("tall",docked && height>130);
    panel.classList.toggle("movable",pinned && !docked);
    if (docked) {
      maxWidth=widthLimit;
      maxHeight=Math.floor(room-inset-6);
      panel.style.height=height+"px";
      panel.style.setProperty("--history-height",Math.max(46,height-54)+"px");
      host.style.width=width+"px";
      host.style.left=Math.round(center-width/2)+"px";
      host.style.right=host.style.top="auto";
      host.style.bottom=inset+"px";
      host.style.setProperty("--room",height+"px");
      if(!opened && !dismissed) {
        autoOpened=true;
        opened=true;
        host.style.display="block";
        updateButton();
        refresh();
      }
    } else {
      sizePanel();
      if(autoOpened && !pinned && !wave) {
        autoOpened=opened=false;
        host.style.display="none";
        updateButton();
      }
    }
    const slot = inView && rect.width >= 880 &&
      player.querySelector('[class*="PlayerBarDesktopWithBackgroundProgressBar_meta__"],[class*="PlayerBarDesktop_meta__"]');
    const inline = slot && slot.getClientRects().length;
    const parent = inline ? slot : document.body;
    if (launcher.parentNode !== parent) {
      if (inline) parent.prepend(launcher);
      else parent.append(launcher);
    }
    const barHeight = inView && rect.top > innerHeight * .42 ? innerHeight - rect.top + 10 : 14;
    const bottom = Math.max(12, Math.round(barHeight));
    const key = [!!inline,bottom,innerHeight,innerWidth,docked].join("/");
    if (key === lastPosition) return;
    lastPosition = key;
    launcher.style.cssText = "all:initial;display:flex;width:34px;height:34px;flex:0 0 34px;pointer-events:auto;" +
      (inline ? "position:relative;z-index:3" :
       "position:fixed;right:16px;bottom:"+bottom+"px;z-index:"+top+";border-radius:50%;box-shadow:0 2px 14px #0004");
    const gap = bottom + (inline ? 0 : 44);
    clearance=gap;
    place();
    if(!docked)sizePanel();
  }
  function updateButton() {
    panel.classList.toggle("movable",pinned && !docked);
    handle.title=docked?"Панель под плеером":pinned?"Перетащите панель за заголовок":"Закрепите панель для перемещения";
    place();
    button.dataset.off = String(!enabled);
    button.dataset.pinned = String(pinned);
    button.title = "Детский режим " + (enabled?"включён":"выключен") + (opened?". Свернуть панель":". Открыть панель");
    button.setAttribute("aria-expanded",String(opened));
  }
  function setOpen(value,initial=false) {
    if(!initial) {dismissed=!value;autoOpened=false;}
    opened = value;
    position();
    host.style.display = opened?"block":"none";
    updateButton();
    if (value) refresh();
  }
  const refresh = familyControls(panel,{info,hide:()=>setOpen(false),resize:small=>{
    if(mini!==small){mini=small;position();}
    sizePanel();
  }});
  button.onclick = e => { e.stopPropagation(); setOpen(!opened); };
  for (const event of ["pointerdown","mousedown","dblclick","keydown","keyup"]) {
    button.addEventListener(event,e=>e.stopPropagation());
  }
  panel.addEventListener("keydown",e=>{
    e.stopPropagation();
    if(e.key==="Escape"){setOpen(false);button.focus();}
  });
  for(const event of ["keyup","keypress","click","pointerdown","wheel"]) {
    panel.addEventListener(event,e=>e.stopPropagation());
  }
  document.addEventListener("pointerdown",e=>{
    if (opened && !docked && !pinned && e.target!==host && e.target!==launcher) setOpen(false);
  },true);
  function settings(changes, area) {
    if (area !== "local") return;
    if (changes.enabled) enabled = changes.enabled.newValue !== false;
    if (changes.waveBottom) {preferDock=changes.waveBottom.newValue!==false;position();}
    if (changes.pinned) {
      pinned = !!changes.pinned.newValue;
      if (pinned) setOpen(true);
    }
    updateButton();
    if (opened) refresh();
  }
  chrome.storage.onChanged.addListener(settings);
  chrome.storage.local.get({pinned:false,enabled:true,panelPoint:null,waveBottom:true,
    "panelSize:bottomSmall":{},"panelSize:bottomFull":{},"panelSize:floatSmall":{},"panelSize:floatFull":{}}).then(saved=>{
    for(const [key,value] of Object.entries(saved))if(key.startsWith("panelSize:"))sizes[key.slice(10)]=value;
    preferDock=saved.waveBottom;
    point=saved.panelPoint;
    enabled = saved.enabled;
    pinned = saved.pinned;
    setOpen(pinned,true);
  });
  window.addEventListener("resize", position);
  const timer = setInterval(()=>{
    if (!chrome.runtime?.id) {
      clearInterval(timer);
      launcher.remove();
      host.remove();
      window.removeEventListener("resize",position);
      return;
    }
    position();
    if (opened && !document.hidden) refresh();
  },700);
}
